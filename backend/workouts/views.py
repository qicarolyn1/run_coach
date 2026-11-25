import json
from calendar import monthrange
from datetime import date, time, timedelta

from django.http import HttpResponse, JsonResponse
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET, require_POST

from .forms import WorkoutForm
from .google_calendar import google_calendar_url
from .models import DistanceUnit, SportType, Workout, WorkoutType


TIME_PERIOD_START = {"am": time.min, "pm": time(12)}


def coach_access_error(request):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Sign in to continue."}, status=401)
    if not request.user.is_coach:
        return JsonResponse({"error": "Only coaches can assign workouts."}, status=403)
    return None


def athlete_access_error(request):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Sign in to continue."}, status=401)
    if not request.user.is_athlete:
        return JsonResponse({"error": "Only athletes can view a training calendar."}, status=403)
    return None


def upcoming_athlete_workouts(person, today):
    return Workout.objects.filter(athlete=person, date__gte=today)


def workout_schedule_key(workout):
    if workout.start_time is not None:
        return workout.date, workout.start_time, 1, workout.pk
    return workout.date, TIME_PERIOD_START.get(workout.time_period, time.max), 0, workout.pk


def workout_summary(workout):
    return {
        "id": str(workout.pk),
        "date": workout.date.isoformat(),
        "sport": workout.sport_type.label,
        "workoutType": workout.workout_type.label,
        "startTime": workout.start_time.strftime("%H:%M") if workout.start_time else None,
        "timePeriod": workout.get_time_period_display() or None,
        "distance": str(workout.distance) if workout.distance is not None else None,
        "distanceUnit": workout.distance_unit.label.lower(),
    }


def workout_detail(workout):
    return {
        **workout_summary(workout),
        "totalTimeSeconds": int(workout.total_time.total_seconds()) if workout.total_time is not None else None,
        "paceSeconds": int(workout.pace.total_seconds()) if workout.pace is not None else None,
        "paceUnit": workout.distance_unit.pace_label,
        "details": workout.details,
        "comment": workout.comment,
    }


def workout_detail_response(request, workouts, workout_id, participant_field, *, include_calendar_link=False):
    workout = (
        workouts.filter(pk=workout_id)
        .select_related("sport_type", "workout_type", "distance_unit", participant_field)
        .first()
    )
    if workout is None:
        return JsonResponse({"error": "Workout not found."}, status=404)

    participant = getattr(workout, participant_field)
    data = {
        "isCoach": request.user.is_coach,
        "isAthlete": request.user.is_athlete,
        "workout": {
            **workout_detail(workout),
            f"{participant_field}Name": participant.get_full_name() or participant.username,
        },
    }
    if include_calendar_link:
        data["googleCalendarUrl"] = google_calendar_url(workout)
    return JsonResponse(data)


def string_fields(request):
    if request.content_type != "application/json":
        return None, JsonResponse({"error": "Expected JSON workout data."}, status=415)
    try:
        data = json.loads(request.body)
    except (UnicodeDecodeError, ValueError):
        return None, JsonResponse({"error": "Invalid JSON workout data."}, status=400)

    if not isinstance(data, dict) or any(not isinstance(value, str) for value in data.values()):
        return None, JsonResponse({"error": "Invalid workout fields."}, status=400)
    return data, None


@never_cache
@require_GET
def list_sports(request):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Sign in to continue."}, status=401)
    sports = list(SportType.objects.order_by("id").values("type", "label"))
    return JsonResponse({"sports": sports})


@never_cache
@require_GET
def list_workout_options(request):
    if error := coach_access_error(request):
        return error

    athletes = request.user.connected_athletes().order_by("first_name", "last_name", "pk")
    return JsonResponse({
        "isAthlete": request.user.is_athlete,
        "athletes": [
            {"id": str(pk), "first_name": first_name, "last_name": last_name}
            for pk, first_name, last_name in athletes.values_list("pk", "first_name", "last_name")
        ],
        "sports": list(SportType.objects.order_by("id").values("type", "label")),
        "workoutTypes": list(WorkoutType.objects.order_by("id").values("type", "label")),
        "distanceUnits": list(
            DistanceUnit.objects.order_by("id").values("type", "label", "pace_label")
        ),
        "defaultDistanceUnit": DistanceUnit.DEFAULT_TYPE,
    })


@never_cache
@require_POST
def create_workout(request):
    if error := coach_access_error(request):
        return error
    data, error = string_fields(request)
    if error is not None:
        return error

    data["distance"] = data.get("distance", "").replace(",", ".")
    form = WorkoutForm(data, coach=request.user)
    if not form.is_valid():
        errors = [
            f"{form[field].label}: {message}" if field in form.fields else message
            for field, messages in form.errors.items()
            for message in messages
        ]
        return JsonResponse({"errors": errors}, status=400)

    workout = form.save(commit=False)
    workout.coach = request.user
    workout.save()
    return JsonResponse({"id": workout.pk}, status=201)


@never_cache
@require_GET
def coach_workout(request, workout_id):
    if error := coach_access_error(request):
        return error

    return workout_detail_response(
        request, Workout.objects.filter(coach=request.user), workout_id, "athlete"
    )


def workout_calendar(request, *, as_coach):
    today = timezone.localdate()
    requested_month = request.GET.get("month")
    requested_date = f"{requested_month}-01" if requested_month else request.GET.get("week", "")
    try:
        selected_date = date.fromisoformat(requested_date)
    except ValueError:
        selected_date = today

    start = selected_date.replace(day=1)
    first_weekday, day_count = monthrange(start.year, start.month)
    end = start.replace(day=day_count)

    assignments = {"coach": request.user} if as_coach else {"athlete": request.user}
    workouts = Workout.objects.filter(**assignments, date__range=(max(start, today), end)).select_related(
        "sport_type", "workout_type", "distance_unit"
    )
    filter_data = {}
    if as_coach:
        connected_athletes = (
            request.user.connected_athletes()
            .only("first_name", "last_name", "username")
            .order_by("first_name", "last_name", "username", "pk")
        )
        athletes = [
            {"id": str(athlete.pk), "name": athlete.get_full_name() or athlete.username}
            for athlete in connected_athletes
        ]
        requested_athlete = request.GET.get("athlete", "")
        selected_athlete = next(
            (athlete["id"] for athlete in athletes if athlete["id"] == requested_athlete), ""
        )
        if selected_athlete:
            workouts = workouts.filter(athlete_id=selected_athlete)
        filter_data["athleteFilter"] = {"athletes": athletes, "selectedAthleteId": selected_athlete}
        workouts = workouts.select_related("athlete")

    entries = []
    for workout in sorted(workouts, key=workout_schedule_key):
        entry = workout_summary(workout)
        if as_coach:
            entry["athleteName"] = workout.athlete.get_full_name() or workout.athlete.username
        entries.append(entry)

    return JsonResponse({
        **filter_data,
        "isCoach": request.user.is_coach,
        "isAthlete": request.user.is_athlete,
        "today": today.isoformat(),
        "days": [start.replace(day=day).isoformat() for day in range(1, day_count + 1)],
        "firstWeekday": first_weekday,
        "previousMonth": (start - timedelta(days=1)).isoformat()[:7] if start > date.min else None,
        "nextMonth": (end + timedelta(days=1)).isoformat()[:7] if end < date.max else None,
        "workouts": entries,
    })


@never_cache
@require_GET
def coach_calendar(request):
    if error := coach_access_error(request):
        return error
    return workout_calendar(request, as_coach=True)


@never_cache
@require_GET
def athlete_calendar(request):
    if error := athlete_access_error(request):
        return error
    return workout_calendar(request, as_coach=False)


@never_cache
@require_GET
def athlete_workout(request, workout_id):
    if error := athlete_access_error(request):
        return error

    return workout_detail_response(
        request,
        upcoming_athlete_workouts(request.user, timezone.localdate()),
        workout_id,
        "coach",
        include_calendar_link=True,
    )


@never_cache
@require_POST
def save_athlete_workout_comment(request, workout_id):
    if error := athlete_access_error(request):
        return error

    data, error = string_fields(request)
    if error is not None:
        return error
    if "comment" not in data:
        return JsonResponse({"error": "Enter a comment or leave it blank to clear it."}, status=400)

    updated = upcoming_athlete_workouts(request.user, timezone.localdate()).filter(
        pk=workout_id
    ).update(comment=data["comment"])
    if not updated:
        return JsonResponse({"error": "Workout not found."}, status=404)
    return HttpResponse(status=204)

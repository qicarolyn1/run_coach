from datetime import datetime, time, timedelta, timezone as datetime_timezone
from urllib.parse import urlencode

from django.utils import timezone


PERIOD_START_TIMES = {"am": time(7), "pm": time(17)}
DEFAULT_DURATION = timedelta(hours=1)


def google_calendar_url(workout):
    start_time = workout.start_time or PERIOD_START_TIMES.get(workout.time_period)
    params = {
        "action": "TEMPLATE",
        "text": f"{workout.sport_type.label} -- {workout.workout_type.label}",
    }

    description = []
    if workout.distance is not None:
        description.append(f"Distance: {workout.distance} {workout.distance_unit.label.lower()}")
    if workout.pace is not None:
        minutes, seconds = divmod(int(workout.pace.total_seconds()), 60)
        description.append(f"Pace: {minutes:02d}:{seconds:02d} min/{workout.distance_unit.pace_label}")
    if details := workout.details.strip():
        description.append(f"Details:\n{details}")
    if description:
        params["details"] = "\n".join(description)

    try:
        if start_time is None:
            next_day = workout.date + timedelta(days=1)
            params["dates"] = f"{workout.date:%Y%m%d}/{next_day:%Y%m%d}"
        else:
            workout_timezone = timezone.get_default_timezone()
            start = datetime.combine(workout.date, start_time, tzinfo=workout_timezone)
            start_utc = start.astimezone(datetime_timezone.utc)
            duration = workout.total_time or DEFAULT_DURATION
            end_utc = start_utc + duration
            params["dates"] = f"{start_utc:%Y%m%dT%H%M%SZ}/{end_utc:%Y%m%dT%H%M%SZ}"
            params["stz"] = params["etz"] = str(workout_timezone)
    except OverflowError:
        return None

    return f"https://calendar.google.com/calendar/r/eventedit?{urlencode(params)}"

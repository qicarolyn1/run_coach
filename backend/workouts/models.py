from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models


class SportType(models.Model):
    type = models.SlugField(max_length=50, unique=True)
    label = models.CharField(max_length=80)

    def __str__(self):
        return self.label


class WorkoutType(models.Model):
    type = models.SlugField(max_length=50, unique=True)
    label = models.CharField(max_length=80)

    def __str__(self):
        return self.label


class DistanceUnit(models.Model):
    DEFAULT_TYPE = "mi"

    type = models.SlugField(max_length=50, unique=True)
    label = models.CharField(max_length=80)
    pace_label = models.CharField(max_length=80, help_text="Singular unit shown after min/.")

    def __str__(self):
        return self.label


class Workout(models.Model):
    # Workouts saved before assignment was introduced have neither person recorded.
    coach = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="coached_workouts",
        limit_choices_to={"is_coach": True},
        null=True,
    )
    athlete = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="assigned_workouts",
        limit_choices_to={"is_athlete": True},
        null=True,
    )
    sport_type = models.ForeignKey(SportType, on_delete=models.PROTECT)
    workout_type = models.ForeignKey(
        WorkoutType, on_delete=models.PROTECT, to_field="type", db_column="workout_type"
    )
    date = models.DateField(null=True)  # Existing workouts have no recorded date.
    start_time = models.TimeField(null=True, blank=True)
    time_period = models.CharField(
        max_length=2, choices=[("am", "AM"), ("pm", "PM")], blank=True
    )
    distance = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(0)],
        null=True,
        blank=True,
    )
    distance_unit = models.ForeignKey(
        DistanceUnit,
        on_delete=models.PROTECT,
        to_field="type",
        db_column="distance_unit",
        default=DistanceUnit.DEFAULT_TYPE,
    )
    total_time = models.DurationField(null=True, blank=True)
    pace = models.DurationField(null=True, blank=True)
    details = models.TextField(blank=True)
    comment = models.TextField(blank=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(start_time__isnull=True) | models.Q(time_period=""),
                name="workout_start_time_or_period",
                violation_error_message="only pick one",
            ),
            models.CheckConstraint(
                condition=(
                    models.Q(coach__isnull=True, athlete__isnull=True)
                    | models.Q(coach__isnull=False, athlete__isnull=False)
                ),
                name="workout_has_both_assignees_or_neither",
            ),
        ]

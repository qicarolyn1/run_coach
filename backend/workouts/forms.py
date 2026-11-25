from datetime import timedelta

from django import forms

from .models import SportType, Workout


class WorkoutForm(forms.ModelForm):
    sport_type = forms.ModelChoiceField(
        label="Sport",
        queryset=SportType.objects.all(),
        to_field_name="type",
    )
    total_time = forms.RegexField(
        regex=r"\A[0-9]{1,6}:[0-5][0-9]:[0-5][0-9]\Z",
        required=False,
        error_messages={"invalid": "Use hours:minutes:seconds, such as 01:05:00."},
    )
    pace = forms.RegexField(
        regex=r"\A[0-9]{1,6}:[0-5][0-9]\Z",
        required=False,
        error_messages={"invalid": "Use minutes:seconds, such as 08:30."},
    )

    class Meta:
        model = Workout
        fields = (
            "athlete",
            "sport_type",
            "workout_type",
            "date",
            "start_time",
            "time_period",
            "distance",
            "distance_unit",
            "total_time",
            "pace",
            "details",
        )

    def __init__(self, *args, coach, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["athlete"].queryset = coach.connected_athletes()
        self.fields["athlete"].error_messages["invalid_choice"] = (
            "Choose one of your connected athletes."
        )

    def clean_total_time(self):
        value = self.cleaned_data["total_time"]
        if not value:
            return None
        hours, minutes, seconds = map(int, value.split(":"))
        return timedelta(hours=hours, minutes=minutes, seconds=seconds)

    def clean_pace(self):
        value = self.cleaned_data["pace"]
        if not value:
            return None
        minutes, seconds = map(int, value.split(":"))
        return timedelta(minutes=minutes, seconds=seconds)

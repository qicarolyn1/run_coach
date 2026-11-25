from allauth.socialaccount.forms import SignupForm
from django import forms
from django.db import transaction

from .models import Person, PersonRole
from .photos import MAX_PHOTO_BYTES, load_provider_photo, normalize_photo


class SignupRoleForm(forms.Form):
    role = forms.ChoiceField(choices=PersonRole.choices, widget=forms.RadioSelect)

    def clean_role(self):
        if hasattr(self.data, "getlist") and len(self.data.getlist(self.add_prefix("role"))) != 1:
            raise forms.ValidationError("Choose one role.")
        return self.cleaned_data["role"]


class PersonSignupForm(SignupForm):
    first_name = forms.CharField(
        max_length=150, widget=forms.TextInput(attrs={"autocomplete": "given-name"})
    )
    last_name = forms.CharField(
        max_length=150, widget=forms.TextInput(attrs={"autocomplete": "family-name"})
    )
    field_order = ["first_name", "last_name", "username"]

    def __init__(self, *args, signup_role, **kwargs):
        super().__init__(*args, **kwargs)
        self.signup_role = signup_role
        # Allauth expects an email field in its config even for optional email.
        self.fields.pop("email", None)

    def save(self, request):
        user = self.sociallogin.user
        user.is_coach = self.signup_role == PersonRole.COACH
        user.is_athlete = self.signup_role == PersonRole.ATHLETE
        user.profile_photo = load_provider_photo(self.sociallogin.account)
        with transaction.atomic():
            return super().save(request)


class ProfileEditForm(forms.ModelForm):
    photo = forms.FileField(
        label="Profile photo",
        required=False,
        help_text="JPEG, PNG, or WebP, up to 5 MB.",
        widget=forms.FileInput(attrs={"accept": "image/jpeg,image/png,image/webp"}),
    )

    class Meta:
        model = Person
        fields = ["first_name", "last_name", "photo"]
        widgets = {
            "first_name": forms.TextInput(attrs={"autocomplete": "given-name"}),
            "last_name": forms.TextInput(attrs={"autocomplete": "family-name"}),
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["first_name"].required = True
        self.fields["last_name"].required = True

    def clean_photo(self):
        uploaded = self.cleaned_data["photo"]
        if uploaded is None:
            return None
        if uploaded.size > MAX_PHOTO_BYTES:
            raise forms.ValidationError("Use a photo that is 5 MB or smaller.")
        return normalize_photo(uploaded)

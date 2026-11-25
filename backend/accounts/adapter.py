from allauth.socialaccount.adapter import DefaultSocialAccountAdapter

from .models import Person
from .photos import load_provider_photo


class PersonSocialAccountAdapter(DefaultSocialAccountAdapter):
    def pre_social_login(self, request, sociallogin):
        super().pre_social_login(request, sociallogin)
        person = sociallogin.user
        if not sociallogin.is_existing or person.profile_photo is not None:
            return

        photo = load_provider_photo(sociallogin.account)
        if photo is not None:
            Person.objects.filter(pk=person.pk, profile_photo__isnull=True).update(profile_photo=photo)

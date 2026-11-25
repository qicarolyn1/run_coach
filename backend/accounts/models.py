from django.contrib.auth.models import AbstractUser
from django.db import models


class PersonRole(models.TextChoices):
    COACH = "coach", "Coach"
    ATHLETE = "athlete", "Athlete"


class Person(AbstractUser):
    is_coach = models.BooleanField(default=False)
    is_athlete = models.BooleanField(default=False)
    profile_photo = models.BinaryField(null=True, editable=False)
    REQUIRED_FIELDS = ["first_name", "last_name"]

    def connected_athletes(self):
        return Person.objects.filter(relationships_as_athlete__coach=self, is_athlete=True)


class Relationship(models.Model):
    coach = models.ForeignKey(
        Person,
        on_delete=models.CASCADE,
        related_name="relationships_as_coach",
        limit_choices_to={"is_coach": True},
    )
    athlete = models.ForeignKey(
        Person,
        on_delete=models.CASCADE,
        related_name="relationships_as_athlete",
        limit_choices_to={"is_athlete": True},
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["coach", "athlete"], name="unique_coach_athlete"),
            models.CheckConstraint(
                condition=~models.Q(coach=models.F("athlete")),
                name="relationship_has_distinct_people",
            ),
        ]


class RelationshipInvitation(models.Model):
    coach = models.ForeignKey(
        Person,
        on_delete=models.CASCADE,
        related_name="sent_relationship_invitations",
        limit_choices_to={"is_coach": True},
    )
    token_digest = models.CharField(max_length=64, unique=True)
    accepted_by = models.ForeignKey(
        Person,
        on_delete=models.CASCADE,
        related_name="accepted_relationship_invitations",
        limit_choices_to={"is_athlete": True},
        null=True,
        blank=True,
    )

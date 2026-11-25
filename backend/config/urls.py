from django.urls import include, path

from accounts import views as account_views
from workouts import views


urlpatterns = [
    path("signup/", account_views.person_signup, name="person_signup"),
    path("account/", account_views.person_account, name="person_account"),
    path("account/edit/", account_views.edit_person_profile, name="edit_person_profile"),
    path("account/photo/", account_views.person_photo, name="person_photo"),
    path("account/roles/<slug:role>/", account_views.add_person_role, name="add_person_role"),
    path(
        "account/invitations/new/",
        account_views.create_relationship_invitation,
        name="create_relationship_invitation",
    ),
    path(
        "account/invitations/<slug:token>/",
        account_views.accept_relationship_invitation,
        name="accept_relationship_invitation",
    ),
    # Keep Allauth's OAuth signup URL and require a choice before showing the profile form.
    path("accounts/3rdparty/signup/", account_views.PersonProfileSignupView.as_view()),
    path("accounts/", include("allauth.urls")),
    path("api/session/", account_views.current_session, name="current_session"),
    path("api/sports/", views.list_sports, name="list-sports"),
    path("api/workout-options/", views.list_workout_options, name="list-workout-options"),
    path("api/workouts/", views.create_workout, name="create-workout"),
    path("api/workouts/calendar/", views.coach_calendar, name="coach-calendar"),
    path("api/workouts/<int:workout_id>/", views.coach_workout, name="coach-workout"),
    path("api/athlete/calendar/", views.athlete_calendar, name="athlete-calendar"),
    path("api/athlete/workouts/<int:workout_id>/", views.athlete_workout, name="athlete-workout"),
    path(
        "api/athlete/workouts/<int:workout_id>/comment/",
        views.save_athlete_workout_comment,
        name="athlete-workout-comment",
    ),
]

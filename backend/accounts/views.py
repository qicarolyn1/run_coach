import hashlib
import secrets

from allauth.account.utils import get_next_redirect_url
from allauth.socialaccount.views import SignupView
from django.conf import settings
from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.db import transaction
from django.http import Http404, HttpResponse, JsonResponse
from django.middleware.csrf import get_token
from django.shortcuts import get_object_or_404, redirect, render
from django.urls import reverse
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from django.views.decorators.clickjacking import xframe_options_deny
from django.views.decorators.http import require_GET, require_http_methods, require_POST, require_safe

from .forms import ProfileEditForm, SignupRoleForm
from .models import Person, PersonRole, Relationship, RelationshipInvitation


SIGNUP_ROLE_SESSION_KEY = "person_signup_role"


@never_cache
@require_http_methods(["GET", "HEAD", "POST"])
def person_signup(request):
    if request.user.is_authenticated:
        return redirect("person_account")

    role_form = SignupRoleForm(
        request.POST if request.method == "POST" else None,
        initial={"role": request.session.get(SIGNUP_ROLE_SESSION_KEY)},
    )
    if request.method == "POST" and role_form.is_valid():
        request.session[SIGNUP_ROLE_SESSION_KEY] = role_form.cleaned_data["role"]
        if request.GET.get("step") == "profile":
            return redirect("socialaccount_signup")
        next_url = get_next_redirect_url(request)
        return redirect(reverse("account_login", query={"next": next_url} if next_url else None))

    return render(request, "accounts/signup.html", {"form": role_form})


@method_decorator(never_cache, name="dispatch")
class PersonProfileSignupView(SignupView):
    def dispatch(self, request, *args, **kwargs):
        if request.user.is_authenticated:
            return redirect("person_account")
        self.signup_role = request.session.get(SIGNUP_ROLE_SESSION_KEY)
        if self.signup_role not in PersonRole.values:
            return redirect(reverse("person_signup", query={"step": "profile"}))
        return super().dispatch(request, *args, **kwargs)

    def get_form_kwargs(self):
        return {**super().get_form_kwargs(), "signup_role": self.signup_role}

    def get_context_data(self, **kwargs):
        return {**super().get_context_data(**kwargs), "role_label": PersonRole(self.signup_role).label}

    def form_valid(self, form):
        response = super().form_valid(form)
        self.request.session.pop(SIGNUP_ROLE_SESSION_KEY, None)
        return response


@never_cache
@require_safe
def person_account(request):
    if not request.user.is_authenticated:
        return redirect("account_login")

    context = {
        "web_url": settings.RUN_COACH_WEB_URL,
    }
    if request.user.is_coach:
        context["athletes"] = request.user.connected_athletes().order_by("username")
    if request.user.is_athlete:
        context["coaches"] = Person.objects.filter(
            relationships_as_coach__athlete=request.user
        ).order_by("username")
    return render(request, "accounts/profile.html", context)


@never_cache
@require_GET
def current_session(request):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Sign in to continue."}, status=401)
    return JsonResponse({
        "id": str(request.user.pk),
        "isCoach": request.user.is_coach,
        "isAthlete": request.user.is_athlete,
        "csrfToken": get_token(request),
    })


@never_cache
@require_http_methods(["GET", "HEAD", "POST"])
@login_required
def edit_person_profile(request):
    if request.method == "POST":
        form = ProfileEditForm(request.POST, request.FILES, instance=request.user)
        if form.is_valid():
            person = form.save(commit=False)
            fields = ["first_name", "last_name"]
            photo = form.cleaned_data["photo"]
            if photo is not None:
                person.profile_photo = photo
                fields.append("profile_photo")
            person.save(update_fields=fields)
            messages.success(request, "Profile updated.")
            return redirect("person_account")
    else:
        form = ProfileEditForm(instance=request.user)

    return render(request, "accounts/edit_profile.html", {"form": form})


@never_cache
@require_POST
@login_required
def add_person_role(request, role):
    person = Person.objects.filter(pk=request.user.pk)
    if role == PersonRole.COACH:
        added = person.filter(is_athlete=True, is_coach=False).update(is_coach=True)
    elif role == PersonRole.ATHLETE:
        added = person.filter(is_coach=True, is_athlete=False).update(is_athlete=True)
    else:
        raise Http404

    if added:
        messages.success(request, f"{PersonRole(role).label} role added.")
    return redirect("person_account")


@never_cache
@require_safe
@login_required
def person_photo(request):
    if request.user.profile_photo is None:
        raise Http404
    return HttpResponse(
        request.user.profile_photo,
        content_type="image/png",
        headers={"X-Content-Type-Options": "nosniff"},
    )


def invitation_digest(token):
    return hashlib.sha256(token.encode()).hexdigest()


@never_cache
@require_POST
@login_required
def create_relationship_invitation(request):
    if not request.user.is_coach:
        return render(request, "accounts/invitation_error.html", {
            "message": "Only coaches can create athlete invitations.",
        }, status=403)

    token = secrets.token_urlsafe(32)
    url = request.build_absolute_uri(reverse("accept_relationship_invitation", args=[token]))
    RelationshipInvitation.objects.create(coach=request.user, token_digest=invitation_digest(token))
    return render(request, "accounts/invitation_created.html", {"invitation_url": url})


@never_cache
@xframe_options_deny
@require_http_methods(["GET", "POST"])
@login_required
def accept_relationship_invitation(request, token):
    if not request.user.is_athlete:
        return render(request, "accounts/invitation_error.html", {
            "message": "Open this link while signed in to an athlete account.",
        }, status=403)

    invitations = RelationshipInvitation.objects.filter(
        token_digest=invitation_digest(token), coach__is_coach=True
    ).exclude(coach=request.user).select_related("coach")

    if request.method == "POST":
        with transaction.atomic():
            # Claim the unused link before reading it so simultaneous requests cannot share it.
            claimed = invitations.filter(accepted_by__isnull=True).update(accepted_by=request.user)
            invitation = get_object_or_404(invitations)
            if claimed:
                Relationship.objects.get_or_create(coach=invitation.coach, athlete=request.user)
    else:
        invitation = get_object_or_404(invitations)

    if invitation.accepted_by_id == request.user.pk:
        messages.success(request, f"Connected with {invitation.coach.get_full_name()}.")
        return redirect("person_account")

    if invitation.accepted_by_id is not None:
        return render(request, "accounts/invitation_error.html", {
            "message": "This invitation has already been used. Ask your coach for a new link.",
        }, status=410)

    return render(request, "accounts/invitation_accept.html", {"coach": invitation.coach})

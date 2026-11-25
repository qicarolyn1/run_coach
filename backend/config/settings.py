import os
from pathlib import Path

from django.core.exceptions import ImproperlyConfigured
from django.core.management.utils import get_random_secret_key


BASE_DIR = Path(__file__).resolve().parent.parent
configured_secret = os.environ.get("DJANGO_SECRET_KEY")
SECRET_KEY = configured_secret or get_random_secret_key()
ALLOWED_HOSTS = ["127.0.0.1", "localhost"]

INSTALLED_APPS = [
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "accounts",
    "allauth",
    "allauth.account",
    "allauth.socialaccount",
    "allauth.socialaccount.providers.google",
    "allauth.socialaccount.providers.facebook",
    "workouts",
]
MIDDLEWARE = [
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "allauth.account.middleware.AccountMiddleware",
]
ROOT_URLCONF = "config.urls"

TEMPLATES = [{
    "BACKEND": "django.template.backends.django.DjangoTemplates",
    "APP_DIRS": True,
    "OPTIONS": {
        "context_processors": [
            "django.template.context_processors.request",
            "django.contrib.auth.context_processors.auth",
            "django.contrib.messages.context_processors.messages",
        ],
    },
}]

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": os.environ.get("DJANGO_DB_PATH", BASE_DIR / "db.sqlite3"),
    },
}
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
TIME_ZONE = os.environ.get("RUN_COACH_TIME_ZONE", "America/Los_Angeles")

AUTH_USER_MODEL = "accounts.Person"
AUTHENTICATION_BACKENDS = [
    "django.contrib.auth.backends.ModelBackend",
    "allauth.account.auth_backends.AuthenticationBackend",
]
LOGIN_URL = "account_login"
LOGOUT_REDIRECT_URL = "person_account"
SESSION_COOKIE_NAME = "run_coach_session"
CSRF_COOKIE_NAME = "run_coach_csrf"
RUN_COACH_WEB_URL = os.environ.get("RUN_COACH_WEB_URL", "http://localhost:3000")
LOGIN_REDIRECT_URL = f"{RUN_COACH_WEB_URL.rstrip('/')}/"
CSRF_TRUSTED_ORIGINS = [RUN_COACH_WEB_URL]

ACCOUNT_SIGNUP_FIELDS = ["username*", "email"]
ACCOUNT_EMAIL_VERIFICATION = "none"
SOCIALACCOUNT_ONLY = True
SOCIALACCOUNT_AUTO_SIGNUP = False
SOCIALACCOUNT_QUERY_EMAIL = False
SOCIALACCOUNT_ADAPTER = "accounts.adapter.PersonSocialAccountAdapter"
SOCIALACCOUNT_FORMS = {"signup": "accounts.forms.PersonSignupForm"}
SOCIALACCOUNT_PROVIDERS = {
    "google": {"SCOPE": ["openid", "profile"], "OAUTH_PKCE_ENABLED": True},
    "facebook": {
        "VERSION": "v26.0",
        "SCOPE": ["public_profile"],
        "FIELDS": ["id", "first_name", "last_name", "picture.width(256).height(256)"],
        "METHOD": "oauth2",
    },
}
for provider, options in SOCIALACCOUNT_PROVIDERS.items():
    client_id = os.environ.get(f"{provider.upper()}_CLIENT_ID")
    client_secret = os.environ.get(f"{provider.upper()}_CLIENT_SECRET")
    if client_id and client_secret:
        if not configured_secret:
            raise ImproperlyConfigured("Set DJANGO_SECRET_KEY before enabling social sign-in.")
        options["APP"] = {"client_id": client_id, "secret": client_secret}

export const djangoApiUrl = process.env.DJANGO_API_URL ?? "http://127.0.0.1:8000";
export const djangoPublicUrl = process.env.DJANGO_PUBLIC_URL ?? "http://localhost:8000";
export const djangoSessionCookieName = "run_coach_session";
export const djangoCsrfCookieName = "run_coach_csrf";

export function sessionCookieHeader(value: string | undefined) {
  return value && /^[a-z0-9]{32}$/.test(value) ? `${djangoSessionCookieName}=${value}` : null;
}

export function djangoLoginUrl(path: string) {
  const webOrigin = new URL(process.env.RUN_COACH_WEB_URL ?? "http://localhost:3000").origin;
  const url = new URL("/accounts/login/", djangoPublicUrl);
  url.searchParams.set("next", `${webOrigin}${path.startsWith("/") ? path : "/"}`);
  return url;
}

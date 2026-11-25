import { cookies } from "next/headers";
import { djangoApiUrl, djangoCsrfCookieName, djangoSessionCookieName, sessionCookieHeader } from "./django";

export async function getDjangoSessionCookie() {
  return sessionCookieHeader((await cookies()).get(djangoSessionCookieName)?.value);
}

export async function fetchDjangoForPerson(path: string) {
  const cookie = await getDjangoSessionCookie();
  if (!cookie) return null;

  const response = await fetch(new URL(path, djangoApiUrl), {
    cache: "no-store",
    redirect: "error",
    headers: { Cookie: cookie },
  });
  return { response, cookie };
}

export async function getDjangoSession() {
  const result = await fetchDjangoForPerson("/api/session/");
  if (!result) return null;
  const { response, cookie } = result;
  if (response.status === 401) return null;
  if (!response.ok) throw new Error("Could not verify the Django session.");

  const person = (await response.json()) as {
    id: string;
    isCoach: boolean;
    isAthlete: boolean;
    csrfToken: string;
  };
  const csrfCookie = response.headers.getSetCookie()
    .find((header) => header.startsWith(`${djangoCsrfCookieName}=`))
    ?.split(";", 1)[0];
  return { person, cookie, csrfCookie };
}

export async function postDjangoForPerson(
  path: string,
  session: NonNullable<Awaited<ReturnType<typeof getDjangoSession>>>,
  data: Record<string, unknown>,
) {
  if (!session.csrfCookie) throw new Error("Could not verify the Django CSRF cookie.");

  return fetch(new URL(path, djangoApiUrl), {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    headers: {
      "Content-Type": "application/json",
      Cookie: `${session.cookie}; ${session.csrfCookie}`,
      Origin: new URL(djangoApiUrl).origin,
      "X-CSRFToken": session.person.csrfToken,
    },
    body: JSON.stringify(data),
  });
}

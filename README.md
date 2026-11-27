# run_coach

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

### Run the workout backend

The Add Workout page uses Django and SQLite. Run these commands from the project
folder in a second Terminal window. Django 5.2 requires Python 3.10 or newer.

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r backend/requirements.txt
.venv/bin/python backend/manage.py migrate
.venv/bin/python backend/manage.py runserver 127.0.0.1:8000
```

With both servers running, sign in as a coach and visit
[Add Workout](http://localhost:3000/workouts/new). Select a connected athlete,
fill out the workout, and click **Save**. The saved workout opens in the coach
view, where the athlete's comment is read-only. Django stores the workout in
`backend/db.sqlite3`.

### Enable Google and Facebook sign-in

Register the callback for each provider you want to enable. Use `localhost` in
the browser so the callback matches the registered address exactly.

| Provider | Where to configure it | Local callback |
| --- | --- | --- |
| Google | Create a web application OAuth client and configure its consent screen. [Google setup guide](https://developers.google.com/identity/openid-connect/openid-connect#setting-up-oauth-20) | `http://localhost:8000/accounts/google/login/callback/` |
| Facebook | Add Facebook Login to your Meta app, configure its OAuth redirect, and use `http://localhost:8000` as the website URL for local testing. [Meta setup guide](https://developers.facebook.com/documentation/facebook-login/guides/advanced/manual-flow) · [Local development settings](https://docs.allauth.org/en/latest/socialaccount/providers/facebook.html) | `http://localhost:8000/accounts/facebook/login/callback/` |

Put the relevant provider credentials in a local `.env.django` file at the
project root. Git ignores this file. Facebook's client ID and secret are its App
ID and App Secret. Keep the same `DJANGO_SECRET_KEY` across restarts. To generate one, run
`.venv/bin/python -c 'from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())'`.

```bash
DJANGO_SECRET_KEY='your-generated-key'
GOOGLE_CLIENT_ID='your-google-client-id'
GOOGLE_CLIENT_SECRET='your-google-client-secret'
FACEBOOK_CLIENT_ID='your-meta-app-id'
FACEBOOK_CLIENT_SECRET='your-meta-app-secret'
```

Stop the previous Django server and restart it from the project root with the
environment file loaded.

```bash
set -a
source .env.django
set +a
.venv/bin/python backend/manage.py runserver 127.0.0.1:8000
```

Open [Run Coach](http://localhost:3000), select **Sign up**, and choose **Coach**
or **Athlete**. Continue with a configured provider, then finish the profile.
Sign out and sign back in to verify that the app opens your calendar or coach dashboard.
Open **Account** to check the saved profile.

When changing the local Next.js port, set `RUN_COACH_WEB_URL` to the new origin
in both server terminals. Open both services using the same hostname so the
Django session cookie is available to Next.js.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

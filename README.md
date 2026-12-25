# Ticket Booking UI

The website for [ticket-booking-api](https://github.com/Pratham-cpp/ticket-booking-api), built with Next.js and TypeScript.
It talks to the API only through REST, under `/api/v1`. Live at https://ticket-booking-ui-kohl.vercel.app. The API's
free server sleeps when nobody uses it, so the first visit can take a minute or more.

## What it does

- **Anyone** can browse events and see which seats are free.
- **Logged-in users** pick up to 10 seats, hold them for 5 minutes with a countdown, pay (simulated) and cancel.
- **Organizers** (admins in the API) create events and see the ones they host under My events. An account becomes an
  organizer only by hand, in the database.

## Run it

You need Node.js 22.12 or newer.

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open http://localhost:3000. `NEXT_PUBLIC_API_URL` in `.env.local` is the address of the API. The API must allow
this website through its `UI_ORIGIN` setting. To use the staging API, set it to
https://ticket-booking-api-wc28.onrender.com.

## Check it

```powershell
npm run lint
npm test
npm run build
```

GitHub runs the same checks on every push.

**Booking test:** `npm run e2e` opens a real browser, signs up, holds a seat, pays and cancels. It needs a running site
and an event to book. Without events, it skips the booking.

```powershell
$env:E2E_CHANNEL = "chrome"
npm run e2e
```

That uses the Chrome on your computer and http://localhost:3000. Set `E2E_URL` to test another address. GitHub runs it on
the live site after each deployment. Each run leaves a test account on staging.

## Deployment

Vercel deploys every push to `main`. The API accepts requests from one address only, so its `UI_ORIGIN` setting must be
the address of this site.

## Creating an event twice by accident

If the answer from the API gets lost, nobody knows whether the event was created. So the form sends an
`Idempotency-Key` that stays the same until the details change, and the API creates the event only once.

## How login works

- The **access token** lasts 15 minutes and is kept only in memory.
- The **refresh token** is kept in `localStorage`, so reloading the page doesn't log you out. Each one works once.
  A browser lock stops two tabs from using the same one, because the API would end the login.
- JavaScript on the page can read `localStorage`, so a script injected into the site could steal the refresh token.
  An `HttpOnly` cookie would prevent that, but the UI and API are on different sites, and browsers increasingly
  block cookies between sites.

## Icons

The event pictures in `public/icons` are from Microsoft's [Fluent Emoji](https://github.com/microsoft/fluentui-emoji)
(MIT licence, kept beside them). The API sends only a code such as `MUSIC`, and `src/lib/event-style.ts` chooses the
picture and colours for it. The small line icons are from [Lucide](https://lucide.dev) (ISC licence).

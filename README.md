# Ticket Booking UI

The website for [ticket-booking-api](https://github.com/Pratham-cpp/ticket-booking-api), built with Next.js and TypeScript.
It talks to the API only through REST, under `/api/v1`.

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

# WHOIS history timeline (Next.js)

A small Next.js app that takes a domain, fetches its full WHOIS history on the server, and shows one card for each snapshot where the registrar, name servers, registrant or expiry date changed. Snapshots with no change in those fields are counted and shown as a single line.

It uses the [WhoisFreaks WHOIS History API](https://whoisfreaks.com/documentation/whois-history-api) (`GET /v2.0/whois/history`).

## Requirements

- Node.js 20 or newer
- A WhoisFreaks API key ([sign up](https://whoisfreaks.com/signup))

## Run it locally

```bash
npm install
cp .env.example .env.local
# edit .env.local and set WHOISFREAKS_API_KEY
npm run dev
```

Open http://localhost:3000 and enter a domain such as `chat.com`, `ai.com` or `x.com`.

For a production build:

```bash
npm run build
npm start
```

## How it works

| File | What it does |
| --- | --- |
| `app/api/history/route.ts` | Validates the domain, calls the WHOIS History API with the key from `.env.local`, caches the response for 24 hours and returns the timeline as JSON |
| `lib/history.ts` | Turns the history into a timeline: reads name servers and expiry from `registry_data` when present, formats values consistently, carries the last known value forward, and emits an entry only when a field changed |
| `app/page.tsx` | Client page with the domain form and the timeline cards |
| `app/layout.tsx`, `app/globals.css` | Layout and styles |

The API key is read only on the server. Variables without the `NEXT_PUBLIC_` prefix are never sent to the browser, so the key does not appear in the client bundle.

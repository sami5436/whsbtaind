# WHSBTAIND

**w**here **h**as **s**ami **b**een **t**o **a**lready **i**n **n**orth **d**allas

A terminal for logging coffee shops and restaurants. White, monospace, mobile-friendly, no logo.

```
> /add coffee
shop name? Ascension
rating (1-10)? 8.5
city? (enter to skip) Dallas
what'd you get? (enter to skip) cortado
vibe? (enter to skip) loud
note? (enter to skip)
when? (enter for today) yesterday

  ✓ logged #1
  #1  ascension · 8.5
      dallas · cortado · loud · aug 22
```

## Commands

| command | what it does |
| --- | --- |
| `/add coffee` | log a coffee shop, one question at a time |
| `/add food` | log a restaurant (different questions: cuisine, price) |
| `/view` | everything, newest first |
| `/view coffee` / `/view food` | one kind only |
| `/remove <id>` | delete an entry by its `#id` |
| `/map` | every geocoded place on one map |
| `/locate <id>` | retry the map pin for one entry |
| `/stats` | counts, averages, best |
| `/login <passphrase>` | unlock writing on this device |
| `/logout` | lock it back up |
| `/clear`, `/help` | the usual |

Inside `/add`: enter skips an optional question, `/cancel` or escape bails out.
Outside it, up and down walk your command history.

## Access

Reading is public. `/add`, `/remove`, and `/locate` need the passphrase in
`APP_PASSPHRASE`. `/login` sets an httpOnly cookie, so the passphrase is never
readable from page scripts and never lands in `localStorage`.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind v4 · Neon Postgres · Vercel.
Map tiles and geocoding from OpenStreetMap — free, no API key.

## Running it

```bash
npm install
cp .env.example .env.local   # fill in DATABASE_URL and APP_PASSPHRASE
npm run dev
```

The schema lives in [`db/schema.sql`](db/schema.sql); run it once against a fresh
Neon database.

## Layout

```
app/api/places/          list, add, delete, geocode
components/Terminal.tsx  the REPL: parsing, guided prompts, history
components/MapPanel.tsx  leaflet overlay
lib/fields.ts            the questions /add asks, per kind
lib/validate.ts          server-side checks on untrusted bodies
lib/geocode.ts           nominatim lookup, best effort
```

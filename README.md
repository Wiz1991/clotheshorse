<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.svg">
  <img alt="" src="docs/images/logo-light.svg" width="96" height="96">
</picture>

# Komoda

**What you own, what is clean, what to wear and what to wash.**<br>
A wardrobe and laundry app for your own server.

[![CI](https://github.com/Wiz1991/dresser/actions/workflows/ci.yml/badge.svg)](https://github.com/Wiz1991/dresser/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Wiz1991/dresser?color=111)](https://github.com/Wiz1991/dresser/releases)
[![Docker image](https://img.shields.io/badge/ghcr.io-dresser-111?logo=docker&logoColor=white)](https://github.com/Wiz1991/dresser/pkgs/container/dresser)
[![Licence: PolyForm Noncommercial](https://img.shields.io/badge/licence-PolyForm_Noncommercial-111)](LICENSE)

[Quick start](#quick-start) · [What it does](#what-it-does) · [Guide](docs/GUIDE.md) · [Deploying](docs/DEPLOY.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-dark.webp">
  <img alt="Komoda on a laptop, a tablet and a phone: today's weather, a row of styles and an outfit for the chosen one" src="docs/images/hero-light.webp">
</picture>

</div>

Most wardrobe apps stop at outfits. Komoda also does the part that decides whether you can wear them: it knows what is clean, sorts the basket into loads by care label, names the programme on **your** washing machine, and tells you when to start it so that the shirt is dry on Friday.

It runs on your own server, for you or for everybody at home with a wardrobe each. It works on a laptop, a phone and a tablet on the bathroom wall, and it does its daily job without any AI. Add a key and it can also read labels from photos, plan trips and be talked to.

## See it

<img alt="Picking a style, putting the outfit on and telling the assistant what changed" src="docs/images/demo.webp">

## What it does

### Get dressed

At home, what you wear stays on until you change it. Going out, you tap a style (casual, street, smart casual, smart or sporty) and get an outfit from what is clean, right for the weather of the next hours. Tap a piece to change it, or ask for a different outfit. Back home, Komoda has already sorted what to keep and what to wash.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/today-dark.webp">
  <img alt="Today: a row of styles, an outfit, the weather, the next wash and the next plan" src="docs/images/today-light.webp">
</picture>

### Laundry that reads the label

Loads are sorted by care label, material and colour. Put your washing machine on file, by hand or from its manual with AI, and every load says what to select: programme, temperature, spin, time, what may go in the dryer and what has to hang. If you need something on Saturday, it says by when to wash it.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/load-dark.webp">
  <img alt="One load of laundry with what to put in, the detergent and the settings on the machine" src="docs/images/load-light.webp">
</picture>

### Just tell it

*"I'm wearing the grey sweatpants with the blue tee."* *"The green shirt is ruined, I can only wear it at home now."* One button on every page opens the assistant. When it is not sure which piece you mean, it shows you pictures, and everything it does can be undone.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/assistant-dark.webp">
  <img alt="The assistant beside the page, asking which shirt is meant with three pictures" src="docs/images/assistant-light.webp">
</picture>

### Pack for a trip

Say where and when. You get an outfit for each day from the forecast there, a packing list that counts what can be worn twice, and what to wash before you leave.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/trip-dark.webp">
  <img alt="A trip to Lisbon with its packing list" src="docs/images/trip-light.webp">
</picture>

### On the phone, and on the wall

Install it on the home screen. Or give an old tablet a job: it shows what to wear and the laundry in large, and is dark at night.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/phones-dark.webp">
  <img alt="Today, the assistant, the laundry and a trip on a phone" src="docs/images/phones-light.webp">
</picture>

<details>
<summary><b>More pictures</b>: wardrobe, a garment, plans, the tablet</summary>
<br>

| Wardrobe | A garment and what goes with it |
|---|---|
| <img alt="The wardrobe as a grid with filters" src="docs/images/wardrobe-light.webp"> | <img alt="A jumper with its care, its fit and outfits for each style" src="docs/images/outfits-light.webp"> |

| Plans | The tablet |
|---|---|
| <img alt="A week with an outfit for each plan" src="docs/images/plan-light.webp"> | <img alt="The tablet view with an outfit" src="docs/images/tablet-light.webp"> |

</details>

### And also

- **Adding clothes** from a photo, the care label, a barcode, a shop link, a receipt or your order emails. The background is removed on your server.
- **Fit**: your measurements against the garment's, in centimetres, and which colours and shapes suit you.
- **Wanted**: paste a shop link to see whether a piece fits and what you own that goes with it, watch its price, and find clothes that go with what you own.
- **Calendar**: an outfit for the things in it that need one.
- **Several people**: a wardrobe each, nobody sees another's. You decide on the server who may sign in.
- **Reminders** on your devices for washes, plans and packing.
- **Your data**: one zip with everything, and it can be restored on another server.
- Light and dark, prices in your currency, and it opens without a connection.

## Quick start

You need Docker with Compose 2.24 or newer and about 2 GB of free memory.

```sh
mkdir dresser && cd dresser
curl -fsSLO https://raw.githubusercontent.com/Wiz1991/dresser/main/compose.yaml
echo "OWNER_EMAIL=you@example.com" > .env      # your Google address, if you want to sign in with Google later
docker compose up -d
docker compose exec dresser node server/sign-in.ts
```

The last line prints a link that signs you in once. Open it, and load the **sample wardrobe** to look around before you add your own clothes.

For a real installation, do two more things. [The deployment guide](docs/DEPLOY.md) goes through both, step by step:

1. **HTTPS.** Browsers only allow notifications, installing and the microphone over HTTPS. There is a ready file with Caddy.
2. **Google sign-in.** It lets you in on every device and connects Gmail for orders and Google Calendar.

Updating is `docker compose pull && docker compose up -d`.

## Settings

Everything is set on the server, in `.env`. Only the first one is needed. [.env.example](.env.example) has all of them.

| Setting | What it is for |
|---|---|
| `OWNER_EMAIL`, `ALLOWED_EMAILS` | Who may sign in. Nobody else can |
| `DRESSER_URL` | Your address, for example `https://clothes.example.com` |
| `TZ` | Your time zone, for wash times and reminders |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Sign-in with Google, Gmail and Google Calendar |
| `S3_ENDPOINT`, `S3_BUCKET`, … | Keep pictures in a bucket, such as Cloudflare R2, instead of on the disk |
| `OPENROUTER_API_KEY` | One key for everything AI: reading, pictures and voice. OpenAI, Gemini, Anthropic, fal, FASHN and a model of your own work too |
| `CHANNEL3_API_KEY` | Prices and sizes from shops that keep servers out, such as Zara, H&M and Zalando. [How it works](docs/DEPLOY.md#shops-that-keep-servers-out) |
| `DRESSER_MONTHLY_BUDGET_USD` | The most all AI together may cost in a month. 20 unless you change it |
| `DRESSER_PERSON_BUDGET_USD` | The most of it that one person can use, except you. Half of it unless you change it |

## With and without AI

| Without a key | With a key |
|---|---|
| Outfits, laundry, plans, trips, reminders | The same, and trips and plans written in your own words |
| Photos cut out and care labels read on your server | Difficult labels, receipts and the manual of your washing machine |
| The assistant understands the usual sentences, in English | You talk or write as you like, in your language |
| Shop pictures that show only the garment | A product picture made from your own photo or from a photo of a model wearing it, trying things on |

Keys belong to the server. People who use the app never see or enter one.

## What leaves your server

Nothing about your clothes, unless you set up a service for it. By itself Komoda asks [Open-Meteo](https://open-meteo.com/) for the weather in your town, and the European Central Bank for exchange rates if a price is in another currency. A shop whose link you paste gets a visit from your server. There is no telemetry. [Every address it calls](docs/DEPLOY.md#which-addresses-it-calls) is listed.

## How finished is it?

This is a young project. The daily things are covered by more than 1,900 tests and by browser tests. Google, buckets and most of the AI have so far been tested against stand-ins, not with every real account there is. If one of them does something odd, please [open an issue](https://github.com/Wiz1991/dresser/issues/new/choose). Keep a backup, as with anything young.

## Built with

TypeScript on Node 24, Fastify, SQLite with Drizzle, React, Vite, Tailwind and shadcn/ui, Better Auth and the AI SDK. One container, one database file. [How the parts fit together](docs/ARCHITECTURE.md).

## Contributing

Bug reports, ideas and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) gets you from a clone to a running app in a few minutes, without any account or key. For questions, use [Discussions](https://github.com/Wiz1991/dresser/discussions). Found a security problem? [Report it privately](SECURITY.md).

## The name

Komoda is Polish for a dresser: the piece of furniture where your clothes live. Say ko-MO-da. Until version 0.2.1 the app was called Dresser, and the repository, the image and the settings in `.env` still are, so nothing changes on a server that runs it.

## Licence

[PolyForm Noncommercial 1.0.0](LICENSE). You may use, change and share it for anything that is not commercial, such as at home. Making money with it is not allowed. Versions up to 0.8.2 were published under AGPL-3.0 and stay under it. Parts made by others keep their own licences, such as the controls from [shadcn/ui](web/src/components/ui/LICENSE.md) (MIT). The names and logos of shops and services in the pictures belong to their owners.

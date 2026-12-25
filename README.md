<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.svg">
  <img alt="" src="docs/images/logo-light.svg" width="96" height="96">
</picture>

# Komoda

A self-hosted wardrobe and laundry app.

[![CI](https://github.com/Wiz1991/dresser/actions/workflows/ci.yml/badge.svg)](https://github.com/Wiz1991/dresser/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Wiz1991/dresser?color=111)](https://github.com/Wiz1991/dresser/releases)
[![Docker image](https://img.shields.io/badge/ghcr.io-dresser-111?logo=docker&logoColor=white)](https://github.com/Wiz1991/dresser/pkgs/container/dresser)
[![Licence: PolyForm Noncommercial](https://img.shields.io/badge/licence-PolyForm_Noncommercial-111)](LICENSE)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-dark.webp">
  <img alt="Komoda on a laptop, a tablet and a phone" src="docs/images/hero-light.webp">
</picture>

</div>

## Features

- Outfits from your clean clothes, by style and weather
- Laundry sorted into loads by care label, with the settings for your washing machine
- Weekly plan, trips and packing lists
- Add clothes from a photo, care label, barcode, shop link, receipt or order email
- Wishlist with price alerts
- An assistant you can type or talk to
- Virtual try-on (needs an AI key)
- A separate wardrobe for each person
- Installs on phones and computers, works offline, and has a view for a wall tablet
- Export and restore everything as one zip

## Getting started

You need [Docker](https://docs.docker.com/engine/install/) with Compose 2.24 or newer, and 2 GB of free memory.

1. Get the compose file:

   ```sh
   mkdir dresser && cd dresser
   curl -fsSLO https://raw.githubusercontent.com/Wiz1991/dresser/main/compose.yaml
   ```

2. Start it:

   ```sh
   docker compose up -d
   ```

3. Open `http://localhost:8080` and choose a name and a password. Do it right away, because the first person to open it owns the server.

To look around first, load the sample wardrobe under **You**, **Data**.

To update, run `docker compose pull && docker compose up -d`.

Notifications, installing the app, the microphone and offline use need HTTPS. The [deployment guide](docs/DEPLOY.md) covers Tailscale, Caddy, nginx, Traefik and Cloudflare Tunnel.

## Configuration

Settings go in `.env`, next to `compose.yaml`. Run `docker compose up -d` after a change. [`.env.example`](.env.example) lists every setting.

Nothing is required. Leave out what you don't need.

**Server**

| Variable | Default | Description |
|---|---|---|
| `TZ` | `Europe/London` | Time zone for wash times and reminders |
| `DRESSER_PORT` | `8080` | Port on the host |
| `DRESSER_URL` | | Public address, such as `https://wardrobe.example.com`. Needed for Google sign-in behind a proxy |
| `TRUST_PROXY` | | Set to `1` behind a reverse proxy |

**Sign-in** ([setup](docs/DEPLOY.md#signing-in))

| `SIGN_IN` | How people get in |
|---|---|
| `password` | A name and a password. You add the others in the app. The default for a new server |
| `google` | Google, for a list of addresses. The default when `OWNER_EMAIL` is set |
| `none` | No sign-in. Everybody picks their name. Only for a server that nobody outside your home can reach |

| Variable | Description |
|---|---|
| `OWNER_EMAIL` | Your Google address, for Google sign-in |
| `ALLOWED_EMAILS` | Other Google addresses that may sign in, separated by commas |
| `GOOGLE_CLIENT_ID`<br>`GOOGLE_CLIENT_SECRET` | For Google sign-in, Gmail and Google Calendar. Gmail and the calendar work with `password` too |

**Storage** ([setup](docs/DEPLOY.md#pictures-in-a-bucket-cloudflare-r2))

Pictures are stored in the Docker volume. To keep them in Cloudflare R2 or another S3 service instead, set all four:

| Variable | Description |
|---|---|
| `S3_ENDPOINT` | Address of the service, without the bucket |
| `S3_BUCKET` | Bucket name |
| `S3_ACCESS_KEY_ID`<br>`S3_SECRET_ACCESS_KEY` | Access key for that bucket |

**AI** ([setup and costs](docs/DEPLOY.md#ai-services))

The daily part of Komoda works without AI. The assistant, planning trips with it, and reading photos of care labels and receipts need a key. One key is enough to turn it on, and `OPENROUTER_API_KEY` covers everything.

| Variable | Reading and assistant | Pictures and try-on | Speech |
|---|:---:|:---:|:---:|
| `OPENROUTER_API_KEY` | ✓ | ✓ | ✓ |
| `OPENAI_API_KEY` | ✓ | | ✓ |
| `GEMINI_API_KEY` | ✓ | | ✓ |
| `ANTHROPIC_API_KEY` | ✓ | | |

Ollama and other OpenAI-compatible servers work too, with `AI_PROVIDER=other`, `AI_BASE_URL` and `AI_MODEL`.

**Shops** ([setup](docs/DEPLOY.md#shops-that-keep-servers-out))

| Variable | Description |
|---|---|
| `CHANNEL3_API_KEY` | Product details from shops that block servers, such as Zara, H&M and Zalando |

## Documentation

- [User guide](docs/GUIDE.md)
- [Deployment](docs/DEPLOY.md): HTTPS, Google, storage, AI, backups
- [Outgoing connections](docs/DEPLOY.md#which-addresses-it-calls): every address the server calls. There is no telemetry
- [Architecture](docs/ARCHITECTURE.md)
- [Changelog](CHANGELOG.md)

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) to run it from source. Report bugs in [Issues](https://github.com/Wiz1991/dresser/issues), ask in [Discussions](https://github.com/Wiz1991/dresser/discussions), and report security problems [privately](SECURITY.md).

Built with TypeScript, Node, Fastify, SQLite, React and Tailwind.

## Licence

[PolyForm Noncommercial 1.0.0](LICENSE): free to use, change and share, but not commercially. Versions up to 0.8.2 are under AGPL-3.0. Parts made by others keep their own licences, such as [shadcn/ui](web/src/components/ui/LICENSE.md) (MIT).

Komoda was called Dresser until version 0.2.1. The repository, the image and the settings keep that name.

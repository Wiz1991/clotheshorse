# Contributing

Bug reports, ideas, better words and code are all welcome. Be kind to each other: the [code of conduct](CODE_OF_CONDUCT.md) applies here.

- **Something does not work:** open an [issue](https://github.com/Wiz1991/dresser/issues). Say what you did, what you expected and what happened, and which version it was. Leave out names, addresses, keys and photos of yourself.
- **A hole in the security:** not in an issue. [SECURITY.md](SECURITY.md) says where.
- **A question:** ask in the [discussions](https://github.com/Wiz1991/dresser/discussions).
- **An idea or a larger change:** open an issue first, before you spend an evening on it.
- **A real account or key:** reports on how Gmail, a bucket or an AI service behave are especially useful, because the tests only use stand-ins.

## Setting it up

You need Node 24 or newer. Docker is only needed for the tests in a browser.

```sh
git clone https://github.com/Wiz1991/dresser.git
cd dresser
npm install
npm run models       # background removal, a few hundred MB, once
```

`npm run models` can wait. Without it cut-outs use a simpler method.

## Running it

In one terminal the server, which starts again when a file changes:

```sh
HOST=127.0.0.1 SIGN_IN=none npm run dev:server
```

In a second one the web app, which reloads by itself:

```sh
npm run dev:web
```

The app is at `http://localhost:5173`, and without a sign-in you are in at once. You, Data, **Sample wardrobe** gives you clothes to work with.

The data is in `data/`, which git ignores. To start afresh, delete `data/dresser.db` and the files beside it that begin the same way.

**You need no account and no key.** `node tests/fakes/all.ts` starts a stand-in for every outside service, AI included, and prints the variables that point the server at them. Put those in front of `npm run dev:server` to see the screens that only appear with a service.

## Tests

```sh
npm run types        # the compiler
npm run format       # layout and imports, done for you
npm run lint         # the same, only checked
npm test             # unit and integration tests, against the stand-ins
npx vitest run tests/integration/wardrobe/day.test.ts     # one file
scripts/e2e.sh       # builds the image, then runs every scenario on a laptop, a phone and a tablet
```

`scripts/e2e.sh` needs Docker, downloads two browsers the first time and takes a while. It removes the containers and volumes it made. `scripts/e2e.sh --project=server` tests only the container, its data and its API.

Every pull request runs the types, the web build, the unit tests, and the everyday scenarios on a laptop screen against a freshly built image.

No test calls a real service. Whatever talks to the outside has its address in the environment, and `tests/fakes/` answers there. A new service needs a new stand-in.

## What a good change looks like

- **One thing at a time.** Small changes are looked at sooner.
- **It keeps to the [rules that must hold](docs/ARCHITECTURE.md#rules-that-must-hold).** [ARCHITECTURE.md](docs/ARCHITECTURE.md) also says where things belong.
- **It comes with a test** when it changes what the app does. Test behaviour that matters to somebody, not that a function returns what it is given.
- **Screens follow [UI.md](docs/UI.md):** few words, clear buttons, right on a phone, a tablet and a laptop, in light and dark. Add a picture of before and after, with the sample wardrobe and not your own clothes.
- **No new dependency** unless there is no reasonable way without it. Say why in the pull request.
- **It works without an AI service,** or is simply not shown there.
- **The documents still fit.** What people see is in [GUIDE.md](docs/GUIDE.md), what operators set is in [DEPLOY.md](docs/DEPLOY.md) and `.env.example`. A line in [CHANGELOG.md](CHANGELOG.md) says what changed for them. It goes under a heading "Unreleased" at the top; add the heading when it is not there.
- **`npm run lint`, `npm run types` and `npm test` pass.**

Changed a table? Run `npm run db:generate -- --name <what>` and add what it writes to `server/migrations/`.

Never put real names, addresses, keys, order emails or photos of people into a test, an example or a picture.

## Making a release

Merging is enough. Once CI is green on main, `.github/workflows/release.yml` runs every browser test on every screen size, gives main the next version with `scripts/next-version.ts`, makes the tag, builds the image for Intel, AMD and ARM, publishes it, and makes the release from the changelog. Something under "Added" counts up the middle number, anything else the last one. A merge that only changes documents or tests makes no release. When another merge comes in between, both go out together.

To choose the number yourself, run `npm version <version> --no-git-tag-version` and give the version a section in [CHANGELOG.md](CHANGELOG.md) in your pull request.

## Licence

Komoda is under the [PolyForm Noncommercial License 1.0.0](LICENSE), which does not allow commercial use. What you contribute is published under the same licence.

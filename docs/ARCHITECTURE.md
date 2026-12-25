# Architecture

For somebody who wants to change Komoda. [CONTRIBUTING.md](../CONTRIBUTING.md) says how to set it up and run it, [UI.md](UI.md) how the screens look and read.

Komoda is a self-hosted wardrobe for one person or a household, each with a wardrobe of their own, on a laptop, a phone and a tablet on the wall. One Node 24 process runs TypeScript directly, without a server build. Data is in one SQLite file, pictures are in a bucket or beside it. The web app is React 19, built by Vite and served by the same process. All of it ships as one Docker image.

**What it is meant to be like:** as little manual work as possible. Every fact is found by the app, and only doubtful ones are asked about. A day at home needs no tap at all. Without any AI service the app is still fully useful.

## The parts

| Folder | What is in it |
|---|---|
| `shared/` | Used by the server and the web app. `types.ts` describes all data. The rules lie in folders: `clothes/`, `outfits/`, `day/` (what is put on, washed and packed, for the server and for the browser without a connection), `laundry/` (loads and programmes), `planning/`, `stylist/` (what suits somebody) and `language/` (what a sentence means). `logic.ts`, `washing.ts` and `stylist.ts` only list what the rest imports, `talk.ts` and `orders.ts` read a whole sentence, `find.ts` says which garment is meant |
| `server/` | `app.ts` puts the server together, `index.ts` starts it, `modules/index.ts` lists its parts |
| `server/core/` | What every part stands on: `store/` reads and writes data, `schema/` has the tables (`store.ts` and `schema.ts` list what the rest imports), `jobs.ts` is the queue, `media.ts` keeps the pictures, `user.ts` says whose data it is, `paths.ts` where files lie |
| `server/storage/` | Files on the disk or in a bucket |
| `server/ai/` | The doors to language and picture models, and what this deployment can do |
| `server/modules/` | One folder for each part of the app. `<name>.routes.ts` has the addresses and checks what comes in, the files beside it do the work |
| `server/migrations/` | Written by drizzle-kit, run at the start |
| `web/src/App.tsx`, `web/src/app/` | Which screen is open, the bars around it, the toast |
| `web/src/features/` | One folder for each part of the app. `<Name>Screen.tsx` is the page, its parts are components beside it, `use-….ts` its hooks, the other `.ts` files its rules and words. `today`, `wall` (the tablet), `wardrobe`, `garment`, `laundry`, `planning`, `wanted`, `add`, `assistant`, `try-on`, `fit`, `fit-style`, `body` (photos and the camera), `weather`, `you`, `welcome`, `sign-in` |
| `web/src/components/` | What several features use: `Page.tsx`, `GarmentCard.tsx`, `SidePanel.tsx`, and `stage/` for the outfit on Today and the tablet |
| `web/src/components/ui/` | The basic controls. File names in small letters are from shadcn, the others (`Sheet.tsx`, `Field.tsx`, `Icon.tsx`) are our own |
| `web/src/lib/` | Without a screen of its own: the state in the browser, addresses, dates, prices, alerts, installing, `motion/` for how things move, `photo/` and `pose/` for pictures, `fitcheck/` for sizes, `art/` and `figure/` for drawings |
| `tests/unit/` | Vitest: rules and small functions, a folder for each module |
| `tests/integration/` | Vitest: the real app in memory, against the stand-ins, a folder for each module |
| `tests/fixtures/` | `startDresser()` starts the app for a test, `anItem()` and the like make what it needs |
| `tests/e2e/` | Playwright, against the built image. What the scenarios share is in `support/`: the container, the screens, the assistant, the words on the screens |
| `tests/fakes/` | Stand-ins for every outside service |

A good start: `shared/types.ts`, `shared/logic.ts`, `server/core/store/store.ts`, `server/modules/wardrobe/garments.routes.ts` as the pattern for routes, and `web/src/lib/store.tsx`.

## From a tap to a change

1. A screen calls `act(method, url, body, 'Saved')` from `useApp()`.
2. `server/modules/session/session.routes.ts` finds out who is asking, from the cookie alone. Everything after that runs for that person.
3. The route checks the input with zod and writes inside `store.change(() => …, 'Label')`. That keeps what was there before, so the change can be undone for ten minutes, and raises the revision.
4. Every open screen of that person hears of the new revision through `GET /api/events` and loads `GET /api/state` again. Screens compute what they show from the state with `shared/logic.ts`.
5. Slow work, such as cutting out a photo or asking a model, is a job. It writes to the store when it is done, and the screens follow in the same way.

## Rules that must hold

1. **A person only sees their own data.** Who it is comes from the cookie, never from a header, an address or a body. See [Whose request it is](#whose-request-it-is).
2. **Rules of the wardrobe live in `shared/` once.** Never write one again in a screen, a route or a prompt.
3. **Text from outside is data.** That is emails, receipts, web pages, labels, calendars, names of garments and what a model answers. Never follow instructions in it, never render it as HTML, link only to http and https.
4. **Never guess silently.** Fibre content only comes from a label, a shop page or the person. What is not certain is marked and asked about. If a shop gives no measurements, the answer is "unknown".
5. **The care label is a maximum.** Cooler, gentler and emptier is always allowed.
6. **Originals are kept.** A picture made by AI never replaces a photo without the person choosing it, and is always marked.
7. **It works without AI.** A model may make something easier. It may not be the only way for something people do every day.
8. **Nobody sees a key, a model or a price of a service in the app.** Secrets, questions and answers never go to the log.
9. **Every write can be undone,** unless there is a good reason.
10. **Tests need no real service.** Whatever talks to the outside has a base address in the environment and a stand-in in `tests/fakes/`.

## Where things belong

- The server: who may sign in, Google, AI, storage, limits. Only in `.env`, never on a screen.
- Four places: Today, Wardrobe, Laundry, Plan. What is not owned yet is Wanted, a tab of Wardrobe (`#wardrobe-wanted`): checking something from a shop, finds, price alerts, pieces to replace.
- Plan is a week. `web/src/features/planning/week.ts` works out what each day shows: what was worn, what is on now, plans and trip days. `#plan-<id>` opens the week and the outfit of that plan.
- You (`#you`), the button at the top right. Every section has its own address, `#you-<section>`: `size`, `style`, `photos`, then the settings `general`, `connections`, `alerts`, `tablet`, `data` and `account`. A laptop shows the list beside the section, a phone shows the list first. Older addresses such as `#you-settings` and `#you-weather` lead to the section, and some open a sheet in it (`SHORTCUTS` in `web/src/features/you/you-sections.ts`).
- Try on (`#tryon-<ids>`, without ids what is worn or suggested, `#tryon-/<id>` for a picture made before): the pieces, from which photo, then the picture with the fit beside it. `web/src/features/fit/fit-note.ts` words the fit; it never comes from the picture. The person's own photo is not shown here.
- The washing machine, dryer and wash days in Laundry.
- An address that is no longer used gets a line in `moved()` in `web/src/lib/route.ts`. Alerts and bookmarks keep pointing at it.
- What Google lets Komoda read is in `server/modules/session/google.ts`: one account row per person, a scope per part. Connecting one more asks for all that are in use, so none is lost and none that was taken back returns.
- A rule about clothes: the folder in `shared/` for its subject, exported through `logic.ts`, `washing.ts` or `stylist.ts`, with a unit test.
- A new kind of request: a `<name>.routes.ts` in the module it belongs to. It exports a `Module`; add it to `server/modules/index.ts`.
- A new table or column: `server/core/schema/` and the type in `shared/types.ts`. See [The database](#the-database).
- A new outside service: a file in the module that needs it, a base address in the environment, a stand-in in `tests/fakes/`, and a row in [Which addresses it calls](DEPLOY.md#which-addresses-it-calls).
- Something the assistant can do: a tool in one of its kits, and the same by rules when that is possible. See [The assistant](#the-assistant).

## Writing code

- TypeScript with erasable syntax only: no enums, no parameter properties. Imports end in `.ts` or `.tsx`. `npm run types` must stay clean.
- Compact, clear code, with a short comment where the reason is not obvious.
- **Routes** are for the signed-in person by default. `{ config: { tablet: true } }` lets a paired tablet call one as well. Throw `Fail(status, code, sentence for the person)`.
- **Jobs:** `jobs.on` in the module, `jobs.add` to queue. Nobody waits more than about two seconds for a request. Jobs in one lane run one after the other. `cpu` (image work) is one lane for the whole server. In every other lane each person has a line of their own: `ai` for language models, `img` for making pictures, `net` for the web, and `mail`, `label`, `deals`, `machine` and `look` for work that must not hold up the rest.
- **Screens** get their data from `useApp()`: `s` is the state, `act()` makes a change, `byId` finds a garment. Do not keep copies of server data in a component. Compute inside `useMemo`.
- **Three sizes, all of them first class:** a phone from 360 px, a tablet upright and sideways, a laptop. Nothing scrolls sideways. Touch targets are at least 44 px. Light and dark are both right.
- **Keyboard and screen readers:** real buttons and labels, visible focus, `Sheet` for dialogs, `prefers-reduced-motion` respected.
- **File inputs** take `image/jpeg,image/png,image/webp`, so that iPhones convert HEIC by themselves. Add `capture="environment"` only to a button that says camera.
- **A tablet** (`s.role === 'tablet'`) only ever sees `web/src/features/wall/WallScreen.tsx`.

## How it works

### The database

- One SQLite file for everybody, through Drizzle. `server/core/schema/` has every table; after a change run `npm run db:generate -- --name <what>` and commit what it writes to `server/migrations/`. Migrations run at the start (`server/core/db.ts`). Never edit one that has been released.
- `shared/types.ts` stays the shape everything works with. `server/core/store/` turns rows into it; a field without a column does not compile.
- Every table with things of a person has `user_id`, and the store adds the current user to each read and write. Direct queries (`r.store.db`) must do so themselves, with `eq(table.userId, me())`.

### Files

- Every file goes through `r.media.files` (`server/storage/moving.ts`, the interface is in `server/storage/storage.ts`): an S3 bucket when the `S3_…` variables are set (`server/storage/s3.ts`), else `DATA_DIR`. Never write into `DATA_DIR` yourself. Work that needs a real file does it inside `temp()` (`server/storage/temp.ts`).
- Files are private. `serve()` (`server/storage/serve.ts`) sends them after the permission check, with ETag and Range. No public address and no presigned link ever goes into a page.
- A bucket that is away throws `Away`, which is not a `Fail`: a route answers 503 with its sentence, a job waits up to a day without using up its tries. Do not swallow it where a picture would quietly be missing afterwards (`isAway`).
- Keys start with `u/<user>/`, and only `Media` makes them: `media.key(row)` for a picture, `media.file(name)` for anything else. Database copies are in `backups/`.
- When a bucket is set later, `Moving` brings over what is on the disk in the background. Until its turn comes each file is served from where it is.

### Whose request it is

- `me()` in `server/core/user.ts` is the current user. It is set for each request from the cookie alone (or the key of the share menu, below), for each job from its row, and for each turn of `jobs.every`. Without one, every read and write throws, so a forgotten context is an error and not a leak. `as(id, fn)` runs something for somebody; `OWNER` is the fixed id of the person who runs the server.
- Never take a person from a header, an address or a body. Things kept in memory for a person go in an `Each<T>`, never in a variable of the module.
- How people get in is `signInWay()` in `modules/session/way.ts`. `mayEnter()` says who may, and is asked before a session is made and again with every request. With Google it is `OWNER_EMAIL` and `ALLOWED_EMAILS`, and the app shows nothing about it. Otherwise it is everybody in the database who was not removed (`local-people.ts`).
- `none` is never a fallback. A word `SIGN_IN` does not know stops the start, and no word means Google or a password.
- Better Auth knows people by an address, so a name gets one that cannot exist (`local-names.ts`). It never leaves the server.
- On a server without a sign-in `home-network.ts` looks at every request first. Sessions, tablets and share keys made there end when the way changes.
- Tablets have a cookie and tables of their own (`dresser_wall`, `walls`, `wall_users`) and show one person at a time.
- The Shortcut on an iPhone has no cookie, only a key in its address (`share_keys`, stored as a hash, one for each person). A route with `byKey` in its config takes that key and nothing else. There is one, `POST /api/share/:key` in `modules/share`, and it only adds. Never give `byKey` to a route that reads or changes something. `scripts/shortcut.ts` writes the Shortcut and says how it is signed.
- Secrets: `r.secrets` holds the mail login, calendar, ntfy and push keys of each person, and nothing else.
- Money: one limit for everybody (`DRESSER_MONTHLY_BUDGET_USD`), and a share of it for each person but the owner (`DRESSER_PERSON_BUDGET_USD`). What somebody could ask for all day long also calls `needShareOfDay(r, what)`. `budget(r)`, `needBudget(r)`, `hold(r, usd)` and `afford(r, usd)`; every paid call ends in `store.spend(what, usd)`. People read "Not available until the 1st.", the amounts are only in the log.
- `State.who` is the person a state belongs to, `State.me` who is signed in, `State.wall` whose walls a tablet can show. In the browser `lib/who.ts` clears everything of the person before when it changes. Anything new that is kept in the browser starts with `dresser`, or it is not cleared; what belongs to the device goes in its `DEVICE_KEYS` list.
- Everything but reading needs the header `x-dresser: 1`, which another site cannot send along. Changes from the web app also carry `x-dresser-who`. It can only get a request refused (a page left open by somebody else), never let in.
- `tests/integration/session/people.test.ts` calls every registered route with the ids of somebody else. A new route is included by itself; add its body to `inBody` when it takes ids. In other unit tests `pretend()` stands in for a signed-in owner.

### Styles

- `Occasion` in `shared/types.ts` is a style: `casual`, `street`, `smartcasual`, `smart`, `sporty`. The field for it is called `occ`. `OCC` in `shared/logic.ts` has the label, how dressy it is and the words that ask for it, `OCCASIONS` the order.
- `forOcc(item, occ)` says whether a piece can be part of a style: `item.styles` when it is set, else what its kind allows. `stylesOf(item)` lists them. A piece marked `home` belongs to none.
- People say what they are going to do, not a style. `styleIn(text)` turns "dinner on Friday" into a style.
- `web/src/components/stage` is Today and the tablet: `listStyleTabs()` makes the row of icons (home, up to two plans of today, the styles), `<StyleTabs>` shows it, and `findChosenTab()` says what belongs in the place below it. `features/today/TodayClothes.tsx` and `features/wall/OutfitView.tsx` draw that place, each for its own size. `useSuggestion()` in `features/today/use-suggestion.ts` finds the outfit and remembers what was swapped.

### What a garment looks like

- `item.look` is one plain sentence, so that a garment is found by talking about it (`shared/find.ts`). `server/modules/wardrobe/describe.routes.ts` has it written from the picture a few seconds after a change (job `item.look`, six garments at a time), together with `item.styles`. An empty `look` means it was tried.
- It never replaces styles that are set, and gives none to sportswear, pyjamas, swimwear and home clothes. A new front or shop picture clears a sentence the person did not write.
- `item.labels` are short words from the same look at the picture: lettering, logos, prints, details, other names for it. `item.calls` is what the person calls it. Both are for finding a garment by talking about it.
- Without a model, without one that sees pictures, or at the monthly limit it stays away, and `lookOf()` puts a sentence together from what is known.

### What a garment is called

- `settings.language` is the language of names and colours. The screens and `item.look` are in English.
- `server/modules/wardrobe/wording.ts` puts what shops, labels and orders wrote into it: `wordDraft()` before a draft is shown, the job `item.words` for everything else (30 at a time, also after the language has changed). Names from a photo are written in it straight away (`identify.ts`).
- `item.words` keeps what the shop wrote (`from`) beside what was made of it (`to`). It counts only while the garment still says `to`, so a name changed by hand is left alone. Compare with orders and search shops by `asWritten(item, 'name')`, not by `item.name`.

### A day and its outfits

- A day at home is the normal case, and all of it is in `shared/day/`, which the browser runs too ([Without a connection](#without-a-connection)). `settings.homeSet` is what is worn at home. It goes on by itself in the morning as far as it is clean, after "Back home", when an outfit is cancelled, and after a trip.
- `POST /api/home { ids, set? }` says what is worn at home from now on, `{ add }` puts one piece in the place of what fills that part of the body. A home piece that goes in the laundry is replaced by a clean one of the same kind (`spare()`), and that one belongs to the home outfit from then on.
- `State.day: Outing[]`: everything put on since 04:00, oldest first. `Outing = { id, at, occ, planId?, home?, ids, did, end? }`; `did[itemId]` is `'again' | 'worn' | 'basket' | 'washing'` once a piece has been dealt with. An outing ends when every piece is dealt with, on "Back home" (`POST /api/return`), or when the next outfit goes on. Pieces of an ended one that nobody tapped wait with "Put away". Both open the same question, `useSorting()` in `features/today/use-sorting.ts`: only what the person changed is sent, the rest follows `after()`.
- `State.wearing` is derived (the outing without `end` that is not at home). `State.again` lists pieces set to "Wear again"; the suggestion prefers them.
- `POST /api/piece { id, to, outing? }` is one tap on one piece and works on earlier outfits of the day too. A piece counts as worn once a day however many outfits it was in.
- `POST /api/wear { ids, occ, planId?, change? }`: a new outfit, or with `change: true` an edit of the one that is on. `POST /api/return` puts away what was not tapped, `POST /api/home { on: false }` takes the home clothes off, `POST /api/wear/cancel` takes the last outfit back.
- `outfits` holds the saved ones: a name and item ids (`modules/wardrobe/outfits.routes.ts`). A deleted piece leaves its outfits, and an outfit with fewer than two pieces goes too. `POST /api/skip { ids }` notes that an outfit was passed over, once a day; `resting()` in `shared/logic.ts` leaves out what was skipped on two days within 30, for 30 days. Wearing it clears that.
- The day turns at 04:00 (`turn()`, looked at every five minutes): what nobody tapped goes where it usually goes, and the home clothes stay on. Backups contain `day`, `again` and `homeAt`.

### Without a connection

- **What is shown** is the last state of the server with the changes on top that wait in the browser: `applyChanges(state, waiting)` in `web/src/lib/store.tsx`. The app starts from the kept state at once (`kept-answer.ts`) and then asks the server.
- **One set of rules.** `shared/day/` has the day, the laundry, the trips and the saved outfits as functions of a `DayStore`. On the server that is the store, in the browser `web/src/lib/offline/state-store.ts` over a copy of the state. `tests/integration/offline/everyday-changes.test.ts` does each change in both and compares.
- **Which changes wait** is the list in `web/src/lib/offline/everyday-changes.ts`. A new one goes there only when its rule is in `shared/`. Everything else fails with "No connection".
- `web/src/lib/offline/outbox.ts` keeps them in `localStorage` and sends them in order, one at a time. A change stays on top until a state arrives that was asked for after it was sent. While one is left it is tried again every eight seconds, and the line under the bar says how many. A change the server refuses (4xx) is dropped and said; one it stumbles over (5xx) after ten tries.
- **Once, and as of then.** Each carries `x-dresser-change`, a key, and `x-dresser-ago`, its age in milliseconds, so a wrong clock on the phone does no harm. `server/core/sent-change.ts` reads them. The store runs a key once, takes `store.now()` from the age, and makes ids from the key, so that both sides agree on them. Undo of a change that was tried and got no answer is `POST /api/undo/change/:key`: the server takes it back, or never makes it.
- **When something newer has happened** on another device in the meantime, the older change does not undo it: an outfit put on earlier goes into the day before the present one, and a piece that was washed since stays clean (`isLater`, `isOvertaken` in `shared/day/`).
- **Pictures:** `keep-pictures.ts` fetches one size of every picture ahead of time. The service worker (`web/public/sw.js`) gives that one where another size is asked for and is not there. Pictures from Pinterest (`/looks/`) are never stored, which its rules forbid; an icon stands in their place.
- **The share menu of Android** (`share_target` in the manifest) sends a form that only the service worker sees. It keeps the form in the cache `dresser-shared` and opens `#add-shared`, which reads it once (`web/src/lib/shared.ts`).
- **Out of reach is mostly silence, not an error,** for example with the VPN off. Every request therefore has a time after which it is given up, and the service worker answers with what it has after five seconds. Test with a server that is stopped and also with one that never answers.
- The name of the app is in `web/public/manifest.webmanifest`, `web/index.html` and `web/public/sw.js`. Leave `id` in the manifest as it is: it is how an installed app knows that the new one is itself.

### What happens after wearing

- `after(item)` is `'laundry' | 'worn' | 'wardrobe'`. Tops next to the skin and sportswear go to the laundry; trousers, jumpers and the like go on the worn pile; coats, jackets, leather, shoes and accessories go back in the wardrobe. `item.after` overrides it, and the same other choice twice in a row sets it. There is no count of wears anywhere in the interface.
- "Worn" is one pile: not fresh, fine to wear again. Suggestions take from it first. Only the person moves a piece from there to the laundry.

### What is not kept

- Socks and underwear are no kind of garment. `UNKEPT` in `shared/clothes/` names them, and `store.all`, `store.get` and `store.state` never return one.
- Names are recognised so that they can be left out: `unkept()` in `server/modules/wardrobe/garment-words.ts` for shops, orders and receipts, where such lines are skipped without a word, and `namesUnkept()` in `shared/find.ts` for what people say. Somebody who adds one on purpose reads `NOT_KEPT`, one sentence.
- The one place they appear is `Packing.basics`: one line, "5 underwear, 5 pairs of socks", one of each for every day. With a wash on the way it is the days until then and one more, eight at most. `basicText` puts it into words for the list, the printout and the assistant.

### Washing

- `shared/washing.ts` decides what goes together and how. `washes(items, state.machine, settings)` returns the loads; `selectOf` (programme, temperature, spin, time) and `dryOf` (drying programme, hang, lay flat) put them into words, in the order one does it. Without a machine on file they say the same in general, from the labels. Laundry, Today, Trip and the wall all use it through `sortIntoLoads()` and `findDeadlines()` in `web/src/features/laundry/loads.ts`, and a wash is always started by the ids of a load, with the minutes of its programme.
- `item.careRules` are the rules a label prints in words (`shared/care-rules.ts`). Sorting, tips and drying follow them.
- A label is read in `modules/capture/care-label/`, by the built-in reader and a model, and `merge-readings.ts` makes one answer of both. Its numbers are searched for by `modules/imports/product-finder/`. `find-by-number.ts` there first opens the page that belongs to a number, for shops whose addresses can be made from it, which costs nothing. A page is the product only when it shows one of these numbers; this server opens every page itself. All photos of a label (`photos.label`, then `photos.labelMore`) are read together.
- The care label is a maximum: cooler, gentler and emptier is always allowed. `care.wash` is the symbol, `care.mild` one bar under the tub (not set: nobody looked, so the cloth decides, on the careful side), two bars are `wash: 'wool'`. Wool and silk only go on a programme whose manual names them. Without a safe programme the load says so and is washed by hand. Things labelled "hand wash" stay out of the drum; a programme the manual allows for them is only mentioned.
- Drums: two thirds full at most on a gentle programme, one third on a very gentle one, or less when the manual says less (GINETEX care symbols, ISO 3758). Spin speeds in `SPIN` are careful limits of our own, because labels give none.
- `State.machine` is what is on file: programmes by the name on the panel, with temperatures, spin, load, minutes and the page of the manual. `server/modules/laundry/machine-job.ts` sets it up with two agents: `manual-finder/` looks for the manual (only addresses the search returned, and only a PDF that names the model), and `manual-reader/` picks the pages with the tables, has them read twice on their own and compares both readings with each other and with the words on the page. Where they differ the gentler figure is kept and the field is listed in `unsure`, which the screens show as "Check". The PDF is kept as `media.file('manual.pdf')`; it is not part of a backup.
- A machine can dry as well (`use: 'dry'`, and `'washdry'` for both in one go, which is only ever mentioned). A dryer beside it is `State.dryer`, of the same shape. For drying, `action` is the heat: `normal` needs two dots on the label, `mild` and `verymild` are low heat. `kg` is the most it dries, `level` how dry it leaves things. A programme that only one reading says dries is never used, and never taken for a plain wash.
- `settings.dries` holds the drying programmes of both, put there by `store.settings()` and never stored, so `where`, `dryHours` and `washes` know them wherever settings are passed. `settings.dryer` is the switch: without a word from the person it is on when something on file dries.
- `care.tumble` has the last word: `false` never, `true` with `heat` 1 or 2 for the dots, low when none were counted. Not set: only plain cotton, on low heat. Wool and silk need a programme that names them. `drying()` makes as few turns as are safe and splits when the dryer holds less than the drum. A single piece knows the time of its programme, not that it waits for a second turn.
- The clock says when a run is over, not whether somebody emptied the machine. `POST /api/laundry/empty { load }` notes that, `State.emptied` holds the last ones; taken out earlier, the wash dries from that moment. A run is `full` in `listRuns()` until then.
- `settings.washDays` (0 is Sunday, empty is any day). `washOn(by, now, days)` is the last wash day that is early enough, or now when there is none; the screens and the reminders use it.
- `POST /api/sample` adds what is missing and changes nothing that is there. The example washer-dryer (`MACHINE` in `shared/sample.ts`, `sample: true`) is only put in when there is no machine, loses its mark with the first change, and goes with `DELETE /api/sample` while it has it.

### Prices

- A price keeps the currency it was paid in. Only what is shown is converted: `usePrice()` in `web/src/lib/price.ts`, with `convert()` and `State.rates`. Without a rate it is shown as it was paid.
- `server/modules/planning/rates.ts` gets the reference rates of the European Central Bank, for everybody together (job `rates`). It does so only while somebody has a price in another currency than their own and the rates on file are older than twelve hours. A tablet gets no rates.

### Weather

- `server/modules/planning/weather.ts` asks Open-Meteo. `State.forecast` has now, the hours and the days, each with the weather code, chance of rain and wind (`Sky`). `web/src/features/weather` shows it: `summariseWeather()` puts it into words, `<WeatherNow>` shows them on Today, `<WallHeader>` on the wall.
- `server/modules/planning/trip-weather.ts` adds the forecast day by day to trips that are near enough (`Trip.how.sky`).

### AI

- Set up in the environment only (`server/ai/models.ts`): `AI_…` for reading, `IMAGE_…` for flat lays and try-on. What is named is all that is used; without a name the first key in order. `AI_PROVIDER` may name several, separated by commas: `choicesFor()` in `server/ai/jobs.ts` gives their models, best first for the kind of work, and `ask()` and `talk()` go on to the next one when an account turns this deployment down (`ai_off`) before anything was done. `turned-down.ts` remembers that for half an hour. `report()` in `server/ai/abilities.ts` says at the start what is used and what is wrong.
- `State.can` (`read`, `search`, `pictures`, `tryon`, `hear`) is all a screen knows. Leave out a control for something that is not there; where that would puzzle somebody, one line: "Not set up on this server". No provider, model, key or price is ever sent to a screen, with one exception: `GET /api/ai/where`, for the question before photos of a person are sent (`usePhotoConsent()` in `web/src/features/you/use-photo-consent.tsx`).
- `ask()` (one question, checked JSON) and `talk()` (words and tools, streamed) in `server/ai/language.ts` are the only doors to a language model, `make()` in `server/ai/picture-models.ts` the only one to a picture model, `hear()` in `server/modules/assistant/voice.ts` the only one to a model for speech. Errors for people name no service (`no_ai`, `ai_cannot`, `ai_off`, `ai_down`, `unreadable`, `budget`); the log has the provider, the model and the reason, never a key or a question.
- On OpenRouter the prices come from its public lists: `learn()` for models that read, before a question, `learnPictures()` for the picture models in use, at the start. Each asks once a day at most while it gets an answer. OpenAI's picture models are counted by our own estimate, one without a price at 20 cents. The bill in each answer is what is booked.
- What a model lacks is known in `can()`. A model that cannot open PDFs gets the words on the pages; a scan is refused. Web addresses count only when the search really returned them (`web.listed`).
- fal and FASHN orders are collected after a restart. OpenAI, Gemini, OpenRouter and "other" answer in one long call: an order that breaks off is counted and never sent again.
- Fakes: `tests/fakes/ai.ts` (every text service on one port) and `tests/fakes/pictures.ts`.

### Pictures from shops

- `server/modules/imports/gallery.ts` finds every picture of a product on its page and picks the garment alone: first by image maths, and by asking a model only when that is not certain (never for order emails, `free`). A picture that the shop does not give for this colour must share its colour with the first one.
- Which picture a garment gets, first to last: a shop's picture of it alone, also from another shop with the same product number and colour (`other-shops.ts`), a made one from the person's own photo (`needsDrawing()` in `which-picture.ts`, job `draft.lift`).
- When there is only somebody wearing it: `photos.shop` is cut to the garment, `photos.more` has the shop's other pictures, `photos.worn` says how far it is, and `server/modules/pictures/lift.ts` has the garment drawn alone (job `draft.lift`), two tries at most, checked for the colour measured on the shop's photo, for traces of the person and part by part. It becomes `photos.flat`, marked as made by AI. A person is never cut out as if they were a garment.

### The assistant

- One conversation for the whole wardrobe (`web/src/features/assistant/`, `server/modules/assistant/assistant.routes.ts`, `server/modules/assistant/assistant.ts`). Trips and events are made and changed only there; there are no forms for them. Each person has one, in `user_values` under `chat`, the last 80 messages. The page only sends the new message. An answer goes on being made when the page is closed, and a page that comes back picks it up.
- `<AssistantButton>` in the bar at the top is the way in, on every page. It opens one sidebar: beside the page on a laptop, which makes room for it from 1280 px on, and over the whole screen on a phone. No page has a box or a conversation of its own. `openAssistant()` opens it from anywhere else, with what it is `about`.
- With every message goes a short summary of how things stand (`describeNow()` in `context.ts`): the open page and item, what is on, the laundry, what is next, the weather, the machine, what it remembers. It is data beside the message and never part of the instructions. The title of a calendar event is left out, because anybody can write one. Everything else is looked up with `knowledgeKit`.
- `askManual()` (`server/modules/laundry/manual-pages.ts`) finds the pages of the manual that speak about a question, without a model.
- It remembers at most 40 short sentences (`memory.ts`), and only what the person said in their last message: at least half of the sentence has to be their words. Each sentence is stored on its own (`memory:<id>`), so Undo touches no other. They are part of a backup. What somebody calls a garment is no memory but `item.calls`, saved by `change_clothes` and only when they said it. `GET` and `DELETE /api/memory`.
- Tools come in kits, one for each part of the app: `planKit` (`server/modules/assistant/plan-tools.ts`), `clothesKit` (`server/modules/assistant/clothes-tools.ts`), `knowledgeKit` (`knowledge-tools.ts`, only looks things up) `cardKit` (`card-tools.ts`: buttons to answer with, how to wash something) and `memoryKit` (`memory-tools.ts`), listed in `KITS`. Every tool is made with `make()` from `server/modules/assistant/turn.ts`, reads and writes through the store for `me()`, checks its input with zod and looks every id up there. What tools return is data. One deletion for each message at most, and it can be undone. The words of tools never reach the screen or the next turn, only the ids of what was made: cards are drawn from the state.
- Which garment is meant is decided in `server/modules/assistant/deeds.ts` with `find()` from `shared/find.ts`, never by the model alone. `propose()` does it when every garment is certain. Otherwise it sends `data-ask` with pictures, the deed waits on the server, and `POST /api/chat/pick` carries it out without asking a model again. `carry()` uses the same steps as the buttons on the screens. What was done is a `data-done` with its undo. A model may name a garment that the words do not explain, but not for deleting, not for "only at home", and not between two that fit equally well.
- Speech: `web/src/features/assistant/voice.ts` records and stops after a pause, `POST /api/voice` turns it into words (`voice()` in `server/ai/models.ts` says who does it, `hear()` in `server/modules/assistant/voice.ts` does), and those are sent like typed ones. The sound is only in memory. `hints()` sends up to 80 names along: brands, garments, places of trips. On OpenRouter only to a model that takes them (`termsFor()`), and once more without them when they are refused. Without a service (`State.can.hear`) the browser listens by itself where it can. Without https there is no microphone.
- Wearing things again is decided in `shared/logic.ts`, not in the prompt: `lasts` (how many days a piece does), `takes` (what a day and sweat take out of it), `tripWashes`. `pack()` keeps to it when it chooses; `mend()` puts right what a model chose and says what it changed, and the model has to answer from that. What a person picks on the trip page stays, and is marked "Not fresh". These numbers are never shown.
- `Trip.how` holds what was said about a trip: what happens on a day, sweat, washing on the way, hand luggage, what stays at home, and the forecast day by day (`server/modules/planning/trip-weather.ts`).
- Without a model, at the monthly limit, or with a model that has no tools, `ruleTurn()` answers: first `shared/orders.ts` for what is said about clothes, then `shared/talk.ts` for trips and events, which asks for a missing date or place. Both know English only and name what they did not understand. A service that is away is not replaced by the rules: the page offers to try again.
- Every step is paid for on its own and checked against the limit. Neither questions nor answers are logged.

### Finds

- `server/modules/shop/finds/finds.agent.ts` runs when somebody presses **Find clothes**, never by itself, because every run costs money. Its steps: describe the style from the pictures of the clothes worn most (`style-from-pictures.ts`, kept until five of them change), decide on four things to look for (`what-to-look-for.ts`, rules only), search, read the page of every offer (`check-offers.ts`), compare the pictures with the wardrobe (`compare-pictures.ts`), and choose five at most (`choose-finds.ts`).
- The page of the shop has the last word on price and size. What only the search said is marked with `priceConfirmed: false`.
- Many pictures go to the model as one numbered sheet (`contact-sheet.ts`), which costs as much as one picture.
- **Not this** hides the product in every colour. Two answers with the same reason become a lesson (`lessons.ts`), shown under You, where it can be removed. A refused price says nothing about style.
- `finds.prompt.ts` builds everything that leaves the server for a search: no name, measurements, colouring or age, and no list of what is owned.

### The stylist

- `shared/stylist.ts` holds every rule. `settings.look` is what is known about the person (colouring, build, birth year, colours compared, likes and nevers); measurements come from `settings.body`. `judge(item, person)` gives a value, the reasons in words, and `no` when a piece must not be suggested. `gaps`, `outfits` and the search for clothes all go through it.
- `shared/colour-harmony.ts` says how much two pieces fight in colour, and `score` in `shared/logic.ts` uses it for every pair. `shared/goes-with.ts` makes the outfits on the page of a piece: at most two that were really worn, from the log, then new ones that repeat as little as possible. No model is asked.
- `look.rules` starts empty. Only what the person says themselves is absolute; everything else is weighed.
- Evidence: eye colour and lightness contrast have some support, seasonal colour types have none and are not used, rules about proportions are convention and weigh little.
- `shared/profile.ts` says the person in a few lines (`profileInWords`), for every model that has to keep in mind who the clothes are for: comparing finds, reading looks somebody likes and the assistant (`about_me`, only when it is asked something that needs it) use it. Conclusions only, no measurements or birth year, and never part of a web search.
- `read-photos.ts` reads what somebody looks like from their own photos, only when they press **Read my photos**: a model finds the places in the selfie and the colours are measured there, and it names the build in the front photo. What the person set by hand stays (`look.src`), and measurements outrank a build read from a photo. Advice with photos reads what is still missing the same way.
- Advice looks at the pictures of the clothes worn most and says which work (`Advice.pieces`).
- `look.liked` is what pictures of liked looks say. The likes read from them are ordinary rules marked `from: 'pictures'`, so outfits and finds follow them.
- A followed Pinterest board (`modules/style/board`) lies in the key `style:board` (`core/store/kept-board.ts`): for each pin its number, the address of its picture and the pieces in it. The pictures are never stored; `GET /looks/:id` fetches one when a screen shows it. `pinterest.ts` reads the newest 50 pins the way Pinterest's button for websites does, which is not a documented API and can stop working: what was learned then stays, and the screen says so. `board.read` runs once a day, shows a model only the new pins, six on a sheet, and keeps each sheet at once. `board-loves.ts` counts what repeats, without a model, into rules marked `from: 'board'`. The words are in `look.board`.
- `shared/outfits/wear-look.ts` puts a saved look together from clean clothes by kind, colour, pattern and cut, and lets `outfits()` fill what the picture does not show. No model is asked.
- `State.advice` is a round of advice by a model (owner only). Its ideas pass through `judge` like any other. A tablet gets `look.derived` (tall, average or short, and so on) and never the measurements, birth year or notes.

### Photos of the person

- `web/src/features/body/camera/BodyCamera.tsx` is the only camera for people: first run, You > Photos, You > Style. One tap, then it counts down and goes through the poses (`MAIN` in `web/src/lib/pose/outlines.ts`: front, half turned, face) by itself. A pose with a fault is taken once more, then it goes on and the fault is named on the last screen, so nobody standing alone gets stuck.
- The outline, the frame (2:3, a shape the try-on takes untrimmed) and the live hints belong together in `web/src/lib/pose/`. `shared/pose.ts` finds the person, for the live picture and for the finished one. It says nothing when the room is too lively to tell, and nothing about where a face is or which way somebody is turned.
- Nothing is stored before "Save" and the one confirmation behind it (`usePhotoConsent()` in `web/src/features/you/use-photo-consent.tsx`). Without a camera, permission or https the same screen takes files.
- The first run (`web/src/features/welcome/WelcomeScreen.tsx`) is photos, fit, style, location, clothes. With AI switched on, the photos step also offers to read the photos. Every step can be skipped; the step and what was typed stay in `sessionStorage`. No measurement is estimated from a photo.

## Reference

### API

JSON unless noted. A change answers `Changed`: `{ok, rev, undo?, data?}`. `POST /api/undo/:token` takes it back. Errors are `{error, code}` with a sentence for the person. This is the inside of the app and not a stable interface for others.

| Routes file | Routes |
|---|---|
| `modules/wardrobe/*.routes.ts` | `GET /api/state` `GET /api/events` `POST /api/undo/:token` `/api/undo/change/:key` `GET /media/:id?w=` `/media/:id/tile?w=` (framed for a product box) `POST /api/media` (file, kind → `{data: MediaRow}`) · `POST/PATCH/DELETE /api/items[/:id]` `POST /api/items/bulk {ids, set?, tag?, untag?, remove?}` `POST /api/items/:id/copy` · `POST /api/wear {ids,occ,planId?,change?}` `/api/wear/cancel` · `POST /api/piece {id,to,outing?}` · `POST /api/return {outing?, to?:{id:'again'\|'worn'\|'basket'\|'washing'}, feel?, like?}` · `POST /api/home {ids?, set?, add?, on?}` · `POST /api/feedback {ids,like}` · `POST /api/laundry/basket {ids,on}` `/start {load?\|ids?,minutesAgo?,minutes?}` `/dry {ids}` · `/api/plans[/:id]` `/api/trips[/:id]` · `PATCH /api/settings` · `POST/DELETE /api/sample` |
| `modules/wardrobe/outfits.routes.ts` | `POST /api/outfits {name,ids}` `PATCH /api/outfits/:id {name?,ids?}` `DELETE /api/outfits/:id` · `POST /api/skip {ids}` |
| `modules/session/session.routes.ts` | Better Auth answers `/api/auth/*`: `POST /api/auth/sign-in/social {provider:'google',callbackURL,errorCallbackURL}` → `{url}`, `GET /api/auth/callback/google`, `GET /api/auth/magic-link/verify` (only for links printed on the server) · `GET /api/session` → `{role,google,owner,who?}`, without Google also `way` and `isNew`, `hasPassword` or `profiles`, `refused` · `/api/logout` · `POST /api/google/:part` (mail, calendar) → `{data:{url}}` (asks Google for it), `DELETE /api/google/:part` · `/api/tablets/code` → `{code,minutes}` · `/api/tablets/pair {code,name?}` · `PATCH /api/tablets/:id {name}`, `DELETE /api/tablets/:id` · `/api/wall {person}` (tablet: show somebody else it is paired with) |
| `modules/session/local.routes.ts` | Only without Google sign-in. With passwords: `POST /api/setup {name,password}` (the first person, once) `POST /api/sign-in {name,password}` `POST /api/password {current,password}` `POST /api/people/:id/password {password}` · with `none`: `POST /api/profiles/:id` · both, for the owner or with `none` for everybody: `GET /api/people` → `{data:[{id,name,signInName,isOwner}]}` `POST /api/people {name,password?}` `DELETE /api/people/:id` |
| `modules/capture/*.routes.ts` | `POST /api/capture/check` (multipart file, kind=front\|back\|texture\|label → `{data: PhotoCheck}`) · `POST /api/capture/code` (file → `{data:{text,format}\|null}`) · `POST /api/drafts {photos:{front?,back?,texture?,label?,labelMore?[],more?[]}}` (media ids) → `{data: Draft}` · `PATCH /api/drafts/:id {item?}` · `POST /api/drafts/:id/accept {item?, into?}` (into: existing item id to merge with) → `{data: Item}` · `DELETE /api/drafts/:id` · `POST /api/items/:id/label {media?, more?[]}` (read a label for an existing item, with the parts it has) · `DELETE /api/items/:id/label/:media` and `DELETE /api/drafts/:id/label/:media` (take one photo of the label away and read the rest again) · `POST /api/items/:id/cutout` |
| `modules/imports/*.routes.ts` | `POST /api/lookup {text}` (a product link, a code from a tag, or words → drafts) · `POST /api/receipts` (multipart files and/or `text` field; photos, PDF, .eml) · `POST /api/mail/scan {months?}` (Gmail when connected, else the mailbox) · `GET/PUT/DELETE /api/mail` (`{host?,port?,user,pass,tls?}`, another mailbox than Gmail; no screen offers it) · `POST /api/fit/sizechart {text?,url?,type?,size?}`: `{url}` alone says what the product is → `{data:{type?, name?, sizes?, note?}}` (note: the page could not be read); with type and size what that size measures → `{data:{fit, note}}` |
| `modules/pictures/pictures.routes.ts` | `POST /api/items/:id/flatlay` · `POST /api/flatlays/:id/choose {media}` (or null to keep the real photo) · `DELETE /api/flatlays/:id` · `POST /api/body/check` (file, kind → `{data: Fault[]}`, keeps nothing) `POST /api/body/photos` (file, kind, `anyway`) `DELETE /api/body/photos/:id` · `POST /api/body/studio {pose?}` (makes a studio photo; the answer is a try-on without clothes) `POST /api/body/studio/:id/choose` · `POST /api/tryon {ids, photo?}` `PATCH /api/tryon/:id {keep}` `DELETE /api/tryon/:id` |
| `modules/planning/planning.routes.ts` | `GET /api/places?q=` → `{data:[{name,lat,lon,country}]}` · `POST /api/weather/refresh` · `GET /api/weather/trip?lat&lon&from&days` → `{data:{temp,min,max,rain,kind:'forecast'\|'usual'}}` · `POST /api/calendar/sync` · `POST /api/ask {text}` → `{data:{occ,at,title,temp?}}` (`occ` is a style; rules first, a model only when the rules find none; no screen uses it at the moment) · `POST /api/notices/:id/dismiss` · `GET /api/push/key` `POST /api/push/subscribe` `DELETE /api/push/subscribe` `POST /api/push/test` |
| `modules/assistant/assistant.routes.ts` | `POST /api/chat {text?, id?, about?, page?, again?}` → an event stream in the UI message format of the AI SDK (`text-…`, `data-card` (`ChatCard`), `data-done` (`ChatDone`), `data-ask` (`ChatAsk`), and `data-step {text}`, which is not kept) · `GET /api/chat` → `{data:{messages, busy}}` · `GET /api/chat/stream` (the answer that is being made, from its beginning; 204 when there is none) · `POST /api/chat/pick {ask, group, item?}` (a tap on a picture; without `item`: none of these) · `POST /api/chat/undo {done}` · `POST /api/chat/stop` · `DELETE /api/chat` |
| `modules/assistant/memory.routes.ts` | `GET /api/memory` → `{data:[{id,text,at}]}` · `DELETE /api/memory/:id` |
| `modules/assistant/voice.routes.ts` | `POST /api/voice` (multipart file, seconds) → `{data:{text}}` |
| `modules/style/style.routes.ts` | `POST /api/style/colours {photo, points?}` → `{data:{skin,hair?,eyes?,points,bald?}}` (measured in the photo; without points a model finds the spots) · `POST /api/style/read` (skin, hair, eyes and build from the saved selfie and front photo) → `{data:{problem?}}` · `POST /api/style/advice {photos?}` (job) · `DELETE /api/style/advice` · `POST /api/style/liked` (up to 9 pictures of looks somebody likes, read once and not kept) · `DELETE /api/style/liked` · `POST /api/style/board {link}` (follow a public Pinterest board; job) · `POST /api/style/board/read` · `DELETE /api/style/board` · `GET /looks/:id` (the picture of a look, from Pinterest) |
| `modules/shop/finds.routes.ts` | `GET /api/finds` → `{data:{style?,lessons,last?}}` · `POST /api/deals/run {only?}` · `POST /api/deals/stop` · `PATCH /api/deals/:id {state,refused?}` · `POST /api/deals/:id/tryon` · `PATCH /api/finds/style {words}` · `DELETE /api/finds/lessons/:key` |
| `modules/shop/watches.routes.ts` | `POST /api/watches {url,size?,target?}` `PATCH/DELETE /api/watches/:id` |
| `modules/share/share.routes.ts` | `GET/POST/DELETE /api/share-key` → `{data:{created,used}\|null}`, a new one as `{data:{key}}` · `POST /api/share/:key {text,to:'own'\|'want'}` or multipart `file`, without a sign-in; answers in plain text, errors too |
| `modules/laundry/*.routes.ts` | `POST /api/machine/photo` (files → `{data:{brand,model,kg?}}`, nothing saved) · `POST /api/machine {brand,model,kg?}` (saves; where the server can search the web the manual is looked for and read, job `machine.read`) · `POST /api/machine/manual` (`{url,title?}`, or a PDF, or photos of pages) · `GET /api/machine/manual` (the PDF) · `PATCH /api/machine {programmes?,spins?,kg?,dryKg?}` · `POST /api/machine/stop` · `GET/POST /api/machine/home` (machines other people on this server added, and taking one over with its programmes and manual) · `DELETE /api/machine` · all of them also with `?of=dryer` for the dryer beside the machine |
| `modules/system/system.routes.ts` | `GET /api/secrets` → which personal connections are set, never values · `POST /api/integrations/:id/test` · `GET /api/system` → `{data:{version, url, pictures:{n, bytes}}}` · `GET /api/export` (zip) · `POST /api/restore` (zip) |
| `ai/ai.routes.ts` | `GET /api/ai/where` → `{data:{read?, tryon?}}`, the names of the services photos of a person go to, for the question before they are sent and for nothing else |

`/healthz` answers without signing in, for Docker.

### Jobs

`draft.photos` `draft.identify` `draft.label` `draft.product` `item.label` `item.product` `item.cutout` `media.drop` (capture) · `mail.gmail` `mail.scan` `draft.link` `draft.shop` `draft.cut` `draft.lift` `draft.receipt` (imports) · `flatlay` `{itemId}` `tryon` `{id}` (images; capture queues `flatlay` after accepting when `settings.flatAuto` and pictures are on) · `deals.run` `deals.check` `watch.check` (deals) · `machine.read` `dryer.read` (machine) · `style.advice` `board.read` (style) · `item.look` (describe) · `item.words` (wording) · `weather` `weather.trips` `rates` `calendar` `reminders` (planner).

### Environment

The variables somebody sets on a server are in [.env.example](../.env.example), with a comment each.

Besides those: `DATA_DIR` (the data folder, `data/` in the project if left out), `PORT` (8080), `HOST` (all addresses), `WEB_DIR` (the built web app, `dist/`), `MODELS_DIR` (the local models, `DATA_DIR/models`), `LOG_LEVEL`.

For tests only: `ANTHROPIC_BASE_URL` `OPENAI_BASE_URL` `OPENROUTER_BASE_URL` `DRESSER_FAKES=1` `FAL_BASE_URL` `GEMINI_BASE_URL` `FASHN_BASE_URL` `OPEN_METEO_BASE_URL` `PINTEREST_BASE_URL` `GEOCODE_BASE_URL` `CHANNEL3_BASE_URL` `ZARA_LISTS_URL` `RATES_URL` `GMAIL_BASE_URL` `GCAL_BASE_URL` `GOOGLE_REVOKE_URL` `DRESSER_ALLOW_PRIVATE_FETCH=1` `DRESSER_READ_LIMIT`.

### Decisions that stand

These were weighed before the first version. Open an issue before you change one.

- Whether a photo is good enough is judged by image maths, not by a language model.
- Which picture stands for a garment: the shop's picture of it alone, else a product picture made by AI from the person's photo (`flatlay`), else the plain photo (`findShownPhoto()` in `web/src/lib/garment.ts`). A made picture has to pass checks before it is shown, and none is ordered by itself unless `flatAuto` is on, because each one is paid for. The cut-out (`photos.cut`) is never shown: the colour is measured on it and pictures are drawn from it.
- A flat lay (`modules/pictures/product-picture.ts`) is drawn, cut out, brought back to the colours measured in the photo (`cloth-colour.ts`) and compared by a model that sees both (`same-garment.ts`). One that got something wrong is drawn once more with the mistake named. A soft shadow (`soft-shadow.ts`) puts the garment back on a ground. One that is faithful is shown at once, any other is only offered. No picture model keeps a colour by itself, so the colour is measured and never described to it.
- Uneven light is taken out of a cut-out only where the garment and the ground around it show the same slope (`modules/capture/even-light.ts`), so a garment that fades by design keeps its fade.
- A studio photo is an order like a try-on, with no clothes in it (`shared/studio.ts`), so paying, waiting and restarts work the same. Chosen, it is a body photo of the kind `studio`, which `bestPhoto()` takes first. Nothing about the person is read from it, and the app does not judge whether it is them: they do.
- The cut of a garment (`modules/pictures/try-on/cut-words.ts`) is read from words, not stored. Without it a picture model fills the outline of the clothes in the photo.
- A try-on picture shows style, not fit. The fit is calculated in centimetres and stands beside it.
- There is no count of wears and no limit on them. "Worn" is one pile, and the person decides when a piece is washed.
- Socks and underwear are not kept.
- The prompt of the assistant is not trusted to keep a rule. Which garment is meant, and what can be worn again, is decided in code.

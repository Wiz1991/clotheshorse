# How the screens look and read

Komoda should feel like a regular clothing store: white, black, product boxes, a dark theme, few words, quick controls. How the code is put together is in [ARCHITECTURE.md](ARCHITECTURE.md).

Sources: Uniqlo, Everlane and Arket product pages; Apple HIG (Writing, Buttons); Vercel Web Interface Guidelines; Shopify content guidelines.

## Text
1. If the screen works without a sentence, delete the sentence. No intros, no explaining what a screen is for, no reassurance.
2. Never show an assumption or a missing setting as content. Unknown weather: show no weather. Only Today offers one line to choose the town. Unknown price: leave the row out. Never "assumed", "not known yet", "unconfirmed", "no price yet".
3. Setup requests live in Settings and in the one screen that cannot work without them. Never as a stray link.
4. Titles are nouns: "Laundry", "Black jeans". Not sentences, not questions, no "your"/"my".
5. Buttons are one or two words, verb first: "Wear this", "Start wash", "Save", "Add photo". The same action has the same word everywhere (list below).
6. Status is one to three words: "Clean", "Worn", "In laundry", "Washing", "Dry Thu morning", "Away". When something is dry is an estimate, so it is a part of the day, always from `dryText` or `dryWhen` in `shared/logic.ts`.
7. Numbers are digits. Dates: "Today", "Tomorrow", "Thu 24 Dec". Times: "14:00". Units after a space: "12 °C" is written "12°".
8. Sentence case. No full stop on labels, statuses and single-line notes. No exclamation marks.
9. Help text only under a field whose format is not obvious, and only one line. Prefer an example as the placeholder.
10. Empty: a drawing of the komoda, a title of up to four words and one button. Never a blank page.
11. Errors say what to do: "Add a sharper photo".
12. Detail that some people want (why this outfit, where a fact came from) goes in a closed `<Folded>` or an info popover, never in the way.

Words: Wear, Keep (worn, but fine to wear again, and all coats and shoes), Laundry (goes in the basket), Start wash, Emptied (the machine), Clean, Home (the clothes for at home), Wear this, Different outfit, Back home, Take off, Put away, Change (one piece of what is on or shown), Swap (the same in a plan), Shuffle (the outfit of a plan), Try on, Wanted, Price alert, Replace, Bought it, Trip, Plan, Add, Edit, Change (a plan, by talking), Delete, Save, Cancel, Done, Undo.

## Layout
1. One primary (black) button per view, normal size. Everything else is outline, ghost or an icon. Never full width on a laptop.
2. Buttons are 36 px high with a mouse, 44 px on touch (`Button` does this). Never bigger, except on the wall tablet.
3. Product boxes: picture on `bg-tile`, 4:5, square corners, no border, no shadow, all of one size with the garment about equally large (`<GarmentPicture isTile>` in a `relative` box); below it name (14 px), one muted line, one status. Grid gap 8 px sideways, 32 px down. 2 columns on a phone, 3 on a tablet, 4 to 5 on a laptop.
4. Group with space and one hairline. No cards in cards, no coloured panels, no shadows except dialogs and menus.
5. One size of heading per level: page 24 px medium, section 16 px medium. Text 14 to 15 px. Muted text for the second line only.
6. Colour only for meaning: red for delete and overdue, green tick for fits. Always with a word or icon.
7. Icons: lucide, 1.5 stroke, 18 to 20 px. An icon alone needs an `aria-label` and a tooltip title, and only for things everyone knows (close, search, settings, more).
8. Content starts at the top. No heroes. Rare actions go in a "…" menu.
9. Use `components/ui/*` and Tailwind classes. No new CSS files. These are the shadcn/ui components on [Base UI](https://base-ui.com) in the look of Komoda: what opens, traps the focus, follows a finger or listens to the keyboard comes from the library, never write it again.

## Motion
Something moves to show where it comes from, where it goes and what a finger has done. Nothing moves only to look good, and nobody waits for it: what is new can be used while it still arrives.
- **Springs:** everything uses one of the four in `theme.css`, each with its time. `--move`: a mark, a row, something small. `--snap`: a switch or a tick, the only one that overshoots a little. `--page`: a page. `--sheet`: what comes from an edge. Code reads them with `spring()` from `lib/motion/play.ts`.
- **Pages** (`app/choose-turn.ts` says which, `app/turn-page.ts` moves them): the four tabs fade, a page further in comes from the right and leaves to the right. On a laptop pages only fade. The picture of a garment grows into its page and shrinks back: put `{...pictureOf(item.id)}` on the box around a picture that opens it. When the browser has moved the page itself, as Safari does with a swipe, nothing moves a second time.
- **Sheets** come from the bottom of a phone and are pulled down to close; in the middle of a larger screen they grow a little. `Sheet` is the Drawer of Base UI and does all of it.
- **A page that changes** takes its final shape at once: what is where, how high it is and how far the page is scrolled. Only then does everything slide from where it was seen to its new place, all with one spring (`lib/motion/moving.tsx`). So never animate a height, a margin or the scroll position, and never scroll step by step: set the scroll position in a layout effect of the same change. A press half way is fine, the movement goes on from where things are seen.
- **What goes:** React takes it out at once. For what stands by itself, such as a sheet, `ref={keepForExit}` puts it back for the way out, which `theme.css` describes under `data-leaving`; in the middle of a page the parts below do, all from `lib/motion/moving.tsx`. Nobody can press it. Never keep something in the state only to animate it.
- **Lists** that change while somebody looks: `<MovingList>` instead of `ul`, `<MovingGrid>` for a grid. The children need keys. A few that come or go slide and fade. Another filter, order or search is another list and fades in, because nobody can follow twenty clothes that cross each other. Lines between rows that open belong to the row below (`LoadList`).
- No library does this: `motion` and auto-animate measure where things are on the page, so they leap when the page is scrolled in the same change.
- **What opens** in the middle of a page goes in `<Reveal>`. One of a row, such as a week: `<Passing>`. A change that gives the whole page another shape, such as the assistant beside it: `fadePage()`.
- **Choices:** the mark slides from one to the next by itself: `slides` on the row, with `slides-line` for a line under it.
- **Under the finger:** `press` for buttons, `press-picture` for a card, `press-row` for a row of a list. `Button` has it already.
- **Less motion:** whoever asks their device for it gets short fades. CSS does that by itself; code asks `isCalm()`.
- Move only `transform`, `translate`, `scale` and `opacity`. `Folded` and `details` are the exceptions, and the `top` of the message, which stands by itself.

## Talking
- Answers are one to three short sentences of plain text; everything that can be seen is on the card under them, and a card stands only once, under the last answer about it. While it works it says with what ("Checking the weather in Lisbon"). No name, no face, no greeting.
- What was done is a row with the pictures, one or two words ("At home", "Deleted") and Undo. When it is not certain which garment is meant: "Which one?" ("This one?" for a single picture) and pictures to tap.
- All of it is in `features/assistant`: `<Conversation>` has the messages, `<AnswerCard>` picks the card for an answer, `CardParts.tsx` has what the cards are made of.
- Out loud: `<TalkBar>` stands in the place of the field, one button 96 px high that is found without looking. The hanger on it swings with the voice of the person, slowly while it works and lightly while it speaks; a word beside it says the same. Every state has a sound too (`sound.ts`), because nobody may be looking.
- `<AssistantButton>` in the bar at the top is the way in, on every page; on a phone it is `<AssistantTab>`, in the middle of the bar at the bottom. It opens one sidebar: beside the page on a laptop, which makes room for it from 1280 px on, and over the whole screen on a phone. No page has a box or a conversation of its own.
- `openAssistant({ about })` opens the same sidebar for a trip, an event or a garment. That is what "Change" does. **Trip** on Plan opens it with the first words written.

## Build it like this
Finished examples to copy from: `features/wardrobe/WardrobeScreen.tsx`, `features/garment/GarmentScreen.tsx`, `features/planning/PlanScreen.tsx`. Look at them running before starting.
- Page frame: `<Page>` from `components/Page.tsx`, then `h1` `text-2xl font-medium` with the one screen action to its right. Sections: `<SectionHeading title note>buttons</SectionHeading>`, 48 px apart (`grid gap-12`).
- Clothes: `<GarmentGrid>` + `<GarmentCard>` (big), `<GarmentThumbnails>` (small, in rows), `<OutfitTile>` in `<OutfitGrid>` for an outfit on Today: a tap changes the piece, and the note below only says what matters (`wornNote`), never "Clean". Coming home is asked once, in `<BackHomeSheet>` (`<ComingHome>` on the tablet), not with buttons under each piece. In Wardrobe a tap opens `<PiecePanel>`, an outfit opens `<LookPanel>`. Do not make another card for a garment. A small box with a padding also gets `has-[.photo]:p-0`, so that a photo fills it, and a box that is not 4:5 gets `[&_.photo]:object-contain!`, so that nothing of the garment is cut off. Plan opens `<DayPanel>`, one tab for each outfit of the day.
- List and detail: `TWO_COLUMNS` and `SIDE_COLUMN` from `components/SidePanel.tsx` put a second column of 380 px beside a list from 1024 px, and `<SidePanel>` in it is a sheet on a phone. What a screen has at the top goes in `<TopBar>` (`components/TopBar.tsx`), which is the bar of the app itself on a phone.
- Lists: `ul` `divide-y border-y`, rows `flex items-center gap-4 py-3`, text `text-sm`, second line `text-[13px] text-muted-foreground`, action on the right as `<Button variant="outline" size="sm">`.
- Choices: more than three options → `Select`. Two or three → `SegmentedControl` from `components/ui`. What to wear → `<StyleTabs>`, one row of icons, with one place below it that shows what belongs to the icon (`components/stage`), on Today and on the tablet. Filters → an outline button that shows a row of `Chip`s in place. Rare actions → `…` menu. Details → open sections with a heading; an `Accordion` only for what few people want.
- Dialogs: `Sheet` from `components/ui/Sheet.tsx` (centred, bottom sheet on phones). Inside `<SheetInPlace value={true}>` the same sheet is drawn in the page instead: the right column of Today on a laptop. Forms inside: `Field` + shadcn `Input`/`Select`/`Textarea`, buttons right aligned at the bottom.
- A load that waits is `<LoadDetails>`, one that runs or dries `<RunDetails>` (`features/laundry`): one button, what to set as a list, then the pieces. On Today it is a row of `<NextWash>`, a link to `#laundry-<load>`. The tablet has them in large, `<WallLoadSheet>` (`features/wall`). What to set on the machine is the largest text: programme, temperature, spin, time.
- Empty: `<EmptyState title="No results" drawing="searched"><Button>…</Button></EmptyState>`. The drawings are listed in `web/src/components/Drawing.tsx`. They all show the same oak chest of drawers, in the state the page is in, and work on both themes. `node scripts/draw.ts` makes them again from `scripts/drawings/`, and a new one is a new scene in `scripts/drawings/index.ts`. They stand still. Waiting: `<Spinner label="Reading label" />`.
- Dates and states come from `lib/words.ts`: `date`, `time`, `soon`, `statusText`, `n`. No full weekday sentences. Prices of things people own or could buy go through `usePrice()` from `lib/price.ts`, which shows them in the chosen currency.
- The wall is read from across the room and tapped in passing: main buttons 80 px, at the bottom, nothing to tap at the top but Close. What opens there stands in the place of the outfit, not in a dialog.
- Weather: `<WeatherNow>`, one line, on Today, `summariseWeather()` for the words, there and on the wall, `<SkyIcon>` next to a temperature anywhere else (`features/weather`).
- Toasts: one to three words ("Saved", "Planned", "Deleted"); Undo is added for you.
- Icons through `Icon` names in `components/ui/Icon.tsx`; add a lucide icon there when one is missing.
- The only stylesheet is `web/src/theme.css` (tokens and a few base rules).
- The camera screen is always black, in both themes, with one instruction of up to three words that can be read from the other side of the room. Outlines of people come from `features/body/PoseOutline.tsx`: `PoseGuide` over the live picture, `PosePicture` in an empty box.

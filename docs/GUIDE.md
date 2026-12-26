# Using Komoda

This is the manual for somebody who uses the app. How to put it on a server is in [DEPLOY.md](DEPLOY.md).

The daily part runs without any outside account. Komoda is young, so keep a [backup](#backup).

- [First steps](#first-steps)
- [Every day](#every-day)
- [Washing](#washing)
- [Plans and trips](#plans-and-trips)
- [The assistant](#the-assistant)
- [What works without AI](#what-works-without-ai)
- [What AI adds](#what-ai-adds)
- [The tablet](#the-tablet)
- [Backup](#backup)
- [Problems and answers](#problems-and-answers)

## First steps

1. **The first screens** ask for photos of you, your sizes, what you like to wear, your town and your first clothes. You can skip any of them. The weather needs the town.
2. **Add clothes.** Press the plus at the top. You can take photos, scan a barcode or the QR code on a care label, paste a link to a shop, add a receipt or read your order emails. Order emails need [Google](DEPLOY.md#google-sign-in-and-gmail) on the server. On a laptop you can also drop photos, receipts and saved emails on the page. What was found waits under **To review**: **Save** takes a piece as it is, a tap on it opens it to check first, and **Save all** takes everything that is clear.
3. **Or look around first.** The sample wardrobe has made-up clothes and an example washer-dryer. Add and remove it under **You**, the person at the top right, in **Data**.
4. **Install it.** You, Account, **Install app**, and [here](#on-your-phone-and-computer) for each device. Open it from there and switch on alerts: You, Alerts, **This device**. Both need [HTTPS](DEPLOY.md#why-https).
5. **Add your washing machine.** Laundry, **Machine**. Take a photo of the plate inside the door or type the model. The tumble dryer and your wash days are in the same place.

Somebody else at home can have a wardrobe of their own on the same server. [Several people](DEPLOY.md#several-people) says how to let them in.

**Names** come from the shop or, when no shop has the piece, from your photo. With an AI service they are written in the language you choose in You, General, **Language**, whatever language the shop uses. Choose another one and the names follow after a few seconds. A name you typed yourself is never changed.

Socks and underwear are not kept in Komoda. The packing list of a trip has one line that says how many to take, and that is all.

## Every day

**Today** has one row of icons and one place below it. The icons are **Home**, up to two plans of today, and the five styles: **Casual**, **Street**, **Smart casual**, **Smart** and **Sporty**. A dot marks what you have on while you look at something else.

**At home.** Komoda assumes a day at home. What you wear there stays on, day after day, until you change it.

- Tap a piece to change it. In the same place, **Laundry** puts it in the laundry, and a clean one of the same kind takes its place, if there is one. **Take off** leaves it out, and **Details** opens its page.
- **Add** puts one more piece on.

**Going out.** Press a style, or a plan of today. The place below shows an outfit for the weather from your own clothes. **Different outfit** shows the next one, a tap on a piece changes that piece, and **Wear this** puts it on. If you change your mind, press the dots beside **Back home**, then **Not wearing this**.

![Today on a phone: at home, an outfit to put on, changing a piece, and coming home](images/today-phone.webp)

![Today on a laptop: changing a piece and coming home, beside the outfit](images/today-laptop.webp)

**Coming home.** Press **Back home**. Every piece is already sorted by its kind, and you only change what is different today: **Keep** or **Laundry**. Coats, shoes and accessories just say **Keep**. When one is dirty, open it and choose **Needs cleaning**. You can also say that you were **Too cold** or **Too warm**, and Komoda dresses you a little warmer or lighter from then on. **Done** puts everything away, and your home clothes are on again.

| Kind | Goes to |
|---|---|
| T-shirts, shirts, polo shirts, sportswear | **Laundry** |
| Jeans, trousers, jumpers, hoodies | **Keep**: not fresh, but fine to wear again |
| Coats, jackets, leather, shoes, accessories | **Keep**, back in the wardrobe |

You can set this for one piece on its own page, under **After wearing**. If you choose otherwise twice in a row, Komoda remembers that for the piece.

**A second outfit on the same day:** press another icon and **Wear this**. The first one waits on Today with **Put away**, which asks the same as **Back home**. If you never press it, the clothes are put away by their kind at four in the morning.

**The weather** is one line on Today: the temperature, when it rains, and the lowest and highest of the day. Tap it for the next hours and the coming days.

**What comes next** is below the clothes, or beside them on a laptop: the wash that is needed first, or the one in the machine until you press **Emptied**, and the next plan with its outfit. A second plan on the same day is named after it. Everything else is under Laundry and Plan.

**Clothes, in Wardrobe.** Tap a piece to see it, on a laptop beside the list. **Wear today** puts it on over what you have on, **Laundry** puts it in the basket. **Goes with** has up to four outfits: first what you really wore it with, then new ones. Tap one to wear it or save it. **Details** has the materials, the care label, the fit if you measured it, what it cost and your notes. You change its styles under **Edit**, **More**.

**Saved outfits.** **Save outfit** on Today, or on an outfit under **Goes with**, keeps it under a name in Wardrobe, **Outfits**. There you see which are all clean and wear one with a tap. **Change** puts other pieces in it. If you press **Different outfit** past the same outfit on two days, it is not offered again for a month.

**Looks from Pinterest** are below them when you follow a board (You, Style, **Looks you like**). Tap one: Komoda puts it together from your own clean clothes, says what stands in for what, and lists what is missing. **Find** looks for that piece in shops.

**Prices** are shown in the currency you choose in You, General. One in another currency is converted with the daily reference rates of the European Central Bank, and the page of the garment also says what you paid.

## Washing

Komoda sorts the laundry into loads by care label, material and colour, and keeps apart what could run, felt or tear. The one that is needed first is open: beside the list on a laptop, in it on a phone. With your washing machine on file it says exactly what to set, in the order you do it: the programme by the name on your machine, temperature, spin and time, then the dryer and the detergent. Without a machine it says the same in general terms, from the labels.

Below that is each piece, with what to turn inside out or put in a mesh bag, whether it goes in the dryer, hangs or dries flat, and how hot to iron it. The cross leaves a piece for another wash.

**Stain** is below the pieces of a load, at Back home and in the menu of a piece. Pick what made it, and the piece says what to do before the wash: soak it, put detergent on it, or show it to the cleaner. It hangs to dry until the stain is out, because the heat of a dryer sets it. Put away clean, the piece loses the mark. Is the stain still there, mark it again.

**Before nothing clean is left,** when one T-shirt is clean and the rest is in the laundry, that wash comes first and you get an alert in the evening. What is in the machine or drying counts as clean.

**Start wash** when the machine runs, and Komoda says when it is ready. The other loads then say when the machine is free. Press **Emptied** when you take the wash out, and you see what to hang. **Put away** makes everything clean. If you forget, the clock does it.

**Dryer.** A washer-dryer and a dryer of its own both work. Only what its label allows goes in the dryer, on low heat unless the label has two dots. When the dryer holds less than the drum, Komoda splits the load.

**Wash days.** Choose one or more under **Machine**, and Komoda suggests the last one before you need something. When none is early enough, it says to wash today.

**The manual.** The programmes come from the manual of your machine. Komoda looks for it on the web by the model number, or you give it a link, the PDF, or photos of the pages. This needs an AI service. It reads the manual twice, Komoda compares both readings with each other and with the page, and asks about whatever it is not sure of: **Right** or **Change**. You can open the page and correct any figure. Without an AI service you type the programmes in.

**The care label has the last word,** so photograph the labels of anything you care about, every page that has something printed on it. Rules in words count too: "wash separately" gives a piece its own load, and "dry flat" keeps it out of the dryer. Where labels give no number, such as for the spin speed, Komoda stays on the careful side. When nothing on the machine is safe for a piece, it says so instead of guessing.

## Plans and trips

**Plan** is the next seven days, today first: columns on a laptop, a list on a phone. The arrows go to the days after and before, and past days show what you wore. A day can hold several outfits, each with its own time, such as one for work and one for dinner.

Tap an outfit to see its pieces, change its time or swap a piece. **Different outfit** shows the next one, and what has to be washed first is said there. **Plan** adds an outfit to a day: pick what you want to wear.

A trip is made by writing, the way you would to a friend. **Trip** opens the [assistant](#the-assistant) for that: "Lisbon from the 3rd to the 7th, two days of hiking, one nice dinner, hand luggage only".

You get a trip with an outfit for each day, the weather there and a packing list, made from what you own and what is clean by then. Go on writing to change it: "no boots", "I'll sweat a lot on day 2", "can wash on day 3". **Change** on a trip or an event does the same. On the page of the trip you tick off what is in the bag and press **Done packing**.

Komoda works out by itself what can be worn again: T-shirts for one day, trousers, jumpers and shoes for several, merino and sports clothes in between. After a very sweaty day everything but coat and shoes needs a wash.

Events from Google Calendar get an outfit too, once you connect it in You, Connections. Komoda only reads the calendar.

## The assistant

**Assistant** at the top of every page opens a sidebar: beside the page on a laptop, over the whole screen on a phone. There is one conversation for everything. On the page of a garment or a trip, "this" means that one.

It needs an [AI key](#what-ai-adds) on the server. You write as you like and in your own language:

- "I'm wearing the grey sweatpants with the rock T-shirt"
- "Put the black jeans in the laundry", "wash the darks"
- "I ruined the green shirt", "I threw away the white T-shirt", "I lent the hoodie to Tom"
- "What goes with the green linen shirt?"
- "I bought a navy linen shirt", or a link to a shop
- "Dinner on Friday at 20:00", "Lisbon, 3 to 7 January, two days of hiking"

Each message costs a few cents. It only talks about clothes and what belongs to them, and takes 120 messages an hour from each person. When the credit or the limit of the server's key is used up, it says so and does nothing. When the service is away, you get a button to try again.

When several garments could be meant, you see their pictures, and nothing happens until you tap one or say which. What was done stands under the answer, with **Undo** for ten minutes. "Undo that" works as well.

**Speaking.** There is a microphone in the sidebar when Komoda is opened over HTTPS and there is something that can listen: a service for [speech](#what-ai-adds) on the server, or else the browser itself. It stops after a pause and sends what it understood. With a service the recording goes there, with up to 80 names from your wardrobe and trips to listen for, and Komoda does not keep it. A browser that listens by itself may send the sound to its maker.

**Talking.** What you say is answered out loud, and then it listens again, so you do not need the screen. It names the garments and reads out what there is to choose from.

- Two rising notes: it listens. A quiet tick: it is working. Two falling notes: it has stopped.
- It stops when you say nothing for a few seconds, or say "stop".
- A tap on the large button makes it quiet and listens. While it listens, a tap sends what you said so far. Talking over it does nothing.
- The keyboard beside it goes back to writing. What you type is answered in writing only.
- **…**, **Answer silently** switches the voice off on this device.

Your server makes the voice itself, so the words stay there, and an iPhone on silent plays it too. When that does not work, a voice of your device or browser reads instead. On an iPhone that one is quiet in silent mode, and on some computers it is a voice of Google, which gets the words of the answer. When nothing can be read out, the screen says so.

The conversation stays on your server. You clear it under **…** at the top of the sidebar.

## On your phone and computer

Komoda is a web app that installs like any other app, with an icon of its own and without the bars of the browser. It needs [HTTPS](DEPLOY.md#why-https).

| Device | How |
|---|---|
| iPhone and iPad | Share, **Add to Home Screen**. |
| Android, Chrome, Edge or Samsung Internet | **Install** in Komoda, or the menu of the browser, **Install app** or **Add to Home screen**. |
| Android, Firefox | Menu, **Install**. |
| Windows, Linux, Mac and Chromebook, Chrome or Edge | **Install** in Komoda, or the button at the end of the address bar. |
| Windows, Firefox 143 or later | The **Web apps** button in the address bar. |
| Mac, Safari 17 or later | File, **Add to Dock**. |

Updates come by themselves. A line in the app says when one is ready.

### From the share menu

See something in a shop, or have a photo of it? Press **Share** there and pick **Komoda**. With a link you choose **Mine**, and it waits under Add, or **Wanted**, and its price is followed. Photos wait under Add.

**Android:** Komoda is in the share menu once it is installed from Chrome, Edge or Samsung Internet. An app that was installed before may need a day to get there.

**iPhone and iPad:** Apple does not let web apps into the share menu, so a Shortcut does it. [Whoever runs the server](DEPLOY.md#the-share-menu-of-iphones) has to put it there first. On the iPhone, open You, Connections, **iPhone share menu**, **Set up**:

1. **Copy** the address.
2. **Get** the Shortcut and add it. Paste the address when it asks.
3. Share something and pick **Komoda**. If it is not in sight, scroll down to it, or put it at the top with **Edit Actions**. The first time, the iPhone asks whether it may send to your server.

The address works like a password for one thing: whoever has it can add clothes and prices to follow, and can't see or change anything. **Options**, **Turn off** ends it. The iPhone has to reach your server, so with a VPN the VPN has to be on.

If the Shortcut can't be added, make it by hand in the Shortcuts app. Create one called Komoda, switch on **Show in Share Sheet** for URLs, text and images, and add **Get Contents of URL** with your address, method **POST**, body **JSON** and two text fields: `text` with **Shortcut Input**, and `to` with `own` or `want`. Then add **Show Notification** with **Contents of URL**. For photos use body **Form** with a file field called `file`, after **Convert Image** to JPEG.

### Without a connection

Komoda still opens and shows everything as it was last: your clothes with their pictures and care labels, outfits, laundry, plans and trips. That is also so when the server is off, or the VPN it is behind. Under the bar at the top stands **Offline**.

- **What you do every day goes on:** putting an outfit on, Back home, sorting into laundry or worn, starting and emptying a wash, ticking off the packing list, plans and saved outfits. It is kept on the device, "2 to send", and sent when the server is there again, with the time at which you did it. Undo works too.
- **New photos of clothes** wait on the device as well, under Add, and are read later.
- **What needs the server waits for it:** the assistant, trying on, shop links, prices, receipts, settings and changes to a garment.

The pictures are fetched a few seconds after you open Komoda with a connection, so leave it open for a moment the first time. With the data saver of the phone on, only pictures you have looked at are kept. Signing out removes all of it from the device.

## What works without AI

Everything you do daily: outfits for the weather and the style, laundry, loads, drying times, planned outfits, the calendar, fit in centimetres, colours and shapes that suit you, price alerts, reminders, backup.

The assistant does not work without AI. As trips are made by writing to it, neither do new trips.

Adding clothes also works. Photos are checked and cut out on your server, barcodes and QR codes are read, shop links give name, price, colour and cloth, and most order emails, PDF receipts and pasted receipts are understood. Photos of care labels and receipts are kept but not read, so you choose fibres and care yourself.

## What AI adds

It is set up on the server, for everybody who uses it. Nobody chooses, sees or pays for a service in the app, and what is not set up is not shown there. Whoever runs the server pays the service directly. [AI services](DEPLOY.md#ai-services) has the shortest setup.

| Key on the server | Reads and advises | Product pictures and try-on | Speech | Rough cost |
|---|---|---|---|---|
| `OPENROUTER_API_KEY` | yes | yes | yes | What the models cost there. With the setup in [DEPLOY.md](DEPLOY.md#ai-services): reading as below, about 3 cents a product picture, 9 a try-on, a tenth of a cent for a minute of speech |
| `OPENAI_API_KEY` | yes | no | yes | Reading as below |
| `GEMINI_API_KEY` | yes | no | yes | Reading as below |
| `ANTHROPIC_API_KEY` | yes | no | no | Up to 5 cents for each thing you add, about 40 cents once for the manual of a washing machine, usually under 15 cents for a round of advice. A search for offers can cost more, as each web search is charged on top |
| `AI_BASE_URL` with `AI_MODEL` | yes, without web search | no | with `VOICE_PROVIDER=other` and `VOICE_MODEL` | Nothing at an address in your home network |

The costs are estimates, with prices from December 2026. Adding 100 pieces with a product picture of each comes to about $5, once. A picture that got something wrong is made a second time, which can double the price of that one. After that, a few new things and a few try-ons a month stay under about $3.

Komoda does not count or limit what is spent. That is set [at the service](DEPLOY.md#what-ai-may-cost), on the key.

**Reading** means: naming what is in a photo, care labels, photos of receipts and order emails, the manual of your washing machine, a description of each garment, the assistant, clothes to buy that suit you, each with a link to the shop, and advice on your style.

**Descriptions.** A few seconds after a garment is added, its picture goes to the service that reads, if its model can see pictures. It writes one sentence on what the garment looks like, so that the assistant finds it, and says which of the five styles it belongs to. Garments you already have get theirs too. Sportswear and things only for at home get the sentence alone. You can change both under **Edit**, **More**, and styles you chose yourself stay as they are.

**Product pictures** show a garment as a web shop would: smooth, straight, evenly lit, with a soft shadow. A picture from the shop itself always comes first and is never redrawn. Without one, **Make product picture** on a garment has one made from your photo. Komoda puts its colours back to the ones in the photo and compares the two. A faithful one becomes the main picture. A doubtful one is only offered, with what differs. Until there is one, you see your photo as you took it. It is marked **AI image**, your own photo stays, and you can make that the main picture again. What the photo does not show is a guess, so photograph the whole garment. On OpenRouter this costs about 3 cents a garment, about 6 when it takes two tries. You, General, **Product pictures** makes them by themselves for new clothes without a shop picture. That is off until you switch it on.

**Clothes from a shop** are shown on their own. Komoda goes through all pictures of the product and takes the one of just the garment, which needs no AI. When the shop only shows it on a model, Komoda looks for the same product at other shops, if a model that searches the web is there. Only when none of them has a picture of the garment alone, and you took no photo of your own, Komoda cuts the photo to the garment and has a picture made of the garment alone from all the views the shop has. It compares the result with the shop's photos and keeps the shop photo when it does not match. For clothes from order emails this happens once you keep them.

**A Pinterest board** becomes part of your taste when you paste its link under You, Style, **Looks you like**. It has to be public. Once a day Komoda looks for new pins, and only those go to the service that reads. It writes down the clothes in them. What repeats shows up under **Likes and dislikes**, where you can remove it for good. Komoda keeps the words and colours, not the pictures. Of a large board it reads the newest 50 pins to begin with.

**Pictures made by AI** are always marked, and never replace your own photo unless you choose them.

**Photos of you** go nowhere but your server or your bucket until you use them. A try-on sends your photo, and the one of your face if there is one, to the service for pictures, which is named when you confirm it. Komoda never does this by itself. The service that reads gets photos of you only when you press **Read my photos**, or ask for advice while **Send my photos along** is on. It is on for the first advice, with the name of the service below it, and off after that. Pictures of looks you like are read once by the same service and not kept.

**A studio photo** gives try-ons a better start than a photo from the bedroom. Add a front and a face photo under You, Photos, choose a pose, then press **Make studio photo**. It sends them, and the one from the side if there is one, to the service for pictures, and makes one picture of you as a model in a studio. Look closely whether it is you. **Use** takes it for try-ons from the front, **Make another** tries again or another pose, all of them stay to switch between, and deleting it goes back to your own photo. Your colours and build are never read from it.

**Try on** starts from Today, a garment, a saved outfit, a day or a trip in Plan, Wanted, and You, Photos. Tap a piece to swap it, choose from which side you want to be seen, and press **Try on**. It takes about a minute, and you can leave the page. Then **Keep** the picture, or **Wear this**. All pictures stay under You, Photos.

How a garment is cut is taken from its name, tags and notes. Add a tag such as **oversized** or **slim** when the picture shows it otherwise. A close-up photo of the cloth helps to keep ribs and weaves.

A try-on picture shows style, not fit. The fit stands beside it: from measurements when there are some, otherwise from your usual size, and when neither is known Komoda says so.

## The tablet

A tablet in the bathroom or bedroom shows Today and the laundry in large, and nothing else.

- **On the tablet itself:** sign in, then You, Tablet, **This device**.
- **From your phone or laptop:** You, Tablet, **Another device**, and scan the code with the tablet or type its six digits there. Then give the tablet a name. A code works for ten minutes.
- **Several people:** tap the clock on the tablet, then **Add person**, and type the code from **You, Tablet** of the other person. Their names stand at the top, and a tap changes over.
- **To leave:** tap the clock, then **Leave tablet view**. You can also remove the tablet in You, Tablet on another device.

It hangs either way, wide or upright. It works like Today: the same row of icons, **Wear this**, **Different outfit** and **Back home**, and a tap on a piece changes it. When you come home, a tap on a piece changes between **Keep** and **Laundry**.

One wash is always in sight. While it waits, you see what to select on the machine. While it runs, you see when it is ready. When it is done, it lights up and says what goes in the dryer and what to hang. Press **Emptied** when the machine is empty. **Laundry** above it opens all loads.

![The tablet, wide: coming home, and a wash that is finished](images/tablet-wide.webp)

![The tablet, upright: an outfit, coming home, and a wash that is finished](images/tablet-upright.webp)

Between 22:00 and 6:00 the screen is dark and only shows the time. Touch it to wake it. **Night**, behind the clock, makes it dark at any hour.

A tablet does not get prices, shops, notes, measurements or photos of you. The screen only stays on over [HTTPS](DEPLOY.md#why-https).

## Backup

You, Data, Backup, **Download** gives you one zip with all facts, a spreadsheet and all pictures. **Restore** in the same place puts it back, here or on another server, and replaces what is there. Keys and sign-ins are not in it.

The server also keeps a copy of its database for each of the last seven nights. Those have no pictures, so they are no substitute. [Backups](DEPLOY.md#backups) shows how to copy everything.

## Problems and answers

| What you see | What to do |
|---|---|
| The page does not open | `docker compose ps` on the server should say "healthy". If not, `docker compose logs dresser` says why. |
| "port is already allocated" | Something else uses 8080. Set `DRESSER_PORT=8090` in `.env`. |
| "This address is not on the list" | You chose another Google account, or this address is not in `OWNER_EMAIL` or `ALLOWED_EMAILS` in `.env`. |
| Google says "redirect_uri_mismatch" | The address in your browser is not the one entered at Google, or `DRESSER_URL` is missing. See [Google sign-in and Gmail](DEPLOY.md#google-sign-in-and-gmail). |
| Google sign-in does not work at all | `docker compose exec dresser node server/sign-in.ts` prints a link that lets you in. |
| Gmail stops after a week | The project at Google is still on "Testing". Publish it, then connect once more. |
| Password forgotten | Whoever owns the server gives you a new one in You, Account, **People**. If that is you: `docker compose exec dresser node server/new-password.ts`. |
| "This Komoda has no sign-in …" | It only opens on the home network, and under a name it knows. See [Signing in](DEPLOY.md#signing-in). |
| "Too many tries" or "Too many wrong passwords" | Wait as long as it says. |
| Signed out after moving to HTTPS | Sign in once more; the new address is a new site for the browser. |
| "Offline", but the internet works | The device does not reach your server. Look whether the VPN is on, such as Tailscale, and whether the server runs. |
| "2 to send" does not go away | It goes once the server answers. Keep Komoda open for a moment; it looks every eight seconds. |
| No **Install** | It needs HTTPS and is not offered in a private window. Firefox on a Mac or on Linux can't install web apps; Chrome and Edge can. |
| No alerts on the iPhone | They need HTTPS, iOS 16.4 or later, and Komoda opened from the home screen, not from Safari. You, Alerts has a test. |
| The tablet goes dark | HTTPS again, or set the tablet's own screen lock to "Never" and keep it on power. |
| Devices do not follow each other | The proxy in front holds back `/api/events`. See [Behind a proxy you already have](DEPLOY.md#behind-a-proxy-you-already-have). |
| Colours are read wrong, or product pictures show some of the background | The background remover needs about 1.5 GB for a few seconds. With less, a simpler method takes over. Free some memory or raise `DRESSER_MEMORY`, and photograph on a plain sheet in daylight. |
| "The bucket does not answer", or pictures are missing | `docker compose exec dresser node server/storage-check.ts` says why. Everything else goes on, and nothing is lost. |
| "The bucket did not accept the key" | Copy `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY` again. For an EU bucket, `S3_ENDPOINT` has `.eu.` in it. |
| A price is not in your currency | There is no exchange rate for one of the two currencies, or the European Central Bank could not be reached. The price is shown as it was paid. |
| There is no microphone | Open Komoda over HTTPS. It also needs a service for [speech](#what-ai-adds), or a browser that can listen by itself. |
| Reminders come at the wrong hour | Set `TZ` in `.env`, for example `TZ=Europe/Amsterdam`. |

Something else? Ask in the [discussions](https://github.com/Wiz1991/dresser/discussions), or look through the [issues](https://github.com/Wiz1991/dresser/issues) and open a new one. Leave out names, addresses, keys and photos of yourself.

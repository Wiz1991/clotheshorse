# Security

Komoda holds photos of people, what they own and where they are going. If you find a way to get at any of that, please say so in private first.

## Reporting a problem

Open the [Security tab](https://github.com/Wiz1991/dresser/security) of this repository and press **Report a vulnerability**, or go [straight to the form](https://github.com/Wiz1991/dresser/security/advisories/new). Only the maintainers can read it.

Please do not open an issue or a pull request about it before there is a fix.

What helps:

- the version, from Settings, Account, or the tag of the image
- how it is set up: HTTPS or not, which proxy, one person or several
- the steps, one by one, and what you could see or do
- what is in the log, without keys, tokens, addresses and photos

Test only on a server of your own.

## Which versions are looked after

The newest release. Komoda is at 0.x, so fixes come in a new release and not for older ones.

## What the app protects

- **Who gets in.** With Google, only addresses in `OWNER_EMAIL` and `ALLOWED_EMAILS` can sign in, or with a link that is printed on the server. The list is checked again with every request. With passwords, only people the owner added can. Passwords are stored as hashes, and wrong tries are counted for each network address and each account. A server with `SIGN_IN=none` lets in everybody who reaches it from the home network, as anybody. That is only ever on when it is set by name: a wrong word there stops the start.
- **One person from another.** Everybody only sees their own data. Who is asking comes from the cookie and nothing else, apart from the share menu below. A test calls every route with the ids of somebody else.
- **Tablets.** A paired tablet gets outfits and laundry, without prices, shops, notes, measurements or photos of people. Codes run out after ten minutes, and wrong tries are counted.
- **The share menu of an iPhone.** Its Shortcut has an address with a key that can only add links and photos for one person. It shows nothing, only its hash is stored, and it ends when sharing is turned off, when a new one is made or when the person is taken off the list. It is part of the address, so a proxy in front may write it in its log.
- **Files.** Pictures are sent only after the check above. There are no public addresses, also not with a bucket.
- **Connections.** Permissions from Google and other saved logins are encrypted, with a key that is not in the database.
- **Your network.** Links from people, emails and web pages cannot lead to addresses on your own network or on the server.
- **Content from outside.** Emails, web pages, PDFs and calendars are read apart, with a limit on time and memory. What they say is treated as data, also by the assistant.
- **The AI you pay for.** The assistant is for clothes only. That is checked outside the model too: code and long texts are cut off, and there are limits for each answer and for each person in an hour. What all of it may cost is a limit you set on the key at the service. The other questions to a model return fixed fields, and no address of the app passes a text on to a model as it is. A short off-topic answer can still get through when somebody tries hard.
- **The server around it.** The container runs without special rights as an ordinary user and can write only to `/data` and `/tmp`.

## What you have to do as the operator

- Open a new server right after its first start and choose your password. Until then it belongs to whoever comes first.
- Never use `SIGN_IN=none` on a server the internet can reach. Komoda refuses visitors it sees coming from outside, but it cannot see all of them.
- Put [HTTPS](docs/DEPLOY.md#why-https) in front. Without it sign-ins travel in the open.
- On a server the internet can reach, set `DRESSER_BIND=127.0.0.1` before the first start. Docker opens its ports past a firewall such as ufw.
- Set `TRUST_PROXY` only when a proxy is really in front.
- Keep `.env` to yourself. It holds your keys. Set `DRESSER_SECRET` and keep a copy of it somewhere else.
- Keep the bucket private, and give its key access to that one bucket only.
- Install updates, and make [backups](docs/DEPLOY.md#backups). Whoever has a copy of the data volume has all of it.

## What it does not protect against

- Whoever runs the server can read its database and files. They are not encrypted on the disk.
- What goes to an AI service, to Google or to a shop is in their hands from then on. [Which addresses it calls](docs/DEPLOY.md#which-addresses-it-calls) lists all of them, and [What AI adds](docs/GUIDE.md#what-ai-adds) says what is sent.
- Nobody outside the project has checked the code yet.

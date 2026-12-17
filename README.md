# Fixed Expenses

A personal finance web app to track recurring monthly costs, import bank statements, and manage your budget per salary period.

> **Language support:** The app interface is available in **English**, **Dutch (Nederlands)** and **German (Deutsch)**. Switch at any time in Settings → Language.

---

## Screenshot

![Fixed Expenses dashboard](docs/screenshot.png)

---

## Getting Started

New to Fixed Expenses? The getting started guides walk you through setting up your expenses, exporting a CSV from your bank, and importing transactions.

| Language | Guide |
|---|---|
| English | [docs/getting-started-en.md](docs/getting-started-en.md) |
| Nederlands | [docs/getting-started-nl.md](docs/getting-started-nl.md) |
| Deutsch | [docs/getting-started-de.md](docs/getting-started-de.md) |

---

## Features

- **One period at a glance** — A ring with one segment per fixed expense: debited, still to come, or asking for attention
- **Groups that say what to do** — Needs attention, waiting for a statement, still to come, debited, skipped, switched off
- **Gestures** — Swipe a row right to check it off, left for more; drag along the ring or the year strip; drop a CSV on the window
- **Undo** — Nearly every action can be taken back for a few seconds
- **Other** — Everything that went out besides the fixed expenses, per shop or payee, so a period shows all of your spending; money to your own savings can be left out
- **Search everything** — One box (`/` or `Ctrl+K`) for fixed expenses, periods, commands and statement lines
- **Bank import** — CSV import from ING, ABN AMRO, Rabobank and Sparkasse with automatic format detection; lines already read are skipped
- **Auto-matching** — Debits are matched on description pattern, counter account (IBAN), name, or amount around the expected day
- **Another amount** — Keep the new amount from this period on, or accept it only this time
- **Candidates** — A debit that came back from an earlier period is offered as a new fixed expense
- **Variable amounts** — Expenses that differ every month never ask for attention
- **Periods** — Budget periods based on your salary day; made on first start and per year
- **Year by year** — Each year keeps its own amounts; a new year starts from where the last one ended
- **Insight** — The year in bars, the split by category and the amounts that changed
- **On the home screen** — Add it to the home screen of a phone and it opens as an app of its own, with its own icon
- **Three languages** — English, Dutch and German; the choice is kept in the browser
- **Nothing from elsewhere** — Fonts, icons and scripts all come from the app itself; no trackers

---

## Try it with example data

```
npm install
npm run demo
```

Opens the app on **http://localhost:3210** with a fresh database full of made-up expenses and bank lines, and writes an
example statement to `.demo/voorbeeld-afschrift.csv` to drop on the window. The demo database lives in `.demo/`, is
rebuilt on every start and never touches your own data.

---

## Installation options

There are two ways to run this app:

| | Local | Cloudflare |
|---|---|---|
| **Setup** | Install Node.js and Git | Cloudflare account required |
| **Cost** | Free | Free (within Cloudflare's free tier) |
| **Access** | Your machine only | Accessible from anywhere |
| **Data** | Stored locally as a file | Stored in Cloudflare D1 |
| **Updates** | `git pull && npm start` | Automatic on push to `main` |

- **Local** — Runs on your own computer (Windows or Linux). No account needed. See [Running locally](#running-locally-without-cloudflare).
- **Cloudflare** — Hosted in the cloud, accessible from any device. See [Cloudflare hosting](#cloudflare-hosting).

---

## Running locally (without Cloudflare)

No Cloudflare account needed. The app runs entirely on your own machine with a local SQLite database. Choose your operating system below.

### Windows

#### Step 1 — Install Node.js

Go to [nodejs.org](https://nodejs.org/) and download the **LTS** version. Run the installer with the default settings.

Or via [winget](https://learn.microsoft.com/en-us/windows/package-manager/winget/):

```
winget install OpenJS.NodeJS.LTS
```

#### Step 2 — Install Git

Go to [git-scm.com/downloads](https://git-scm.com/downloads/win) and download Git for Windows. Run the installer with the default settings.

#### Step 3 — Verify the installation

Open **Command Prompt** or **PowerShell** and run:

```
node --version
git --version
```

Both commands should print a version number. If they do, continue.

#### Step 4 — Download the app

```
git clone https://github.com/jrhimself/fixed-expenses.git
cd fixed-expenses
npm install
```

#### Step 5 — Set a password (optional)

Create a file named `.env` in the project folder. Open Notepad, paste the lines below, and save as `.env` (make sure it is not saved as `.env.txt`):

```
AUTH_PASSWORD=choose-a-password
AUTH_SECRET=some-random-secret-string
```

> No password needed? Skip this step — the app will be accessible without login.

#### Step 6 — Start the app

```
npm start
```

Open your browser at **http://localhost:3000**.

---

### Linux (Ubuntu / Debian / Raspberry Pi)

#### Step 1 — Install Node.js

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
```

Or via [nvm](https://github.com/nvm-sh/nvm):

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
source ~/.bashrc
nvm install 22
```

#### Step 2 — Install Git

Git is pre-installed on most Linux systems. If not:

```bash
sudo apt-get install -y git
```

#### Step 3 — Verify the installation

```bash
node --version
git --version
```

#### Step 4 — Download the app

```bash
git clone https://github.com/jrhimself/fixed-expenses.git
cd fixed-expenses
npm install
```

#### Step 5 — Set a password (optional)

```bash
cp .env.example .env
nano .env
```

Edit the values, then save with `Ctrl+O`, `Enter`, and exit with `Ctrl+X`.

#### Step 6 — Start the app

```bash
npm start
```

Open your browser at **http://localhost:3000**.

On a headless server (e.g. Raspberry Pi): open the app on another device via `http://<ip-address>:3000`. Find the IP address with `hostname -I`.

---

### Updating to a new version

```bash
git pull
npm install
npm start
```

Your data is preserved.

---

### FAQ

**Different port?** Add `PORT=4000` to your `.env` file.

**Stop the app?** Press `Ctrl + C` in the terminal.

**App won't start?** Make sure `node --version` shows version 22 or higher and that you have run `npm install`.

---

## Cloudflare hosting

Host the app in the cloud so it's accessible from any device. Requires a free [Cloudflare account](https://dash.cloudflare.com/sign-up) and the [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/install-and-update/).

**1. Create a D1 database**

```bash
npx wrangler d1 create fixed-expenses-db
```

Copy the `database_id` from the output and update `wrangler.toml`.

**2. Apply the schema**

```bash
npx wrangler d1 execute fixed-expenses-db --remote --file=schema.sql
```

**3. Connect the repository to Cloudflare Pages**

Go to the Cloudflare dashboard → Pages → Create a project → Connect to Git. Select this repository and set the build output directory to `public`. The app will be deployed automatically on every push to `main`.

**4. Choose a sign-in**

On Cloudflare the app does not answer without a sign-in: until one of these two is set up, every API call gets a `503`.

- **A password of the app itself.** Set two secrets on the Pages project; the app then shows its own login screen.

  ```bash
  npx wrangler pages secret put AUTH_PASSWORD --project-name <your-project>
  npx wrangler pages secret put AUTH_SECRET --project-name <your-project>
  ```

- **Cloudflare Access.** Put a self-hosted Access application in front of the app's address (Zero Trust → Access → Applications) and tell the app which one it is. The app then checks the Access token on every API call and has no login screen of its own.

  ```bash
  npx wrangler pages secret put ACCESS_TEAM_DOMAIN --project-name <your-project>   # yourteam.cloudflareaccess.com
  npx wrangler pages secret put ACCESS_AUD --project-name <your-project>           # the application's Audience (AUD) tag
  ```

  Several applications in front of the same app (for example one per address): put their AUD tags in `ACCESS_AUD`, separated by commas. When Access is set up, the password is not used.

To try the Cloudflare runtime on your own machine (`npm run dev`), put `DEV_BYPASS_AUTH=true` in `.dev.vars`. That switch only works on `localhost`.

---

## License

MIT

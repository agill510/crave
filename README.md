# Crave

**Restaurant saver.** Crave remembers where you ate, what you ordered, and whether to order it again.

[Open the live app](https://crave.anmolgill.cv) · [Case study](https://anmolgill.cv/work/apps/crave)

![Screenshots](docs/screenshots.png)

## What it does

- Places you have been and places to try, with cuisine, area and price.
- Every dish you have had, with ratings and an "order again" list.
- Optional Google search that fills in the address, hours, photos and website.
- Stats per year: meals out, new spots, best dish, top cuisines, regulars.
- CSV import and export.
- Works without a connection. Signing in adds sync between devices.

**Look:** A bakery window: Google Sans on cream and butter, with food stickers.

## Run it

You need Node 22 or newer.

```bash
git clone https://github.com/agill510/crave.git
cd crave
npm install
npm run web        # in the browser, with sample data
npm start          # then scan the code with Expo Go
```

## Set it up for real

Copy `.env.example` to `.env`. Everything in it is optional.

### Accounts and sync

Accounts use [Supabase](https://supabase.com): a six-digit code by email, and one private row per person protected by row-level security.

1. Create a Supabase project and run `supabase/001_app_state.sql` in its SQL editor.
2. Put the project URL and publishable key in `.env`.
3. In Supabase, add `{{ .Token }}` to the Magic Link email template so the email contains the code.
4. For EAS builds, add the same variables to your EAS environment.

### Google restaurant search

Optional. `supabase/functions/places` calls Google Places with a key stored as the function secret `GOOGLE_PLACES_KEY`, and only answers signed-in users. Set quotas in Google Cloud before you share your build, and check Google's rules on storing Places content: the app saves a photo and the details of each place you pick.

### Build for the web

```bash
pip install pillow
npm run build:web  # writes an installable site to web-app/
```

The web build asks for an account, so set up Supabase first. If you publish your own version, change the bundle ids in `app.json` and the privacy, terms and support links in `src/ui/Legal.tsx`.

## Find your way around

Expo SDK 58, React Native and TypeScript. One codebase for iPhone, Android and web.

- `src/App.tsx`: app shell and tabs
- `src/screens/`: one file per screen
- `src/ui/`: theme, shared components and motion
- `src/lib/`: data, stats, storage and sync
- `supabase/functions/places`: Google Places search and details
- `src/lib/google.ts`: the app side of it

```bash
npm test
npm run typecheck
npm run lint
```

## License

The code is under the [MIT License](LICENSE). Data, fonts and services from other people keep their own terms: see [NOTICE.md](NOTICE.md).

The Crave name and logo identify the original app. Please use your own if you publish a version.

Made by [Anmol Gill](https://anmolgill.cv).

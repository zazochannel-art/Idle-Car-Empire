# Google Play: listing, forms and publication

Everything Play Console asks for, prepared from what the game actually does,
and the order to do it in. Items marked **(you)** depend on your accounts,
your choices or manual approval: they can't be done from the repository.

## Where things stand

### Ready in the repository

| | |
| --- | --- |
| App | Android 16 target (API 36), min Android 7.0; edge to edge; Back button (also with predictive back); large screens rotate; any native library checked for 16 KB memory pages in CI |
| Release bundle | `app-release.aab`, signed when the upload key is in the repository's secrets (CI on `main`), checked with bundletool and Google Play's own rules (target SDK, not debuggable, 16 KB pages) |
| Store listing | English, Romanian, Russian, Spanish, Brazilian Portuguese and German texts, release notes, icon, feature graphic, phone and tablet screenshots: `fastlane/metadata/android/` (below) |
| Legal pages | [privacy policy](https://zazochannel-art.github.io/Idle-Car-Empire/privacy/), [terms of use](https://zazochannel-art.github.io/Idle-Car-Empire/terms/), [account deletion](https://zazochannel-art.github.io/Idle-Car-Empire/delete-account/), each with a section in every game language (en/ro/ru/es/pt/de; the full text is the English one), also linked in the game (Settings, the account form), which opens them at the player's language |
| Players' content (Google Play's [UGC policy](https://support.google.com/googleplay/android-developer/answer/9876937)) | terms accepted when creating an account, a name filter in the game and on the server, in-app reports of players and alliances, hiding players; [moderation.md](../moderation.md) |
| Accounts | registration works for every address (no confirmation email needed); in-app account deletion; *Forgot password?* (by email once SMTP is set, else the contact address) |
| Ads | rewarded ads (always the player's choice), and after the first hour of play full-screen ads (interstitial at a break, App Open on coming back); Google AdMob with Google's consent form (UMP); *Publish to Google Play* stops without the account's own AdMob ids ([ads.md](ads.md)) |
| In-app purchases | a starter pack and ad-free rewards through Google Play Billing, **off** until you create the products and set their ids ([iap.md](iap.md)) |
| Ratings | the store's own rating card after collecting the offline earnings, for engaged players, at most every 45 days (`src/lib/review.ts`) |
| Updates | when Google Play has a newer version, the game offers it (Update opens Play's own update screen; Later is always there), once per new version and again every 3 days (`src/lib/play-update.ts`); nothing to set up, it works for any app installed from Play |
| Servers | Supabase migrations 0001–0010 applied; your dashboard (errors, new players, reports, live events) at `/admin/` on the site once you make yourself an admin ([admin.md](../admin.md)); `keep-alive.yml` calls the API every two days so the free project never pauses, and its run turns red (GitHub emails you) if the project is down |
| Publishing | `play-publish.yml` (Actions → *Publish to Google Play*) uploads a signed bundle, the release notes and, if asked, the listing (once you add a service account) |

### To do, in this order (you)

1. **Upload key** ([signing.md](signing.md)): create it, back it up, add the
   four `ANDROID_KEYSTORE_*` secrets. The next run of *Actions → Android* on
   `main` then builds a signed bundle (its log says `release bundle: SIGNED`).
2. **Google Play developer account**:
   [play.google.com/console/signup](https://play.google.com/console/signup).
   A one-time US$25 fee and identity verification; *personal* or
   *organization*. (Without it the alternatives are sharing the APK or other
   stores: free, but with "unknown app" warnings and no automatic updates.)
3. **Create the app** in Play Console: All apps → Create app → name
   *Idle Car Empire*, default language English (United States), **Game**,
   **Free**, accept the declarations.
4. **Store listing**: paste the texts and upload the graphics (below), for
   English, then *Manage translations* → add Romanian, Russian, Spanish
   (Spain), Portuguese (Brazil) and German.
5. **App content**: the forms below (privacy policy, ads, app access, content
   rating, target audience, data safety, the other declarations).
6. **A reviewer account** (*App access*, below): create one in the game and
   enter its email and password in Play Console. Not in this repository.
7. **AdMob** ([ads.md](ads.md)): create the account and the app (link it to
   the Play listing once it exists), set the `ADMOB_APP_ID`,
   `ADMOB_REWARDED_ID`, `ADMOB_INTERSTITIAL_ID` and `ADMOB_APP_OPEN_ID`
   repository variables. Without them a build shows test ads, which pay
   nothing: the Android build warns about it, and *Publish to Google Play*
   refuses to build.
8. **First upload by hand**: download `idle-car-empire-release-aab` from the
   latest *Actions → Android* run on `main` (signed), then Testing → Internal
   testing → Create release → upload `app-release.aab` → accept **Play App
   Signing** → release notes (from `fastlane/metadata/android/*/changelogs/1.txt`)
   → Save → Review → Roll out. Install it from the testers' link on your phone.
9. **Closed test, if your account needs it**: **personal accounts created
   after 13 November 2023** need a closed test with **at least 12 testers
   opted in for 14 days in a row** before they can apply for production
   ([Play Console Help](https://support.google.com/googleplay/android-developer/answer/14151465)).
   - Testing → Closed testing → create a track, upload the bundle (or promote
     the internal release), add testers' Google accounts (or a Google Group),
     send them the opt-in link; they install from Play and play during the
     14 days. Testers who leave early don't count; little activity can make
     Google ask for more testing.
   - Organization accounts don't have this requirement.
10. **Apply for production** (Dashboard → *Apply for production*), answering
    the questions about the test. Approval usually takes a few days.
11. **Production release**: Production → Create release → the same (or a
    newer) bundle, the countries, release notes → *Send for review*. The app
    is published only when Play Console shows it as *Available on Google Play*.

Optional, any time:
- **Password reset emails** ([cloud-save.md](../cloud-save.md), "Supabase
  dashboard", step 5): custom SMTP (the game's Gmail works), then the
  `PASSWORD_RESET` variable.
- **Uploads from GitHub** (below): a service account, then every release is
  *Actions → Publish to Google Play → Run workflow*.
- **Supabase plan**: the free plan pauses a project after a week without
  activity; `keep-alive.yml` keeps it active, and a red run means it needs
  restoring from the dashboard. Supabase Pro (paid) has no pause.
- **app-ads.txt** for AdMob ([ads.md](ads.md), step 7).

## Store listing

The texts, release notes and graphics live in `fastlane/metadata/android/`,
one folder per language (`en-US`, `ro`, `ru-RU`): paste them in Play Console,
or let `play-publish.yml` upload them (*listing* checked). `src/store-listing.test.ts`
keeps them within Google Play's limits, with release notes for the current
`versionCode`, and checks that the counts they promise (14 factory kinds,
10 car models) are still the game's.

| Play Console field | File |
| --- | --- |
| App name (30 max) | `<lang>/title.txt` |
| Short description (80 max) | `<lang>/short_description.txt` |
| Full description (4000 max) | `<lang>/full_description.txt` |
| Release notes (500 max) | `<lang>/changelogs/<versionCode>.txt` |
| App icon, 512×512 PNG | `en-US/images/icon.png` (drawn from the logo by `npm run app:assets`) |
| Feature graphic, 1024×500 | `en-US/images/featureGraphic.png` |
| Phone screenshots, 1080×1920 | `<lang>/images/phoneScreenshots/` (8 per language, the game in that language) |
| 7" tablet screenshots, 1920×1080 | `en-US/images/sevenInchScreenshots/` |
| 10" tablet screenshots, 2560×1440 | `en-US/images/tenInchScreenshots/` |

The screenshots are the real game (a late-game company, a June noon so no
season shows) rendered in a browser, with a headline over each; the
leaderboard's and the alliance's other players are made up for the picture.
`scripts/store-screens.mjs` makes the phone screenshots, the feature graphic
(`feature`) and a short vertical video (`video`); its first lines say how.
Play shows a language's own screenshots, and the English ones where a
language has none (tablets).

**Category**: Game → Simulation. **Tags** (up to 5), as set in the console:
Simulation, Clicker, the business simulation tag and the business strategy
tag.

**Contact details**: email `idlecarempire@gmail.com` (required, public), website
`https://zazochannel-art.github.io/Idle-Car-Empire/`.

**Privacy policy URL**: `https://zazochannel-art.github.io/Idle-Car-Empire/privacy/`.

## App content (Policy → App content)

**Privacy policy**: the URL above.

**Ads**: *Yes, my app contains ads* (rewarded, interstitial and App Open ads, Google AdMob). The store listing and the privacy policy describe both kinds: rewarded ads the player chooses, and occasional full-screen ads after the first hour of play.

**Advertising ID**: *Yes* (the Google Mobile Ads SDK adds the `AD_ID`
permission), for **Advertising or marketing**.

**App access**: *All functionality is available without special access*: "Play
now" starts a guest account with no form. (Before "Play now" existed the game
needed an account and this said *restricted*: change the declaration in Play
Console → App content → App access when this version is out.)
- No credentials are needed: the reviewers and the **pre-launch report**'s
  test robot tap *Play now* on the welcome page. (An account with an email and
  a password still works: *Sign in*, or *Create account*, which needs an
  email and a password, no name and no confirmation email to play.)

**Content rating** (IARC questionnaire), as the game is today:
- Category: Game.
- Violence, fear, sexuality, language, controlled substances, crude humour: **none**.
- Gambling or simulated gambling: **none** (no casino games, no paid random items: the shop's mystery box is opened for a rewarded ad, never bought).
- **Users can interact / share content: yes.** Other players see player names,
  company names and alliance names chosen by players (leaderboards, visits,
  alliances). No chat. Players can report and hide others; names are filtered.
- Shares the user's location: no.
- Digital purchases: no (yes once the in-app purchases are on: [iap.md](iap.md), step 7).

The likely outcome is *Everyone / PEGI 3* with a "Users Interact" notice. The
rating authority decides.

**Target audience (you)**: the game is not designed for children.
- Recommended: **13 and over** (the privacy policy and terms say so).
- Including under-13 age groups brings the
  [Families policy](https://support.google.com/googleplay/android-developer/answer/9893335)
  (stricter rules for accounts, data and ads).

**Data safety** form. Answers that match the code and the privacy policy:

- Does the app collect or share user data? **Yes, collects and shares.**
  Supabase processes the game's data on your behalf, which is not "sharing";
  the Google Mobile Ads SDK collects data and **shares** it with Google for
  advertising (rows marked *AdMob*). Check Google's current
  [data disclosure for the SDK](https://developers.google.com/admob/android/privacy/play-data-disclosure)
  before submitting.
- Is all data encrypted in transit? **Yes** (HTTPS).
- Can users request deletion? **Yes**: in the app (Profile → Delete account)
  and at `https://zazochannel-art.github.io/Idle-Car-Empire/delete-account/`.

| Data type | Collected | Optional? | Purpose |
| --- | --- | --- | --- |
| Personal info → **Email address** | yes | required (an account is needed to play) | Account management |
| Personal info → **Name** (player name) | yes | required (chosen when registering, can be changed) | App functionality |
| Personal info → **User IDs** (account id) | yes | required | App functionality, Account management |
| App activity → **Other actions** (game progress / save; weekly cup times; invite codes and which friend's code was used) | yes | required when online | App functionality |
| App activity → **Other user-generated content** (company and alliance names; reports sent about other players) | yes | optional | App functionality; Fraud prevention, security, and compliance |
| App activity → **App interactions** (the days played: the dates the cloud save was updated, with the account; and the anonymous beginner steps) | yes | required when online (the days played; the beginner steps are optional: Settings → Anonymous statistics) | Analytics |
| App info and performance → **Crash logs**, **Diagnostics** (the game's anonymous error reports: [errors.md](../errors.md)) | yes | optional (Settings → Anonymous statistics) | Analytics, App functionality |
| Financial info → **Purchase history** (the in-app purchases checked with Google Play: product, order id, state, dates, with the account; supabase/migrations/0022_purchases.sql) | yes | optional (only when the player buys something) | App functionality, Fraud prevention, security, and compliance |
| *AdMob:* Device or other IDs → **Device or other IDs** (advertising ID) | yes, **shared** | required (the SDK collects it when an ad is requested) | Advertising or marketing, Analytics, Fraud prevention, security, and compliance |
| *AdMob:* Location → **Approximate location** (from the IP address) | yes, **shared** | required | Advertising or marketing, Analytics, Fraud prevention, security, and compliance |
| *AdMob:* App activity → **App interactions** (with the ads) | yes, **shared** | required | Advertising or marketing, Analytics |
| *AdMob:* App info and performance → **Crash logs**, **Diagnostics** | yes, **shared** | required | Analytics, Fraud prevention, security, and compliance |

The form takes each data type once: **Crash logs** and **Diagnostics** come
from both the game (collected, not shared, optional) and AdMob (shared,
required), so answer them collected **and** shared, **required** (AdMob's
can't be switched off), with both rows' purposes. **App interactions** the
same way: the game's (the days played, required) and AdMob's (shared).

**Robot check** ([captcha.md](../captcha.md)), once a release has it: Cloudflare Turnstile reads
device and browser signals when an account is made or signs in. Declare what Cloudflare's
Turnstile privacy addendum lists, for Fraud prevention, security, and compliance, processed
ephemerally. Until then the app doesn't load it.

**Notifications from the server** ([push.md](../push.md)), once a release has them: add
**Device or other IDs** (the notification token from Firebase Cloud Messaging): collected, not
shared, optional (the player turns notifications on), App functionality. Until then the app
doesn't collect it.

Not collected: precise location, contacts, photos/files, messages, other financial
info (payment details stay with Google Play), health, web history, audio, calendar. The "Android" device label stored
with saves is a type, not an identifier.

**Other declarations.** Answer each one as below. Google Play publishes apps that
declare financial, health, government or VPN features only from an **organization**
account, and rejects them from a personal one (see *If Play rejects the app* below).
- **Financial features**: *My app doesn't provide any financial features.* In-app
  purchases, a payments profile and ads are not financial features: those are
  banking, loans, stock trading, investment, crypto wallets and exchanges.
- **Health apps**: *My app does not have any health features.*
- **Government apps**: *No.*
- **News app**: *No.* **COVID-19 contact tracing and status**: not one.
- **Data used for ads**: yes, by the Google Mobile Ads SDK only. The game's own
  data (saves, accounts, profiles, reports) is never used for ads.

## If Play rejects the app

Play Console → **Policy and programs → Policy status** lists each issue. *View
details* gives the policy and, for some, what was found. Google also emails it to
the account's address.

**"Play Console requirements: … only from an organization account"** (*Некоторые
типы приложений могут распространяться только организациями*). Google lets only
organization accounts publish four kinds of app ([Play Console
Requirements](https://support.google.com/googleplay/android-developer/answer/10788890)):
- financial products and services;
- health apps (medical, human subjects research);
- apps that use the `VpnService` class;
- government apps.

The game is none of these. Its manifest has no VPN service and no health
permissions, and no plugin adds one. So the rejection comes from an answer in
Play Console, not from the app:
1. Policy → **App content**: open *Financial features*, *Health apps* and
   *Government apps*, and set them as in *Other declarations* above. A financial
   feature ticked for the in-app purchases is the usual cause.
2. **Store settings → App category**: *Game*, category *Simulation* (not Finance,
   Medical or Health & Fitness).
3. **Publishing overview** → *Send changes for review*. Usually no new upload is needed:
   the same bundle is reviewed again with the corrected answers.
4. If Play still refuses with every answer as above, use **Appeal** on the Policy
   status issue. Say that it is a single-player idle game with ads and in-app
   purchases, with no financial, health, government or VPN features.

An organization account (it needs a D-U-N-S number) is not needed for this game.

**"Developer Program Policies"** with no detail on the Policy status page is the
heading over the issues listed under it. Fix those. If it stands alone, *View
details* or the email names the policy.

## Uploading from GitHub (optional)

`play-publish.yml` builds the signed bundle and uploads it, with the release
notes, to the track you choose (as a *draft* by default, to roll out from Play
Console). With *listing_only* it uploads just the store listing, no build and no
release. It needs the upload key secrets and one more secret, a Google Cloud
**service account** key that Play Console trusts:

1. Google Cloud Console → create a project (or pick one) → *APIs & Services*
   → enable **Google Play Android Developer API**.
2. *IAM & Admin → Service accounts* → Create → no roles needed → *Keys* → Add
   key → JSON. Keep the file private.
3. Play Console → *Users and permissions* → Invite new users → the service
   account's email → app permissions for *Idle Car Empire*: **Release apps to
   testing tracks** (and **Release to production** if you want that too),
   **Manage store presence** (for the listing).
4. GitHub → the repository → Settings → Secrets and variables → Actions → New
   secret `PLAY_SERVICE_ACCOUNT_JSON`, the JSON file's whole content.
5. Actions → *Publish to Google Play* → Run workflow → track, status, listing.

Google's API only adds to an app that already has a bundle: the first upload
(step 8 above) is by hand. Every upload needs a higher `versionCode`.

## Releasing an update

1. Raise `versionCode` (by 1) and `versionName` in `android/version.properties`.
2. Write the release notes: `fastlane/metadata/android/<lang>/changelogs/<versionCode>.txt`
   for every listing language (the tests ask for them).
3. Merge to `main`; then either run *Publish to Google Play*, or download the
   signed `app-release.aab` from the Android run and upload it in Play Console.
4. Roll it out (internal testing first is quickest to try).

Google Play requires each new upload to target the API level current at the
time: Android 16 (API 36) for new apps and updates since 31 August 2026, rising
about every August. Capacitor's next major versions bring the next target.

## After the launch

- **Reports** about players and alliances: [moderation.md](../moderation.md).
- **Android vitals** (Play Console → Quality): crashes and ANRs; the pre-launch
  report of every release.
- **Players' error reports** (the errors inside the game, which Android vitals
  doesn't see): [errors.md](../errors.md).
- **Ratings and reviews** (Play Console → Ratings and reviews): you can answer
  them; the rating card in the game asks engaged players.
- **The keep-alive run**: if *Supabase keep-alive* turns red, restore the
  project in the Supabase dashboard.

## A required update (retiring an old build)

A build that older ones must not outlive (a save format they would break, a purchase bug) can be made
**required**: run *Publish to Google Play* with `update_priority` 4 or 5. Google Play records that
priority with the release, and the game (`PlayUpdate`, `lib/play-update.ts`) shows a dialog without
*Later* that cannot be closed, on every older build that has the Play update API, as soon as it looks
(25 s after the start and whenever the app comes back). Priority 0 (the default) changes nothing, and
the usual optional offer (once, then every 3 days) stays. It works only for players who installed from
Google Play and whose Play app knows the new release (a few hours after it is rolled out).

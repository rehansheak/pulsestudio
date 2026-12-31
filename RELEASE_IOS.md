# Putting Doremigos on the App Store

You don't need to own a Mac. GitHub builds the app on one of its own and sends it to Apple.
Apple does need an adult: you have to be the legal age of majority to join its developer program.

| Part | Who | Time |
|---|---|---|
| 1. Join Apple's developer program | Parent | 15 minutes, then a wait |
| 2. Support email | You | 5 minutes |
| 3. Create the app and connect GitHub | Parent, with you beside them | 25 minutes |
| 4. Send the build | You | 1 click, about 15 minutes |
| 5. Try it on a real phone | You | 20 minutes |
| 6. Fill in the page and submit | Parent | 30 minutes |

## 1. Join (parent)

Go to [developer.apple.com/programs/enroll](https://developer.apple.com/programs/enroll) and join as an individual.
It costs $99 a year.

- The Apple Account needs two-factor authentication turned on.
- Use their exact legal name and their own credit card. Anything else slows it down.
- Their legal name shows on the App Store as the seller.

Apple says to contact it if there's no confirmation within 24 hours. Some people wait days, so start here.

## 2. Support email

Apple requires a contact that works. Put an address you're happy to make public in `SUPPORT_EMAIL` in `lib/brand.ts`.

## 3. Create the app and connect GitHub (parent)

At [appstoreconnect.apple.com](https://appstoreconnect.apple.com), once the membership is active:

1. **Business:** accept any agreement that's waiting.
2. At [developer.apple.com/account](https://developer.apple.com/account) open **Identifiers**, press **+**, choose
   App IDs, then App. Bundle ID (explicit): `com.rehansheak.pulsestudio`. No capabilities needed.
   (The app was called PulseStudio first. Nobody sees this ID, so it kept the old name.)
3. **Apps**, **+**, **New App.** iOS, name **Doremigos**, English (U.S.), the bundle ID above, SKU `doremigos`.
   If the name is taken, use "Doremigos: Learn Music".
4. **Users and Access**, **Integrations**, **App Store Connect API**, **Team Keys**, **+**. Access: **Admin**, because
   signing the app needs it. Download the key. Apple lets you download it once.

Then in the GitHub repo: **Settings**, **Secrets and variables**, **Actions**, **New repository secret**, four times.
The parent should paste these in. Never put the key in a file in the repo or in a chat, because the repo is public.

| Secret | Where it is |
|---|---|
| `ASC_KEY_ID` | Next to the key in App Store Connect |
| `ASC_ISSUER_ID` | Above the list of keys |
| `ASC_PRIVATE_KEY` | Everything in the downloaded `.p8` file, including the BEGIN and END lines |
| `APPLE_TEAM_ID` | developer.apple.com/account, under Membership details |

## 4. Send the build

On GitHub: **Actions**, **iPhone**, **Run workflow**. Each run gets a higher build number by itself.
Apple then takes a few minutes to process it.

With a Mac instead: install Xcode 26 or later, run `npm install`, `npm run build:ios` and `npm run ios`, pick the
parent's team under Signing and Capabilities, then Product, Archive, Distribute App.

## 5. Try it on a real phone

In App Store Connect open **TestFlight**, make an internal group, and add yourself. Then check the things a computer can't:

- [ ] Sound plays with the ring switch on silent.
- [ ] Poking the notes feels instant, sliding along them works, and the phone ticks on each one.
- [ ] In "When the drums stop," steady tapping is marked right and sloppy tapping isn't.
- [ ] Share the sound opens the share sheet and the file plays.
- [ ] Finish a lesson, add a bar, and play the song.
- [ ] Solve Today's five and share the result to Messages.
- [ ] Turn on the daily reminder for two minutes from now and see it arrive.
- [ ] Finish a lesson and draw a tune, close the app completely, open it again. Both are there.
- [ ] It all works in airplane mode.

## 6. Submit (parent)

Copy the text from [APP_STORE_LISTING.md](./APP_STORE_LISTING.md), add the pictures (`large` for the 6.9-inch slot, `medium` for 6.3-inch), pick the build, press
**Add for Review**, then **Submit**.

Then put the app's number (App Store Connect, App Information, Apple ID) in `APP_STORE_ID` in `lib/brand.ts`. That adds
the "Rate it" link in the app and a download banner on the website.

To sell in the European Union, Apple also asks whether you're a trader. That's a legal question about the
parent's own situation, so they should read Apple's explanation on that form before answering.

## If Apple says no

The likeliest reason is Guideline 4.2, for apps that are "a repackaged website". Reply in App Store Connect that
the app works with no connection, uses haptics while you draw and tap, saves to the phone, schedules a local
reminder, and exports sound through the share sheet. Say the website is a demo.

# ShopNip iOS submission

Publisher: Suman Bros (Wholesale) Limited  
Bundle ID: `uk.co.shopnip.app`  
Live site loaded by the app: https://www.shopnip.co.uk

The website and Google Play app stay as they are. This folder adds a Capacitor iOS wrapper, Codemagic CI, and in-app account deletion.

## One-time Supabase step

In-app **Delete account** needs the new database function and Edge Function. Until these are deployed, the button will show an error.

1. In the Supabase SQL editor, run `supabase/migrations/20261228120000_delete_account.sql`.
2. Deploy the function:

```bash
supabase functions deploy delete-account --project-ref nvkfatgnlydgznzczehj
```

`verify_jwt` is already set in `supabase/config.toml`.

## Apple Developer and App Store Connect

1. Sign in to [Apple Developer](https://developer.apple.com/account) as Suman Bros (Wholesale) Limited.
2. Register App ID `uk.co.shopnip.app` if it is not already there. Enable no extra capabilities unless you add push later.
3. In [App Store Connect](https://appstoreconnect.apple.com), create the iOS app:
   - Name: ShopNip
   - Bundle ID: `uk.co.shopnip.app`
   - SKU: `shopnip-ios`
   - User access: Full Access
4. Create an App Store Connect API key: Users and Access → Integrations → App Store Connect API. Role: **App Manager**. Download the `.p8` once and note Issuer ID and Key ID.
5. Fill the App Store listing:
   - Privacy Policy URL: https://www.shopnip.co.uk/privacy
   - Support URL: https://www.shopnip.co.uk/contact
   - Category: Shopping
   - Age rating: 18+ if alcohol or age-restricted goods can be ordered; otherwise follow Apple’s questionnaire honestly.
   - Copyright: `2026 Suman Bros (Wholesale) Limited`

### Privacy nutrition labels

Declare data linked to the user, used for App Functionality:

- Contact info: name, email, phone, delivery address
- Location: coarse/precise location, only when the user asks to find nearby shops
- Microphone / speech: used only when the shopper taps the mic to shop by voice. The native speech plugin works after a new iOS build is submitted.
- User content: photos the shop or customer uploads, support messages
- Identifiers: user ID
- Purchases: order history
- Diagnostics: none collected by the iOS wrapper itself

Tracking: No. The website uses Google Analytics on the live site; answer the ATT / tracking questions to match what the site actually does.

### App Review notes

Paste something like:

> ShopNip is a local marketplace for independent UK shops. The iOS app loads https://www.shopnip.co.uk and adds native share, haptics, splash, status bar, safe-area handling, and speech recognition for shop-by-voice.  
> Demo account: [add a shopper email and password].  
> Account deletion: sign in → Account → Delete account → type DELETE → confirm.  
> Location is requested only after the user taps to use their location. Camera is used for barcode scanning and photos.  
> Payments are card payments to the shop through Stripe, or pay at the shop. No digital goods.

## Codemagic

1. Add the GitHub repo `vishnuvardhan1999/nearbuy` in Codemagic.
2. Team settings → Integrations → Developer Portal: add the App Store Connect API key and name it exactly **ShopNip** (this matches `codemagic.yaml`).
3. Scan `codemagic.yaml` on `main` (or this branch) and start **ShopNip iOS App Store**.
4. The workflow fetches signing files, runs `npm ci`, `npx cap sync ios`, CocoaPods, `xcode-project use-profiles`, builds the IPA, and uploads it to TestFlight.

If the integration name is different, change `integrations.app_store_connect` in `codemagic.yaml`.

## After TestFlight

1. Install the TestFlight build on an iPhone.
2. Check: launch splash, nearby shops, sign in, basket, Stripe card form, camera barcode scan on the seller site, Share, and Account → Delete account on a throwaway account.
3. When the build looks right, submit it for App Review from App Store Connect.

## Local notes

- Capacitor config loads the live site, with in-app navigation allowed for `shopnip.co.uk`, `*.shopnip.co.uk`, `*.stripe.com` and `*.supabase.co`. Other links open in Safari.
- Capacitor lives in `mobile/`, so the website root stays a static Vercel deploy.
- Shop by voice on iOS needs `@capacitor-community/speech-recognition` in the native build. The live website can ship first; the mic in the iOS app starts working only after a new iOS build is submitted. Until then the app falls back to typing.
- iOS assets are generated from `icon-512.png` with splash background `#0b5f58`:

```bash
python3 mobile/generate-ios-assets.py
```

- Vercel ignores `ios/`, `mobile/`, `node_modules/`, `codemagic.yaml` and this guide, so the website deploy stays static.

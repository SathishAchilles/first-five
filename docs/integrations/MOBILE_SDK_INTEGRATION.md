# First Five mobile SDKs ⇄ Render API — Integration Guide (contract v1.1)

> **Audience:** developers of the First Five iOS, Android, React Native and Flutter SDKs.
> **Scope:** what an app SDK needs from the Render backend, and the rules it must follow. The SDKs live in their own repositories; this repository holds only the contract, the server, the web app and these docs.
> **Read first:** [`SDK_INTEGRATION.md`](SDK_INTEGRATION.md). Everything there applies to apps unless this guide says otherwise. Contract v1.1 is summarised in its §13.
> **Source of truth in code:** [`packages/sdk-contract/src/index.ts`](../../packages/sdk-contract/src/index.ts).
> **Conformance check:** [`scripts/sdk-conformance.ts`](../../scripts/sdk-conformance.ts) plays a recorded event stream against a local First Five.

---

## 1. Roles: SDK vs Render

| SDK (separate repositories) | Render backend (this repo) |
|---|---|
| `firstfive-ios` (Swift) and `firstfive-android` (Kotlin) cores own the queue, credential store, overlay and app-link handling | Creates app projects, issues tickets and pairing codes, checks the app identity |
| `@firstfive/react-native` and `firstfive_flutter` bridge to the cores and forward only `screen()`, element identification, custom events and deep-link URLs | Validates, de-duplicates and stores the same `ff_*` events as for websites |
| Reports screens as normalized routes and taps on tagged elements | Verifies goals, applies deadlines and the grace window, flags late delivery |
| Shows the task overlay and opens `feedback_url` in an in-app browser | Owns the session state machine and the post-task interview |

The client is never the source of truth for an outcome. Apps send the same events as websites (`SDK_INTEGRATION.md` §6); there are no mobile-only event names.

## 2. App identity header

A native app sends no `Origin`. Every SDK request from an app MUST carry:

```
x-firstfive-app: <ios|android>:<bundle ID or application ID>
```

For example `x-firstfive-app: android:com.acme.shop`. The ID must match `^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$`.

- The server turns the header into the identity `app:<platform>:<id>` and checks it against the project's allowlist, exactly as it checks a browser `Origin`. An unregistered identity gets `403 origin_not_allowed`, and the builder sees a connection issue naming the identity.
- A browser `Origin` always wins over the header, so a web page can't pose as an app.
- The header is a consistency check and a diagnostic. **Tickets and credentials remain the only authorization.** The header is spoofable, like `Origin` from a non-browser client.
- Every batch from an app MUST also set `"platform": "ios"` or `"android"` and SHOULD set `"app_version"` (≤ 40 characters, e.g. `"2.3.1 (41)"`). A batch whose platform doesn't match the project is rejected event by event with `wrong_platform`.

## 3. Launch and setup links

App projects store a **launch link base** (a universal link or App Link, e.g. `https://acme.example/ff`) or, when there is none, a **custom scheme** (e.g. `acmeshop`).

| Link | Format |
|---|---|
| Setup | `${launchLinkBase}#ff_setup=<ticket>`, or `${customScheme}://ff#ff_setup=<ticket>` |
| Live attempt | `${launchLinkBase}${startPath}#ff_launch=<ticket>`, or `${customScheme}://ff${startPath}#ff_launch=<ticket>` |

- The custom-scheme form is used only when no launch link base is set.
- Universal links and App Links pass the fragment to the app (`NSUserActivity.webpageURL` on iOS, `Intent.data` on Android). If the link falls back to a browser, the fragment never reaches the customer's server logs.
- The SDK MUST read `ff_setup` / `ff_launch` from the incoming URL, remove it before the app's own navigation handles the URL, and exchange it with `POST /api/sdk/exchange` (same body and responses as `SDK_INTEGRATION.md` §5.2).
- The builder starts setup by scanning a QR code of the setup link from the First Five web app; participants tap **Open the app** on the First Five page.

## 4. Pairing codes

When the link can't open the app (not installed yet, link misconfigured, opened on another device), the participant types an 8-character code into the SDK's overlay.

```
POST /api/sdk/pair
x-firstfive-app: android:com.acme.shop

{ "project_id": "ffp_…", "code": "7KQ2M9XA", "sdk_version": "android-1.0.0" }
```

- Codes are Crockford base32: `[0-9A-HJKMNP-TV-Z]{8}` (no I, L, O or U). The schema is case-sensitive, so the overlay should upper-case input before sending.
- A code belongs to one ticket (setup or live). Success returns the same `ExchangeResponse` as `exchange`, and consumes the ticket: the link and the code are then both used up.
- Errors: `400 invalid_request` (malformed), `403 origin_not_allowed`, `404 not_found` (wrong code), `410 ticket_consumed | ticket_expired | session_expired`, `429 rate_limited`.
- Limits: 5 requests per minute per IP. Each wrong code also counts against the project's newest open code; after 5 misses that code is invalidated (`410 ticket_expired`). The participant can reload the First Five page for a fresh link and code.
- A code lives as long as its ticket: 10 minutes for setup, and min(10 minutes, task deadline) for a live attempt.

## 5. Screens (normalized routes)

A screen view is sent as `ff_page_viewed` with the screen's route in `page_path`, e.g. `/checkout/payment`. Routes work everywhere website paths do: start screen, `page_reached` goals, milestones, the timeline and UX Director evidence.

**Normalization** (in the SDK; the server re-checks with `sanitizePath`):
- lower-case;
- segments of `[a-z0-9_-]` only;
- identifiers dropped: a segment that is all digits, a UUID, or longer than 32 characters is removed (`/orders/4821/detail` → `/orders/detail`);
- no query string.

**Where the route comes from, in order of precedence:**
1. An explicit `FirstFive.screen("/checkout/payment")` call. Recommended; always wins.
2. Automatic, from the navigation library's route template with arguments stripped: the Jetpack Navigation route pattern, React Navigation route names joined by `/`, or the go_router `path` template.
3. On iOS there is no reliable automatic source: view-controller class names leak implementation details and change on refactor. Automatic screen tracking is off by default, and setup shows "no screens yet, call `FirstFive.screen`".

Never use class or activity names. Release builds minified with R8 or ProGuard obfuscate them anyway.

## 6. Element identifiers

| Platform | Primary key source |
|---|---|
| iOS (UIKit, SwiftUI) | `accessibilityIdentifier` |
| Android Views | `android:tag` starting with `ff:`, then the resource entry name (`R.id` name) |
| Jetpack Compose | `Modifier.testTag` |
| React Native | `testID` |
| Flutter | `ValueKey<String>` or `Semantics(identifier:)` |

- **Fallback:** an element without one gets `auto:` followed by 12 hex characters of a SHA-256 over the screen route, element type, safe accessibility label (≤ 80 characters) and sibling index. The server stores it as is; the web app marks it unstable, and choosing it as an `element_clicked` goal needs the builder to confirm a warning.
- **Discovery (setup only):** on each screen view and after each tap, scan the visible accessibility tree of the current screen and send `ff_element_discovered` for tappables only: buttons, links, switches and cells with tap handlers. Text inputs are never reported.
- `element_type` uses the existing values (`button`, `link`, `custom`, …); `element_label` is the safe accessibility label.

## 7. Queue and flush rules

**Queue.** An on-disk FIFO (SQLite on Android; a file-backed queue on iOS), capped at 2,000 events. On overflow, drop `ff_activity` first, then the oldest non-goal events, and report a `queue_overflow` count in the next `ff_client_error`.

**Sending.**
- Batches of at most 50 events or 64 KB.
- Flush when 20 events are queued, after 10 s, when the app goes to the background (`beginBackgroundTask` on iOS, an expedited WorkManager job on Android), on a goal candidate, and on `end`. A goal candidate is an `ff_goal_reached` hint, or a screen or element that matches the session's goal (the SDK learns the goal type from `ExchangeResponse.study`).
- Backoff starts at 1 s and doubles to 60 s, with full jitter.
- Retry only on network errors, `429` and `5xx`, keeping each event's `event_id`.
- Drop an event listed in `rejected`. Treat `duplicates` as delivered.

**Ordering.** `client_sequence` is monotonic per session and persisted with the queue. `end` sends `last_client_sequence`, and the server waits briefly for missing events (C3).

**Late delivery.** Goal verification, deadlines and the 15 s grace window apply exactly as for websites. An event that happened before the deadline but reaches the server after deadline + 15 s is stored but can't verify the goal. The server then adds the `late_delivery` data-quality flag to the attempt and, if the late event matches the goal, records a `late_goal` receipt with `verified: false`. The builder's session view explains the flag, and the UX Director treats it as a connectivity issue.

## 8. Credential storage and resume

| Platform | Storage |
|---|---|
| iOS | Keychain, `kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly` |
| Android | DataStore encrypted with an Android Keystore AES-GCM key |

- Delete the credential on `end`, on any `410` response, on expiry and on consent withdrawal.
- On launch, call `GET /api/sdk/session` to resume. This differs deliberately from the web SDK's `sessionStorage`: mobile operating systems kill backgrounded apps routinely, and a relaunch before the deadline must continue the same live session without a new ticket.

## 9. Overlay and feedback

- During a live session, show a small draggable pill with the task text, **I'm stuck** and **Finish**, and a menu item to withdraw consent.
- iOS: a separate `UIWindow` at `.alert - 1`. Android: an overlay `View` attached to each resumed activity's decor view, with no `SYSTEM_ALERT_WINDOW` permission. React Native and Flutter inherit it from the cores. System permission dialogs are drawn above it by the operating system.
- **Finish / I'm stuck:** flush pending events, call `end` with `finished` / `gave_up`, then open `feedback_url` in `SFSafariViewController` (iOS) or Custom Tabs (Android). The interview, including Q2, runs on First Five unchanged.
- **Withdraw consent:** stop recording immediately, call `end` with `consent_withdrawn`, delete the queue and the credential, and send nothing further.

## 10. Privacy rules

Every rule in `SDK_INTEGRATION.md` §10 applies. In addition:

- **No content, ever.** No screen recording, screenshots, replay or heatmaps.
- **iOS:** never observe `UITextField`, `UITextView`, `SecureField` or `isSecureTextEntry` content.
- **Android:** never observe `EditText` content or password `inputType` fields. Never read `ANDROID_ID`, IDFA or GAID. Never use `MediaProjection` or `PixelCopy`.
- **No credential, no capture.** Nothing is observed or sent without a setup or live credential.
- **Ignore markers.** `FirstFive.ignore(view)` on the native cores, `.firstFiveIgnore()` in SwiftUI and Compose, `ffIgnore` in React Native, `FirstFiveIgnore` in Flutter. An ignored element's whole subtree is skipped by discovery and live capture.

### iOS privacy manifest (`PrivacyInfo.xcprivacy`)

The iOS SDK ships this manifest. Include `NSPrivacyAccessedAPITypes` only if the queue reads file timestamps.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>NSPrivacyTracking</key>
  <false/>
  <key>NSPrivacyTrackingDomains</key>
  <array/>
  <key>NSPrivacyCollectedDataTypes</key>
  <array>
    <dict>
      <key>NSPrivacyCollectedDataType</key>
      <string>NSPrivacyCollectedDataTypeProductInteraction</string>
      <key>NSPrivacyCollectedDataTypeLinked</key>
      <false/>
      <key>NSPrivacyCollectedDataTypeTracking</key>
      <false/>
      <key>NSPrivacyCollectedDataTypePurposes</key>
      <array>
        <string>NSPrivacyCollectedDataTypePurposeAnalytics</string>
      </array>
    </dict>
  </array>
  <key>NSPrivacyAccessedAPITypes</key>
  <array>
    <dict>
      <key>NSPrivacyAccessedAPIType</key>
      <string>NSPrivacyAccessedAPICategoryFileTimestamp</string>
      <key>NSPrivacyAccessedAPITypeReasons</key>
      <array>
        <string>C617.1</string>
      </array>
    </dict>
  </array>
</dict>
</plist>
```

### Google Play Data safety answers

| Question | Answer |
|---|---|
| Data collected | App activity → **App interactions** |
| Shared with third parties | No |
| Encrypted in transit | Yes |
| Can users request deletion | Yes: withdrawing consent deletes the attempt's events and answers |
| Processing is ephemeral | Yes. Events are kept for `EVENT_RETENTION_DAYS`, then purged |
| Required or optional | Optional: collected only after the participant consents to a study |
| Purpose | Analytics |

No location, personal info, device IDs, files, photos or messages are collected by the SDK.

## 11. Universal link and App Link setup checklist

1. Choose a launch link base on a domain you control, e.g. `https://acme.example/ff`, and enter it when creating the project in First Five.
2. **iOS:** add the Associated Domains entitlement `applinks:acme.example`, and serve this file at `https://acme.example/.well-known/apple-app-site-association` (no redirect, `application/json`):

   ```json
   {
     "applinks": {
       "details": [
         {
           "appIDs": ["ABCDE12345.com.acme.shop"],
           "components": [
             { "/": "/ff", "comment": "First Five setup links (no path after the base)" },
             { "/": "/ff/*", "comment": "First Five study links (base + start screen)" }
           ]
         }
       ]
     }
   }
   ```

3. **Android:** add an intent filter with `android:autoVerify="true"`, `android:scheme="https"`, `android:host="acme.example"` and `android:pathPrefix="/ff"` (this matches both the setup link `/ff` and study links `/ff/<screen>`), and serve this file at `https://acme.example/.well-known/assetlinks.json`:

   ```json
   [
     {
       "relation": ["delegate_permission/common.handle_all_urls"],
       "target": {
         "namespace": "android_app",
         "package_name": "com.acme.shop",
         "sha256_cert_fingerprints": ["AA:BB:…:FF"]
       }
     }
   ]
   ```

   Use the fingerprint of the key that signs the build participants install (for Play internal testing, the Play app signing key).
4. Serve a static fallback page at `https://acme.example/ff` and `https://acme.example/ff/*` saying "Open this link on the phone with the app installed, or enter the pairing code in the app". When a link opens in a browser, this page is what the participant sees.
5. **No launch link?** Register a custom scheme (e.g. `acmeshop`) and enter it instead. Custom-scheme links can't fall back to a page, so the pairing code is the fallback.
6. Verify: create the project, choose **Journey → Start setup**, scan the QR code with a phone that has the app installed, and check that the app opens in setup mode. Then check that the pairing code works with the link disabled.
7. Distribute the build to participants (TestFlight, Play internal testing or an APK) and put the install link and instructions on the project; participants see them on the First Five page.

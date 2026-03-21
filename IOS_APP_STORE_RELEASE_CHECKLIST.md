# iOS App Store Release Checklist

## 1) Required account and device
- Apple Developer Program account
- macOS with a stable Xcode version
- App Store Connect access

## 2) Values already set in this repo
- Bundle ID: `com.daeshinmanapp`
- Version (`MARKETING_VERSION`): `1.0.1`
- Build (`CURRENT_PROJECT_VERSION`): `2`
- `NSUserNotificationsUsageDescription` added
- `UIBackgroundModes` includes `remote-notification`

## 3) File you must add manually
- `ios/DaeshinmanApp/GoogleService-Info.plist`
  - Register iOS app (`com.daeshinmanapp`) in Firebase
  - Download the plist and add it to the `DaeshinmanApp` target in Xcode

## 4) Xcode Signing and Capabilities
- Target `DaeshinmanApp` > Signing
  - Select your Team
  - Enable Automatically manage signing
  - Confirm Bundle Identifier is `com.daeshinmanapp`
- Add Capabilities
  - `Push Notifications`
  - `Background Modes` > `Remote notifications`

## 5) Firebase and APNs connection
- Create an APNs Auth Key (`.p8`) in Apple Developer > Keys
- Upload APNs key in Firebase Console > Project Settings > Cloud Messaging
- Confirm iOS app uses the latest `GoogleService-Info.plist`

## 6) App Store Connect metadata
- Create new app with bundle ID `com.daeshinmanapp`
- Fill app name, description, keywords, category
- Upload required iPhone screenshots
- Add privacy policy URL
- Complete age rating and content rights questionnaire

## 7) Build and upload
1. On macOS, move to project root
2. Run `npm install`
3. Run `cd ios && pod install && cd ..`
4. Open `ios/DaeshinmanApp.xcworkspace`
5. In Xcode, choose Generic iOS Device and run Product > Archive
6. In Organizer, run Distribute App > App Store Connect > Upload

## 8) Final checks before review
- Verify push notifications on a real iPhone
- Verify deep link `daeshinman://auth`
- Verify login and critical user flows
- Verify privacy policy and account deletion policy (if applicable)

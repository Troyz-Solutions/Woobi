# Woobi - Google Play Console Upload & Release Guide

This folder contains all required production-ready binaries, keys, and metadata needed to publish or update the app on the **Google Play Developer Console**.

---

## 1. Release Files in this Folder

| File | Purpose | Size | Destination in Play Console |
| :--- | :--- | :--- | :--- |
| **`woobi.aab`** | **Signed Android App Bundle** (Official release format) | ~39.6 MB | **Upload directly here!** (Production / Testing track -> Create new release) |
| **`woobi-release.aab`** | Identical backup copy of the release App Bundle | ~39.6 MB | Backup / Alternate |
| **`woobi-release.apk`** | Signed Standalone APK | ~40.1 MB | Sideload testing / Internal testers / Direct Android installation |
| **`upload-keystore.jks`** | Play Store Upload Keystore certificate | ~2.8 KB | Secure storage (Required if setting up Google Play App Signing key or signing future updates) |

---

## 2. App & Package Metadata

- **Application ID / Package Name:** `com.woobi.fashion`
- **App Name:** Woobi (Fashion Studio & 3D Fitting Room)
- **Version Code:** `3`
- **Version Name:** `1.0.2`
- **Minimum Android SDK:** API 24 (Android 7.0 Nougat)
- **Target Android SDK:** API 36 (Android 16 / Android 15+ compatible)
- **Build Timestamp:** November 4, 2026
- **Architecture / Framework:** Native Android Jetpack Compose + Offline WebGL Three.js 3D Engine

---

## 3. Upload Keystore & Signing Credentials

- **Keystore File:** `android-app/upload-keystore.jks` (gitignored, never commit)
- **Keystore Type:** PKCS12
- **Passwords and alias:** in `android-app/key.properties` (gitignored, never commit). `build.gradle.kts` reads `storeFile`, `storePassword`, `keyAlias` and `keyPassword` from it; without the file, release builds are unsigned.
- **Key Alias:** `upload`
- **Validity:** 10,000 days (until April 24, 2054)
- **Upload certificate:** export with `keytool -exportcert -rfc -alias upload -keystore upload-keystore.jks -file upload_certificate.pem`
- **SHA-1 Fingerprint:**
  ```
  FB:D7:85:42:A7:6E:CC:0A:D8:1E:35:8D:2A:8B:15:08:47:64:27:56
  ```
- **SHA-256 Fingerprint:**
  ```
  F4:39:9E:2E:F2:C0:47:43:C9:F5:F8:7E:8E:E3:06:20:63:D0:A9:94:07:05:23:99:5E:11:AB:2C:77:03:2D:06
  ```
- **Key rotated on 2026-12-07** (replaced again the same day because its password was shown in a chat; this key's password has never been displayed). The previous upload key (alias `woobi-upload`, SHA-1 `A1:8B:96:BE:…:AD:2B`) had its password committed to git and its keystore file is lost. If Play Console still expects that key, request an upload-key reset there with the new `upload_certificate.pem`.
- **SHA-256 Fingerprint:**
  ```
  A7:A3:FA:D1:D2:01:D3:A3:0C:C9:AB:D1:91:91:E1:66:E7:E7:08:14:70:32:3E:28:10:21:51:E6:AA:A8:9F:9C
  ```

---

## 4. How to Upload to Google Play Developer Console

1. **Log in to Google Play Console:**
   - Go to [https://play.google.com/console](https://play.google.com/console).
2. **Select or Create App:**
   - Open your existing Woobi app (Package Name: `com.woobi.fashion`).
3. **Choose Release Track:**
   - On the left sidebar, navigate to:
     - **Testing** > **Closed testing** (or Internal testing).
4. **Create New Release:**
   - Click **"Create new release"** in the top-right corner.
5. **Upload the Bundle:**
   - Under **"App bundles"**, drag and drop:
     `S:\Fashion_App\woobi.aab` (or `S:\Fashion_App\play-store-release\woobi.aab`)
6. **Enter Release Notes:**
   - In **"Release name"**, enter `1.0.1` (Version code 2).
   - Under **"Release notes"**, paste:
     ```
     Initial release of Woobi 3D Fashion Studio:
     - Interactive 3D mannequin with calibrated anatomical sizing (Bust, Glutes, Thighs, Waist, Stomach).
     - Full wardrobe catalog with real-time fabric physics, draping, and garment fitting.
     - 360° Studio rotation, lighting presets, and vanity mirror visualization.
     - Offline-first performance and responsive design.
     ```
7. **Review and Rollout:**
   - Click **"Next"** / **"Save and review release"**.
   - Review any warnings, then click **"Start rollout to Production"** (or **"Save"** for Internal Testing).


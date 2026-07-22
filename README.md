# Episense

> A cross-platform health alert companion for monitoring status changes, sharing EEG data, and keeping trusted guardians informed.

Episense is an Expo and React Native application built around real-time safety monitoring. It combines Firebase authentication and live status data with emergency alerts, location-aware EEG document uploads, health analytics, and guardian management.

## Highlights

- Real-time status monitoring through Firebase Realtime Database
- Audible, visual, and vibration-based alert feedback
- Emergency alert workflow with device location support
- `.npy` EEG document selection and upload
- Alert-history analytics for the last 24 hours, week, or month
- Firebase-backed sign-in and account creation
- Primary and additional guardian management
- User-controlled EEG data-sharing consent
- Responsive interface for Android, iOS, and web

## Tech Stack

- React Native and Expo 52
- TypeScript
- React Navigation
- Firebase Authentication, Firestore, and Realtime Database
- Expo Location, Notifications, File System, Document Picker, and Audio
- React Native Chart Kit
- EAS Build and Expo Updates

## App Structure

```text
App.tsx
src/
├── config/       # Firebase configuration
├── context/      # Authentication state
├── navigation/   # Bottom-tab navigation
├── screens/      # Dashboard, documents, analytics, profile, and auth
└── theme/        # Shared visual design tokens
```

Authenticated users move between four main areas:

1. **Dashboard** — live monitoring and alert controls
2. **Documents** — location-aware EEG `.npy` uploads
3. **Analytics** — alert activity charts and time filters
4. **Profile** — personal details, guardians, and privacy settings

## Getting Started

### Prerequisites

- Node.js 18 or newer
- npm
- Expo Go, an Android emulator, or an iOS simulator
- A Firebase project configured for Authentication, Firestore, and Realtime Database

### Installation

```bash
git clone https://github.com/fawaznasser/oramala.git
cd oramala
npm install
npm start
```

Use the Expo terminal menu to open the app, or run a platform directly:

```bash
npm run android
npm run ios
npm run web
```

## Firebase Setup

Configure the Firebase project used by `src/config/firebase`. The app expects:

- Firebase Authentication for user sessions
- Firestore collections such as `users` and `status_logs`
- Realtime Database status entries under `status/{userId}`

Keep production credentials and environment-specific configuration outside committed source files.

## Device Permissions

Some workflows require foreground location, notifications, audio, vibration, and local-file access. Availability and behavior can differ between Expo Go, development builds, and production builds.

## Builds

The included `eas.json` provides development, preview, and production profiles:

```bash
npx eas build --profile development
npx eas build --profile preview
npx eas build --profile production
```

## Project Status

Episense is a prototype health-monitoring application. It should not be treated as a certified medical device or relied upon as the sole mechanism for emergency response.


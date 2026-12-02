# QueueMic — Mobile

Cross-platform React Native client for the QueueMic karaoke platform, built with Expo and TypeScript.

## Technical highlights
- React Navigation and themed application shell
- TanStack Query, Zustand and Axios for application data and state
- Real-time integration dependencies: Laravel Echo and Pusher
- QR scanning/generation and YouTube playback libraries
- Application version update modal and global error boundary

## Stack
React Native, Expo, React, TypeScript, React Navigation, Shopify Restyle and TanStack Query.

## Local development
Start the QueueMic backend first. Use a Node.js version compatible with the project's Expo SDK.

```bash
npm install
cp .env.example .env
npx expo start -c
```

The default API port is 8001. Set EXPO_PUBLIC_API_URL when the device cannot reach the backend automatically. Use a reachable development server address; never place secrets in EXPO_PUBLIC variables. Realtime configuration is obtained from the backend.

## Commands
- npm run android / npm run ios — native development builds (platform tooling required)
- npm run web — browser development
- npm run typecheck / npm run lint — static checks

Setup and native builds have not been independently tested for this README.

## Related repositories

- [Backend](https://github.com/ZentreLinkCore/queuemic-backend)
- [Web](https://github.com/ZentreLinkCore/queuemic-web)
- [Mobile](https://github.com/ZentreLinkCore/queuemic-mobapp)

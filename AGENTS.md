Create AGENTS.md at the repo root with these rules. Follow them on every task.

PROJECT: VEXO, a style-first fashion discovery mobile app for Indian Gen Z.
STRUCTURE: apps/api (Next.js 14, API routes only, TypeScript strict, MongoDB Atlas
+ Mongoose, zod, JWT via jose, bcrypt) and apps/mobile (Expo, React Native,
expo-router, TypeScript strict, expo-image, expo-secure-store, reanimated).

HARD RULES:
1. No hardcoded user data. Username, avatar, cluster, saved state, and match
   score come from the API and database. Never Math.random() for a displayed value.
2. Every button does something real. If a feature isn't built, don't render the control.
3. Every API route: JWT auth check, zod validation, try/catch,
   { success, data | error } responses.
4. Every screen has loading, empty, and error states.
5. Design for 390px phones. Touch targets 44px minimum. Respect safe areas.
6. Theme tokens in apps/mobile/src/theme.ts: bg #0A0A0A, surface #141414,
   elevated #1E1E1E, accent #CAFF00 (CTAs and active states only),
   purple #7F77DD (match), teal #1D9E75 (CPW/verified). Flat, no shadows.
7. API base URL comes from EXPO_PUBLIC_API_URL. Never hardcode localhost in code.
8. Seed data lives only in apps/api/scripts/seed.ts as labelled dev fixtures.
9. After each task: build or typecheck both apps, then list which user flows
   were verified on a device.
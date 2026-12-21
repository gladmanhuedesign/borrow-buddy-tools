# Phone app notes

- Motion timings come from `lib/motion-timings.ts` (its test caps every one-off at 1.2s) and the moving pieces live in `components/motion` (`CalmIn`, `ScanOverlay`, `CheckDraw`, `BubbleFlight`, `ApprovedMoment`), built on Reanimated only. Why: same numbers as the website, and one place keeps every moment inside the limit.
- Anything drawn over a screen sets `pointerEvents="none"`, and with Reduce Motion a moment is a 0.2s fade passed `reduceMotion: ReduceMotion.Never`. Why: no animation may block a tap, and Reanimated would otherwise skip the fade as well.
- Native packages added after the first build (`expo-camera`, `expo-image-picker`, `expo-image-manipulator`, `expo-sharing`) are loaded behind `requireOptionalNativeModule`. Why: an installed older build must not crash at launch.

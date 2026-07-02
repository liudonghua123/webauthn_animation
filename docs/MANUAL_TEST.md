# Manual Test Checklist

## Build
- [ ] `npm run typecheck` clean
- [ ] `npm run build` clean

## Demo — Registration
- [ ] All 9 steps play forward and backward
- [ ] Auto-play advances and stops at end
- [ ] Authenticator modal appears at step 4 and advances on Confirm
- [ ] Code panel updates per step
- [ ] Payload panel shows input/output and decoded sub-trees
- [ ] Decoded toggle hides/shows decoded blocks

## Demo — Authentication
- [ ] All 9 steps play
- [ ] Authenticator modal appears at step 4
- [ ] Code + payloads correct (assertion, not attestation)

## Theme
- [ ] Light → dark toggle works
- [ ] Theme persists across reload
- [ ] First-visit theme matches prefers-color-scheme

## Locale
- [ ] zh-CN ↔ en-US toggle works
- [ ] All UI text translates (nav, steps, knowledge, about)
- [ ] Locale persists across reload

## Responsive
- [ ] 375px: single column, no overflow, nav fits
- [ ] 768px: two-column demo layout
- [ ] 1280px: comfortable spacing

## Knowledge + About
- [ ] Knowledge: 6 sections render in both locales
- [ ] About: renders in both locales, spec link opens

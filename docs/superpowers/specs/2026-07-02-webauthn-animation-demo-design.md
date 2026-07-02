# WebAuthn Animation — Design Spec

**Date:** 2026-07-02
**Status:** Approved (brainstormed)

## Goal

A pure-frontend web app that visually demonstrates the WebAuthn registration and authentication ceremonies end-to-end, with realistic JS frontend/backend code and JSON payloads shown per step, plus knowledge content explaining the underlying concepts. Supports dark/light theme and zh-CN / en-US locales, fully responsive.

## Stack

- **Build:** Vite
- **Framework:** Vue 3, Composition API, `<script setup>`, TypeScript
- **State:** Pinia
- **i18n:** vue-i18n (zh-CN, en-US)
- **Styling:** Tailwind CSS (`dark:` class strategy)
- **Animation:** GSAP (timelines, packet transitions) + SVG path animation for data-flow arrows
- **No backend.** The "server" is simulated in a Pinia store; all payloads are generated client-side.

## Top-Level Structure

Single-page app, no router. Three views switchable via top nav:

1. **Demo** — interactive WebAuthn flow (registration + authentication), animation + code/payload panels
2. **Knowledge** — explainer articles (markdown-style rendered content with diagrams)
3. **About** — short page about the demo + links to W3C WebAuthn Level 3 spec

## State (Pinia Stores)

- **`settingsStore`** — `theme: 'light' | 'dark'`, `locale: 'zh-CN' | 'en-US'`. Persisted to localStorage. First-visit theme follows `prefers-color-scheme`; locale follows `navigator.language`.
- **`flowStore`** — `ceremony: 'registration' | 'authentication'`, `currentStep: number`, `isPlaying: boolean`, per-step payload snapshots.
- **`credentialStore`** — mock RP info (id, name, origin), user info, generated credential id, public key (mocked JWK), counter. Persisted so a credential registered in one session could be "used" later (purely cosmetic continuity).

## Demo View Layout

```
┌─────────────────────────────────────────────────────┐
│  [Registration] [Authentication]   Step 3/9  ◀ ▶ ▶▶ │
├──────────────────────────────────┬──────────────────┤
│                                  │  📋 Code          │
│   ANIMATION STAGE                │  ┌──────────────┐ │
│                                  │  │ // browser   │ │
│  [Browser]  ⇄  [Server]          │  │ navigator... │ │
│      ↕                           │  └──────────────┘ │
│  [Authenticator]                 │  📦 Input         │
│                                  │  { challenge... } │
│  (actors light up + arrows       │  📤 Output        │
│   animate per step)              │  { credential... }│
└──────────────────────────────────┴──────────────────┘
```

- Three "actor" cards: **Browser**, **Server**, **Authenticator**, connected by SVG lanes.
- Each step: highlight source actor → animate packet along the lane → highlight destination actor → reveal input/output payloads.
- A simulated **authenticator modal** appears at the signing step (registration step 4, authentication step 4) showing a "Touch your security key" / biometric prompt UI; user clicks to confirm, advancing the flow.
- **Responsive:** single column on `< md` width — animation stage on top, code/payload panel below. Actor cards stack horizontally and shrink; on very small screens they reflow to a vertical lane.

## Flow Steps

### Registration (9 steps)

1. User triggers register → browser calls `POST /register/begin`.
2. Server generates challenge + RP/user info, returns `PublicKeyCredentialCreationOptions`.
3. Browser calls `navigator.credentials.create(options)`.
4. Authenticator prompt modal — user confirms (touch / biometric).
5. Authenticator generates keypair, signs attestation → returns `PublicKeyCredential` (with `attestationObject`, `clientDataJSON`, `rawId`).
6. Browser sends credential to `POST /register/finish`.
7. Server verifies attestation signature, stores public key + counter.
8. Server returns success.
9. Credential registered — appears in credential store.

### Authentication (9 steps)

1. User triggers login → browser calls `POST /login/begin`.
2. Server generates challenge, returns `PublicKeyCredentialRequestOptions` (including allowed credential ids).
3. Browser calls `navigator.credentials.get(options)`.
4. Authenticator prompt modal — user confirms.
5. Authenticator signs assertion over `clientDataJSON` + `authenticatorData` → returns `PublicKeyCredential` (with `assertionResponse`).
6. Browser sends assertion to `POST /login/finish`.
7. Server verifies signature against stored public key, checks origin, challenge, counter.
8. Server returns success (logged in).
9. Done — user authenticated.

### Per-step data model

Each step has:
- `title` — short label (i18n key)
- `description` — 1–2 sentence explanation (i18n key)
- `actor` — which actor is acting (`browser` | `server` | `authenticator`)
- `direction` — packet direction for animation (`browser→server` | `server→browser` | `browser→authenticator` | `authenticator→browser`)
- `code` — code snippet (front- or back-end, language-neutral)
- `input` — JSON object the actor received (or `null`)
- `output` — JSON object the actor produces (or `null`)
- `decodedView` — optional: for binary fields (clientDataJSON, attestationObject, authData), a decoded tree structure shown via a "decoded" toggle

## Code & Payload Content

- **Browser code:** idiomatic, uses real WebAuthn API — `navigator.credentials.create({...})` / `navigator.credentials.get({...})`, proper `challenge` / `user.id` as `BufferSource` via `Uint8Array`, base64url helpers.
- **Server code:** Express + `@simplewebauthn/server`. Shows `generateRegistrationOptions`, `verifyRegistrationResponse`, `generateAuthenticationOptions`, `verifyAuthenticationResponse`. Realistic handler signatures.
- **JSON payloads:** realistic field names from spec — `challenge`, `rp`, `user`, `pubKeyCredParams`, `clientDataJSON` (decoded), `attestationObject` (CBOR-decoded tree showing `fmt`, `attStmt`, `authData` broken down into `rpIdHash`, `flags`, `signCount`, `credentialIdLength`, `credentialPublicKey`), `authenticatorData`, `signature`, `userHandle`.
- **Decoded view toggle:** for each binary field, toggle between raw base64url string and decoded object tree.

Code is static display (syntax-highlighted, read-only) — looks editable but isn't.

## Knowledge View

Markdown-style rendered content (Vue components, not a full markdown engine — keeps bundle small). Sections:

1. **What is WebAuthn** — replaces passwords, public-key cryptography, FIDO2/WebAuthn relationship
2. **The Four Actors** — Client (browser), Relying Party (server), Authenticator (platform/roaming), Authenticator Attestation CA
3. **Why phishing-resistant** — origin-bound, origin embedded in `clientDataJSON`, signed by authenticator, server verifies
4. **Attestation vs Assertion** — one-time registration vs every login
5. **Passkeys** — syncable credentials via cloud, multi-device
6. **Glossary** — Relying Party, Authenticator, Credential ID, Public Key, Challenge, Origin, RP ID, Counter, Attestation, Assertion, User Verification, User Presence

Each section has zh-CN + en-US versions. Anchored headings for deep-linking. Inline diagrams (SVG) where helpful — e.g. the attestation flow, the assertion flow.

## Theming

- Tailwind `darkMode: 'class'`. Toggle button in nav (sun/moon icon).
- Persisted to localStorage; first visit follows `prefers-color-scheme`.
- All animation colors (packet trails, actor highlights) have light/dark variants.

## i18n

- vue-i18n with two locales: `zh-CN`, `en-US`.
- Locale files: `src/locales/zh-CN.ts`, `src/locales/en-US.ts`.
- Covers: nav, view titles, step titles + descriptions, knowledge content, settings labels.
- Code snippets and JSON payloads stay locale-neutral.
- Toggle button in nav (globe icon + current locale code), persisted.

## Responsiveness

- **≥ md (768px):** two-column layout (animation left, code/payload right).
- **< md:** single column, animation on top.
- Actor cards: shrink with viewport; below `sm` (640px) they reflow to a vertical lane (Browser → Server on top row, Authenticator below Browser).
- Nav collapses to a hamburger or compact icon row on small screens.

## Project Structure

```
src/
  components/
    nav/AppNav.vue
    demo/
      DemoView.vue
      FlowControls.vue
      AnimationStage.vue
      ActorCard.vue
      PacketLane.vue
      AuthenticatorModal.vue
      CodePanel.vue
      PayloadPanel.vue
      DecodedToggle.vue
    knowledge/
      KnowledgeView.vue
      KnowledgeSection.vue
    about/
      AboutView.vue
  composables/
    useFlowSteps.ts       // defines registration/auth step arrays
    useMockPayloads.ts    // generates challenge, keys, signatures (fake)
    useBase64Url.ts
  stores/
    settings.ts
    flow.ts
    credential.ts
  locales/
    zh-CN.ts
    en-US.ts
  types/
    flow.ts
  App.vue
  main.ts
```

## Testing / Verification

- `npm run build` succeeds with no errors
- `tsc --noEmit` clean
- Manual checks (documented in README):
  - Every step plays in both ceremonies
  - Both themes render correctly at each step
  - Both locales render all text without missing keys
  - Layout works at mobile (375px), tablet (768px), desktop (1280px)
  - Decoded toggle works on all binary fields
  - Auth modal appears and advances flow on click

## Out of Scope (YAGNI)

- No real WebAuthn API calls (no actual `navigator.credentials.create` invocation) — this is a *demonstration*, not a working login system. (Could be a future enhancement.)
- No real backend / database.
- No user accounts or persistence beyond localStorage cosmetics.
- No multi-user / multi-credential management UI.
- No unit tests — small enough that manual verification suffices; would add Playwright e2e if scope grew.
- No router — three views switch via state, not URL. (Could add later if deep-linking to specific steps becomes valuable.)

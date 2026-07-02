# WebAuthn Animation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a pure-frontend Vue 3 + Vite app that animates the WebAuthn registration and authentication ceremonies step-by-step with realistic JS code and JSON payloads, plus knowledge content, dark/light theme, and zh-CN/en-US locales.

**Architecture:** Single-page app with three views (Demo / Knowledge / About) switched via Pinia state — no router. Demo view shows an animation stage (three actor cards: Browser, Server, Authenticator) with GSAP-animated packet flow, beside a code+payload panel that updates per step. All WebAuthn data is mocked client-side; no real `navigator.credentials` calls, no backend.

**Tech Stack:** Vite, Vue 3 (`<script setup>` + Composition API), TypeScript, Pinia, vue-i18n, Tailwind CSS, GSAP. No test framework (spec §Out of Scope) — verification via `tsc --noEmit` + `npm run build` + manual checks.

**Reference spec:** `docs/superpowers/specs/2026-07-02-webauthn-animation-demo-design.md`

---

## File Structure

```
webauthn_animation/
├── index.html
├── package.json
├── tsconfig.json
├── tsconfig.node.json
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
├── .gitignore
├── src/
│   ├── main.ts
│   ├── App.vue
│   ├── style.css                          # tailwind directives + base styles
│   ├── types/
│   │   └── flow.ts                        # FlowStep, Ceremony, Actor, etc.
│   ├── stores/
│   │   ├── settings.ts                    # theme + locale, persisted
│   │   ├── flow.ts                        # ceremony, currentStep, isPlaying
│   │   └── credential.ts                  # mock RP/user/credential, persisted
│   ├── composables/
│   │   ├── useBase64Url.ts                # base64url encode/decode helpers
│   │   ├── useMockPayloads.ts             # generates challenge, ids, fake sig
│   │   └── useFlowSteps.ts                # returns registration/auth step arrays
│   ├── locales/
│   │   ├── zh-CN.ts
│   │   └── en-US.ts
│   ├── components/
│   │   ├── nav/
│   │   │   └── AppNav.vue
│   │   ├── demo/
│   │   │   ├── DemoView.vue
│   │   │   ├── FlowControls.vue
│   │   │   ├── AnimationStage.vue
│   │   │   ├── ActorCard.vue
│   │   │   ├── PacketLane.vue
│   │   │   ├── AuthenticatorModal.vue
│   │   │   ├── CodePanel.vue
│   │   │   └── PayloadPanel.vue
│   │   ├── knowledge/
│   │   │   ├── KnowledgeView.vue
│   │   │   └── KnowledgeSection.vue
│   │   └── about/
│   │       └── AboutView.vue
│   └── views/                             # thin wrappers, optional — see Task 4
└── docs/
    └── MANUAL_TEST.md                     # manual test checklist
```

---

## Task 1: Scaffold project and install dependencies

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.node.json`, `index.html`, `src/main.ts`, `src/App.vue`, `src/style.css`, `.gitignore`
- Create: `tailwind.config.js`, `postcss.config.js`

- [ ] **Step 1: Scaffold Vite + Vue + TS**

From the project root:
```bash
npm create vite@latest . -- --template vue-ts
```
If prompted about non-empty directory, confirm overwrite. This is an empty dir except for `docs/` and `.git/`.

- [ ] **Step 2: Install runtime deps**

```bash
npm install pinia vue-i18n@9 gsap
npm install -D tailwindcss@3 postcss autoprefixer @types/node
```

- [ ] **Step 3: Initialize Tailwind**

```bash
npx tailwindcss init -p
```

- [ ] **Step 4: Configure Tailwind**

Overwrite `tailwind.config.js`:
```js
/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{vue,ts,js}'],
  theme: {
    extend: {
      colors: {
        actor: {
          browser: '#3b82f6',
          server: '#10b981',
          auth: '#f59e0b',
        },
      },
    },
  },
  plugins: [],
}
```

- [ ] **Step 5: Write base CSS**

Overwrite `src/style.css`:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

html, body, #app { height: 100%; }
body { @apply bg-white text-gray-900 dark:bg-gray-950 dark:text-gray-100 transition-colors; }
```

- [ ] **Step 6: Update `.gitignore`**

Overwrite `.gitignore`:
```
node_modules
dist
*.local
.vite
.DS_Store
```

- [ ] **Step 7: Replace `src/App.vue` with minimal stub**

```vue
<script setup lang="ts">
</script>

<template>
  <div class="min-h-screen p-8">
    <h1 class="text-2xl font-bold">WebAuthn Animation</h1>
    <p class="mt-2 text-gray-600 dark:text-gray-400">Scaffold working.</p>
  </div>
</template>
```

- [ ] **Step 8: Replace `src/main.ts`**

```ts
import { createApp } from 'vue'
import './style.css'
import App from './App.vue'

createApp(App).mount('#app')
```

- [ ] **Step 9: Verify dev server runs**

```bash
npm run dev
```
Expected: dev server starts, `http://localhost:5173` shows "WebAuthn Animation". Stop with Ctrl+C.

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "chore: scaffold Vite + Vue 3 + TS + Tailwind"
```

---

## Task 2: Set up Pinia, vue-i18n, typecheck gate

**Files:**
- Modify: `src/main.ts`
- Create: `src/stores/settings.ts`, `src/locales/zh-CN.ts`, `src/locales/en-US.ts`

- [ ] **Step 1: Create settings store**

`src/stores/settings.ts`:
```ts
import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

type Theme = 'light' | 'dark'
type Locale = 'zh-CN' | 'en-US'

const THEME_KEY = 'wa_theme'
const LOCALE_KEY = 'wa_locale'

function initialTheme(): Theme {
  const saved = localStorage.getItem(THEME_KEY) as Theme | null
  if (saved) return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function initialLocale(): Locale {
  const saved = localStorage.getItem(LOCALE_KEY) as Locale | null
  if (saved) return saved
  return navigator.language.startsWith('zh') ? 'zh-CN' : 'en-US'
}

export const useSettingsStore = defineStore('settings', () => {
  const theme = ref<Theme>(initialTheme())
  const locale = ref<Locale>(initialLocale())

  function applyTheme() {
    document.documentElement.classList.toggle('dark', theme.value === 'dark')
  }
  applyTheme()

  watch(theme, (v) => {
    localStorage.setItem(THEME_KEY, v)
    applyTheme()
  })
  watch(locale, (v) => localStorage.setItem(LOCALE_KEY, v))

  function toggleTheme() {
    theme.value = theme.value === 'light' ? 'dark' : 'light'
  }
  function toggleLocale() {
    locale.value = locale.value === 'zh-CN' ? 'en-US' : 'zh-CN'
  }

  return { theme, locale, toggleTheme, toggleLocale }
})
```

- [ ] **Step 2: Create locale files**

`src/locales/en-US.ts`:
```ts
export default {
  nav: {
    demo: 'Demo',
    knowledge: 'Knowledge',
    about: 'About',
  },
  app: {
    title: 'WebAuthn Animation',
    scaffold_ok: 'Scaffold working.',
  },
}
```

`src/locales/zh-CN.ts`:
```ts
export default {
  nav: {
    demo: '演示',
    knowledge: '科普',
    about: '关于',
  },
  app: {
    title: 'WebAuthn 动画演示',
    scaffold_ok: '脚手架就绪。',
  },
}
```

- [ ] **Step 3: Wire i18n + Pinia in main.ts**

`src/main.ts`:
```ts
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import './style.css'
import App from './App.vue'
import enUS from './locales/en-US'
import zhCN from './locales/zh-CN'

const i18n = createI18n({
  legacy: false,
  locale: 'en-US',
  fallbackLocale: 'en-US',
  messages: { 'en-US': enUS, 'zh-CN': zhCN },
})

const app = createApp(App)
app.use(createPinia())
app.use(i18n)
app.mount('#app')
```

- [ ] **Step 4: Add typecheck script**

In `package.json`, ensure `scripts` includes:
```json
"typecheck": "vue-tsc --noEmit"
```
(If `vue-tsc` not present, run `npm install -D vue-tsc`.)

- [ ] **Step 5: Typecheck**

```bash
npm run typecheck
```
Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add Pinia + vue-i18n, settings store with theme/locale persistence"
```

---

## Task 3: Navigation with view switching, theme toggle, locale toggle

**Files:**
- Create: `src/components/nav/AppNav.vue`
- Modify: `src/App.vue`
- Modify: `src/stores/settings.ts` (add activeView)
- Modify: `src/locales/en-US.ts`, `src/locales/zh-CN.ts`

- [ ] **Step 1: Extend settings store with activeView**

Add to `src/stores/settings.ts` inside the setup function, before the `return`:
```ts
type View = 'demo' | 'knowledge' | 'about'
const activeView = ref<View>('demo')
```
Add `activeView` to the returned object. (Keep `View` type local to the store; components use string literals.)

- [ ] **Step 2: Add nav strings to locales**

In `src/locales/en-US.ts` under `nav`, add:
```ts
theme_light: 'Light',
theme_dark: 'Dark',
locale_switch: 'Switch language',
```
Mirror in `src/locales/zh-CN.ts`:
```ts
theme_light: '浅色',
theme_dark: '深色',
locale_switch: '切换语言',
```

- [ ] **Step 3: Create AppNav.vue**

`src/components/nav/AppNav.vue`:
```vue
<script setup lang="ts">
import { useSettingsStore } from '@/stores/settings'
import { useI18n } from 'vue-i18n'

const settings = useSettingsStore()
const { t } = useI18n()

const views = ['demo', 'knowledge', 'about'] as const
</script>

<template>
  <nav class="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-800">
    <div class="flex items-center gap-4">
      <span class="font-semibold">{{ t('app.title') }}</span>
      <div class="flex gap-1">
        <button
          v-for="v in views"
          :key="v"
          @click="settings.activeView = v"
          :class="[
            'px-3 py-1 rounded text-sm',
            settings.activeView === v
              ? 'bg-blue-600 text-white'
              : 'hover:bg-gray-100 dark:hover:bg-gray-800'
          ]"
        >{{ t('nav.' + v) }}</button>
      </div>
    </div>
    <div class="flex items-center gap-2">
      <button
        @click="settings.toggleLocale"
        class="px-2 py-1 text-sm rounded border border-gray-300 dark:border-gray-700"
        :title="t('nav.locale_switch')"
      >{{ settings.locale === 'zh-CN' ? '中' : 'EN' }}</button>
      <button
        @click="settings.toggleTheme"
        class="px-2 py-1 text-sm rounded border border-gray-300 dark:border-gray-700"
        :title="settings.theme === 'light' ? t('nav.theme_dark') : t('nav.theme_light')"
      >{{ settings.theme === 'light' ? '🌙' : '☀️' }}</button>
    </div>
  </nav>
</template>
```

- [ ] **Step 4: Add `@` path alias**

In `vite.config.ts`:
```ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
})
```

In `tsconfig.json`, add to `compilerOptions`:
```json
"baseUrl": ".",
"paths": { "@/*": ["src/*"] }
```

- [ ] **Step 5: Update App.vue to render nav + view placeholder**

`src/App.vue`:
```vue
<script setup lang="ts">
import { useSettingsStore } from '@/stores/settings'
import AppNav from '@/components/nav/AppNav.vue'
import { useI18n } from 'vue-i18n'

const settings = useSettingsStore()
const { t, locale } = useI18n()
import { watch } from 'vue'
watch(() => settings.locale, (l) => { locale.value = l })
</script>

<template>
  <div class="min-h-screen">
    <AppNav />
    <main class="p-4">
      <p v-if="settings.activeView === 'demo'">Demo view placeholder</p>
      <p v-else-if="settings.activeView === 'knowledge'">Knowledge view placeholder</p>
      <p v-else>About view placeholder</p>
    </main>
  </div>
</template>
```

- [ ] **Step 6: Verify**

```bash
npm run dev
```
Expected: nav bar with three buttons + theme/locale toggles. Clicking toggles updates the UI (theme changes background; locale changes nav labels). View buttons swap the placeholder text.

- [ ] **Step 7: Typecheck**

```bash
npm run typecheck
```
Expected: no errors.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: add AppNav with view switching, theme and locale toggles"
```

---

## Task 4: Types and mock payload helpers

**Files:**
- Create: `src/types/flow.ts`
- Create: `src/composables/useBase64Url.ts`
- Create: `src/composables/useMockPayloads.ts`

- [ ] **Step 1: Define types**

`src/types/flow.ts`:
```ts
export type Ceremony = 'registration' | 'authentication'
export type Actor = 'browser' | 'server' | 'authenticator'
export type Direction =
  | 'browser->server'
  | 'server->browser'
  | 'browser->authenticator'
  | 'authenticator->browser'

export interface FlowStep {
  key: string               // i18n key, e.g. 'reg.step1'
  actor: Actor
  direction: Direction | null  // null = internal action, no packet
  code: { lang: 'ts' | 'js' | 'json'; label: string; body: string }
  input: unknown | null
  output: unknown | null
  // For fields that are binary/base64, a decoded version is provided
  decoded?: Record<string, unknown>
  // Whether the authenticator modal should appear when this step is active
  showAuthenticatorModal?: boolean
}
```

- [ ] **Step 2: Base64url helpers**

`src/composables/useBase64Url.ts`:
```ts
export function useBase64Url() {
  function encode(buf: ArrayBuffer | Uint8Array): string {
    const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf)
    let s = ''
    for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i])
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  }
  function decode(s: string): Uint8Array {
    s = s.replace(/-/g, '+').replace(/_/g, '/')
    while (s.length % 4) s += '='
    const bin = atob(s)
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    return bytes
  }
  function randomBytes(n: number): Uint8Array {
    const b = new Uint8Array(n)
    crypto.getRandomValues(b)
    return b
  }
  function randomId(n = 16): string {
    return encode(randomBytes(n))
  }
  return { encode, decode, randomBytes, randomId }
}
```

- [ ] **Step 3: Mock payload generator**

`src/composables/useMockPayloads.ts`:
```ts
import { useBase64Url } from './useBase64Url'

export function useMockPayloads() {
  const { randomId, encode } = useBase64Url()

  // Deterministic-ish per session: regen each load is fine for a demo
  const rp = {
    id: 'webauthn-demo.example',
    name: 'WebAuthn Demo',
    origin: 'https://webauthn-demo.example',
  }
  const user = {
    id: randomId(8),
    name: 'demo-user',
    displayName: 'Demo User',
  }

  function newChallenge() {
    return randomId(32)
  }

  function newCredentialId() {
    return randomId(32)
  }

  // A fake but plausibly-shaped JWK public key (EC P-256)
  const mockPublicKeyJwk = {
    kty: 'EC',
    crv: 'P-256',
    x: 'Sx1K5QR1V3c0...truncated_for_display',
    y: 'k2Y9b...truncated_for_display',
    ext: true,
  }

  // Fake signature — base64url string of 64 random bytes
  function fakeSignature() {
    return randomId(64)
  }

  // clientDataJSON decoded object
  function clientData(origin: string, challenge: string, type: 'webauthn.create' | 'webauthn.get') {
    return { type, challenge, origin, crossOrigin: false }
  }

  // attestationObject decoded (CBOR tree, simplified)
  function attestationObjectDecoded(rpIdHash: string, credentialId: string, pubKey: unknown) {
    return {
      fmt: 'none',
      attStmt: {},
      authData: {
        rpIdHash,
        flags: { UP: true, UV: true, AT: true, ED: false },
        signCount: 0,
        attestedCredentialData: {
          aaguid: '00000000-0000-0000-0000-000000000000',
          credentialIdLength: 32,
          credentialId,
          credentialPublicKey: pubKey,
        },
      },
    }
  }

  // authenticatorData decoded
  function authenticatorDataDecoded(rpIdHash: string, signCount: number) {
    return {
      rpIdHash,
      flags: { UP: true, UV: true, AT: false, ED: false },
      signCount,
    }
  }

  return {
    rp, user,
    newChallenge, newCredentialId,
    mockPublicKeyJwk, fakeSignature,
    clientData, attestationObjectDecoded, authenticatorDataDecoded,
  }
}
```

- [ ] **Step 4: Typecheck**

```bash
npm run typecheck
```
Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add flow types, base64url helpers, mock WebAuthn payloads"
```

---

## Task 5: Flow store + step definitions

**Files:**
- Create: `src/stores/flow.ts`
- Create: `src/stores/credential.ts`
- Create: `src/composables/useFlowSteps.ts`

- [ ] **Step 1: Credential store**

`src/stores/credential.ts`:
```ts
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useMockPayloads } from '@/composables/useMockPayloads'

export const useCredentialStore = defineStore('credential', () => {
  const mock = useMockPayloads()
  const rp = ref(mock.rp)
  const user = ref(mock.user)
  const credentialId = ref<string | null>(null)
  const publicKey = ref<unknown | null>(null)
  const signCount = ref(0)

  function register(credId: string, pubKey: unknown) {
    credentialId.value = credId
    publicKey.value = pubKey
    signCount.value = 0
  }
  function bumpCounter() {
    signCount.value++
  }
  function reset() {
    credentialId.value = null
    publicKey.value = null
    signCount.value = 0
  }
  return { rp, user, credentialId, publicKey, signCount, register, bumpCounter, reset }
})
```

- [ ] **Step 2: Flow store**

`src/stores/flow.ts`:
```ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Ceremony, FlowStep } from '@/types/flow'
import { useFlowSteps } from '@/composables/useFlowSteps'

export const useFlowStore = defineStore('flow', () => {
  const ceremony = ref<Ceremony>('registration')
  const currentStep = ref(0)
  const isPlaying = ref(false)

  const { registrationSteps, authenticationSteps } = useFlowSteps()
  const steps = computed<FlowStep[]>(() =>
    ceremony.value === 'registration' ? registrationSteps : authenticationSteps
  )
  const total = computed(() => steps.value.length)
  const current = computed<FlowStep>(() => steps.value[currentStep.value])

  function setCeremony(c: Ceremony) {
    ceremony.value = c
    currentStep.value = 0
    isPlaying.value = false
  }
  function next() {
    if (currentStep.value < total.value - 1) currentStep.value++
    else isPlaying.value = false
  }
  function prev() {
    if (currentStep.value > 0) currentStep.value--
  }
  function goTo(i: number) {
    if (i >= 0 && i < total.value) currentStep.value = i
  }
  function play() { isPlaying.value = true }
  function pause() { isPlaying.value = false }

  return { ceremony, currentStep, isPlaying, steps, total, current,
           setCeremony, next, prev, goTo, play, pause }
})
```

- [ ] **Step 3: Step definitions (registration only first — auth in Task 9)**

`src/composables/useFlowSteps.ts`:
```ts
import type { FlowStep } from '@/types/flow'
import { useMockPayloads } from './useMockPayloads'

export function useFlowSteps() {
  const m = useMockPayloads()

  const registrationSteps: FlowStep[] = [
    {
      key: 'reg.step1',
      actor: 'browser',
      direction: 'browser->server',
      code: {
        lang: 'ts',
        label: 'browser.ts',
        body: `// User clicks "Register". Browser asks the server for options.
const res = await fetch('/register/begin', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: 'demo-user' }),
});
const options = await res.json();`,
      },
      input: { username: 'demo-user' },
      output: null,
    },
    {
      key: 'reg.step2',
      actor: 'server',
      direction: 'server->browser',
      code: {
        lang: 'ts',
        label: 'server.ts',
        body: `import { generateRegistrationOptions } from '@simplewebauthn/server';

const options = await generateRegistrationOptions({
  rpName: rp.name,
  rpID: rp.id,
  userID: user.id,
  userName: user.name,
  challenge: crypto.randomUUID(),
  authenticatorSelection: { userVerification: 'preferred' },
});
return options;`,
      },
      input: null,
      output: {
        rp: { name: m.rp.name, id: m.rp.id },
        user: { id: m.user.id, name: m.user.name, displayName: m.user.displayName },
        challenge: '<challenge>',
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
        timeout: 60000,
        attestation: 'none',
        authenticatorSelection: { userVerification: 'preferred' },
      },
      decoded: { challenge: '<32 random bytes, base64url>' },
    },
    {
      key: 'reg.step3',
      actor: 'browser',
      direction: null,
      code: {
        lang: 'ts',
        label: 'browser.ts',
        body: `// Decode the base64url fields into ArrayBuffer for the WebAuthn API.
const credential = await navigator.credentials.create({
  publicKey: {
    ...options,
    challenge: base64url.decode(options.challenge),
    user: { ...options.user, id: base64url.decode(options.user.id) },
  },
});`,
      },
      input: null,
      output: null,
    },
    {
      key: 'reg.step4',
      actor: 'authenticator',
      direction: 'browser->authenticator',
      showAuthenticatorModal: true,
      code: {
        lang: 'ts',
        label: 'authenticator',
        body: `// The OS / browser shows a platform authenticator prompt.
// User confirms via biometric, PIN, or touch.
// Authenticator generates a new keypair on-device.`,
      },
      input: null,
      output: null,
    },
    {
      key: 'reg.step5',
      actor: 'authenticator',
      direction: 'authenticator->browser',
      code: {
        lang: 'ts',
        label: 'authenticator',
        body: `// Authenticator returns a PublicKeyCredential containing:
//   - id (base64url credential id)
//   - rawId (ArrayBuffer)
//   - response.attestationObject (CBOR, includes the new public key)
//   - response.clientDataJSON (JSON, includes origin + challenge)
// Private key NEVER leaves the authenticator.`,
      },
      input: null,
      output: {
        id: '<credential_id>',
        rawId: '<credential_id_bytes>',
        type: 'public-key',
        response: {
          attestationObject: '<cbor_bytes>',
          clientDataJSON: '<json_bytes>',
          getTransports: () => ['internal'],
        },
      },
      decoded: {
        clientDataJSON: m.clientData(m.rp.origin, '<challenge>', 'webauthn.create'),
        attestationObject: m.attestationObjectDecoded('<rp_id_hash>', '<credential_id>', m.mockPublicKeyJwk),
      },
    },
    {
      key: 'reg.step6',
      actor: 'browser',
      direction: 'browser->server',
      code: {
        lang: 'ts',
        label: 'browser.ts',
        body: `// Serialize the credential for the server.
const body = {
  id: credential.id,
  rawId: credential.id, // already base64url
  type: credential.type,
  response: {
    attestationObject: base64url.encode(credential.response.attestationObject),
    clientDataJSON: base64url.encode(credential.response.clientDataJSON),
  },
};
await fetch('/register/finish', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});`,
      },
      input: null,
      output: {
        id: '<credential_id>',
        type: 'public-key',
        response: {
          attestationObject: '<cbor_b64>',
          clientDataJSON: '<json_b64>',
        },
      },
    },
    {
      key: 'reg.step7',
      actor: 'server',
      direction: null,
      code: {
        lang: 'ts',
        label: 'server.ts',
        body: `import { verifyRegistrationResponse } from '@simplewebauthn/server';

const verification = await verifyRegistrationResponse({
  response: body,
  expectedChallenge: storedChallenge,
  expectedOrigin: rp.origin,
  expectedRPID: rp.id,
});

if (!verification.verified) throw new Error('Invalid registration');

// Store the credential id + public key + initial counter
db.save({
  credentialID: verification.registrationInfo.credentialID,
  credentialPublicKey: verification.registrationInfo.credentialPublicKey,
  counter: verification.registrationInfo.counter,
});`,
      },
      input: null,
      output: null,
    },
    {
      key: 'reg.step8',
      actor: 'server',
      direction: 'server->browser',
      code: {
        lang: 'ts',
        label: 'server.ts',
        body: `return { status: 'ok', credentialId: credential.id };`,
      },
      input: null,
      output: { status: 'ok', credentialId: '<credential_id>' },
    },
    {
      key: 'reg.step9',
      actor: 'browser',
      direction: null,
      code: {
        lang: 'ts',
        label: 'browser.ts',
        body: `// Done. Credential is registered server-side and on the authenticator.
// The private key remains on the authenticator.`,
      },
      input: null,
      output: null,
    },
  ]

  // Placeholder — replaced in Task 9
  const authenticationSteps: FlowStep[] = []

  return { registrationSteps, authenticationSteps }
}
```

- [ ] **Step 4: Add i18n strings for step titles + descriptions**

In `src/locales/en-US.ts`, add a `flow` section:
```ts
flow: {
  ceremony_registration: 'Registration',
  ceremony_authentication: 'Authentication',
  step: 'Step',
  of: 'of',
  play: 'Play',
  pause: 'Pause',
  prev: 'Previous',
  next: 'Next',
  restart: 'Restart',
  code: 'Code',
  input: 'Input',
  output: 'Output',
  decoded: 'Decoded',
  raw: 'Raw',
  auth_modal_title: 'Authenticator',
  auth_modal_body: 'Confirm your identity (touch / biometric).',
  auth_modal_confirm: 'Confirm',
  reg: {
    step1: { title: 'Begin registration', desc: 'The browser asks the server to start registration.' },
    step2: { title: 'Server sends options', desc: 'The server returns PublicKeyCredentialCreationOptions with a fresh challenge.' },
    step3: { title: 'Browser calls WebAuthn API', desc: 'navigator.credentials.create() is invoked with the options.' },
    step4: { title: 'Authenticator prompt', desc: 'The user confirms on the authenticator (biometric / touch / PIN).' },
    step5: { title: 'Authenticator returns credential', desc: 'A new keypair is created; the public key + attestation are returned. The private key never leaves.' },
    step6: { title: 'Browser sends credential', desc: 'The credential is serialized and POSTed to /register/finish.' },
    step7: { title: 'Server verifies', desc: 'The server verifies the attestation signature and stores the public key.' },
    step8: { title: 'Server responds', desc: 'Success is returned to the browser.' },
    step9: { title: 'Registered', desc: 'Credential is now registered.' },
  },
  auth: {
    step1: { title: '(pending)', desc: '(pending)' },
    step2: { title: '(pending)', desc: '(pending)' },
    step3: { title: '(pending)', desc: '(pending)' },
    step4: { title: '(pending)', desc: '(pending)' },
    step5: { title: '(pending)', desc: '(pending)' },
    step6: { title: '(pending)', desc: '(pending)' },
    step7: { title: '(pending)', desc: '(pending)' },
    step8: { title: '(pending)', desc: '(pending)' },
    step9: { title: '(pending)', desc: '(pending)' },
  },
},
```
Mirror the same structure in `src/locales/zh-CN.ts` with Chinese translations. Example zh step1:
```ts
reg: {
  step1: { title: '开始注册', desc: '浏览器请求服务器开始注册流程。' },
  // ... translate the rest
}
```

- [ ] **Step 5: Typecheck**

```bash
npm run typecheck
```
Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add flow + credential stores, registration step definitions"
```

---

## Task 6: Animation stage — actor cards and SVG lanes (static)

**Files:**
- Create: `src/components/demo/ActorCard.vue`
- Create: `src/components/demo/PacketLane.vue`
- Create: `src/components/demo/AnimationStage.vue`

- [ ] **Step 1: ActorCard.vue**

`src/components/demo/ActorCard.vue`:
```vue
<script setup lang="ts">
import { computed } from 'vue'
import type { Actor } from '@/types/flow'

const props = defineProps<{
  actor: Actor
  label: string
  active: boolean
}>()

const colorClass = computed(() => {
  switch (props.actor) {
    case 'browser': return 'border-actor-browser text-actor-browser'
    case 'server': return 'border-actor-server text-actor-server'
    case 'authenticator': return 'border-actor-auth text-actor-auth'
  }
})
const icon = computed(() => {
  switch (props.actor) {
    case 'browser': return '🌐'
    case 'server': return '🖥️'
    case 'authenticator': return '🔑'
  }
})
</script>

<template>
  <div
    :class="[
      'rounded-lg border-2 p-4 bg-white dark:bg-gray-900 transition-all duration-300',
      colorClass,
      active ? 'shadow-lg scale-105' : 'opacity-60',
    ]"
  >
    <div class="text-2xl">{{ icon }}</div>
    <div class="mt-1 font-medium">{{ label }}</div>
  </div>
</template>
```

- [ ] **Step 2: PacketLane.vue (SVG, no animation yet — Task 7 adds GSAP)**

`src/components/demo/PacketLane.vue`:
```vue
<script setup lang="ts">
import type { Direction } from '@/types/flow'
defineProps<{ direction: Direction | null }>()
</script>

<template>
  <svg class="w-full h-16" viewBox="0 0 300 60" preserveAspectRatio="none">
    <line x1="10" y1="30" x2="290" y2="30" stroke="currentColor" stroke-width="2"
          class="text-gray-300 dark:text-gray-700" stroke-dasharray="4 4" />
    <circle ref="dot" r="6" cx="10" cy="30"
            class="text-blue-500" fill="currentColor" style="opacity: 0" />
  </svg>
</template>
```

- [ ] **Step 3: AnimationStage.vue (static layout, no animation yet)**

`src/components/demo/AnimationStage.vue`:
```vue
<script setup lang="ts">
import { computed } from 'vue'
import { useFlowStore } from '@/stores/flow'
import { useI18n } from 'vue-i18n'
import ActorCard from './ActorCard.vue'
import PacketLane from './PacketLane.vue'

const flow = useFlowStore()
const { t } = useI18n()

const browserLabel = computed(() => 'Browser')
const serverLabel = computed(() => 'Server')
const authLabel = computed(() => 'Authenticator')

const activeActor = computed(() => flow.current.actor)
const direction = computed(() => flow.current.direction)
</script>

<template>
  <div class="bg-gray-50 dark:bg-gray-900 rounded-lg p-6">
    <div class="grid grid-cols-3 gap-4 items-center">
      <ActorCard actor="browser" :label="browserLabel" :active="activeActor === 'browser'" />
      <div class="flex flex-col gap-2">
        <PacketLane :direction="direction" />
        <PacketLane v-if="direction?.startsWith('browser')" :direction="direction" />
      </div>
      <ActorCard actor="server" :label="serverLabel" :active="activeActor === 'server'" />
    </div>
    <div class="mt-6 flex justify-center">
      <div class="w-1/3">
        <ActorCard actor="authenticator" :label="authLabel" :active="activeActor === 'authenticator'" />
      </div>
    </div>
    <p class="mt-4 text-center text-sm text-gray-600 dark:text-gray-400">
      {{ t('flow.' + flow.current.key + '.title') }}
    </p>
  </div>
</template>
```

- [ ] **Step 4: Wire into App.vue temporarily for visual check**

In `src/App.vue`, replace the demo placeholder:
```vue
<AnimationStage v-if="settings.activeView === 'demo'" />
```
And import: `import AnimationStage from '@/components/demo/AnimationStage.vue'`. Add a step navigation hint above (prev/next buttons inline for now, replaced in Task 8).

Actually simpler — just render `<AnimationStage />` for the demo view; navigation comes in Task 8.

- [ ] **Step 5: Verify**

```bash
npm run dev
```
Expected: three actor cards laid out (Browser left, Server right, Authenticator below center), title of step 1 underneath.

- [ ] **Step 6: Typecheck**

```bash
npm run typecheck
```

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: add AnimationStage with static ActorCard and PacketLane"
```

---

## Task 7: GSAP packet animation between actors

**Files:**
- Modify: `src/components/demo/PacketLane.vue` (animate the dot via GSAP)
- Modify: `src/components/demo/AnimationStage.vue` (route direction to correct lane)

- [ ] **Step 1: Refactor PacketLane to animate via GSAP when direction matches**

`src/components/demo/PacketLane.vue`:
```vue
<script setup lang="ts">
import { ref, watch, onUnmounted } from 'vue'
import gsap from 'gsap'
import type { Direction } from '@/types/flow'

const props = defineProps<{
  // The direction this lane should animate. null = idle.
  active: boolean
  // Direction this lane represents
  lane: 'browser-server' | 'browser-authenticator'
  // Travel direction within the lane
  travel: 'forward' | 'backward' | null
}>()

const dot = ref<SVGCircleElement | null>(null)
let tween: gsap.core.Tween | null = null

function run() {
  if (!dot.value) return
  if (!props.active || !props.travel) {
    gsap.set(dot.value, { attr: { opacity: 0 } })
    return
  }
  const fromX = props.travel === 'forward' ? 10 : 290
  const toX = props.travel === 'forward' ? 290 : 10
  gsap.set(dot.value, { attr: { cx: fromX, opacity: 1 } })
  tween?.kill()
  tween = gsap.to(dot.value, {
    attr: { cx: toX },
    duration: 0.9,
    ease: 'power2.inOut',
    onComplete: () => gsap.to(dot.value, { attr: { opacity: 0 }, duration: 0.2 }),
  })
}

watch(() => [props.active, props.travel], run, { immediate: true })
onUnmounted(() => tween?.kill())
</script>

<template>
  <svg class="w-full h-12" viewBox="0 0 300 40" preserveAspectRatio="none">
    <line x1="10" y1="20" x2="290" y2="20" stroke="currentColor" stroke-width="2"
          class="text-gray-300 dark:text-gray-700" stroke-dasharray="4 4" />
    <circle ref="dot" r="7" cx="10" cy="20" class="text-blue-500 dark:text-blue-400" fill="currentColor" style="opacity:0" />
  </svg>
</template>
```

- [ ] **Step 2: Update AnimationStage to compute lane directions**

`src/components/demo/AnimationStage.vue` (replace the script):
```ts
<script setup lang="ts">
import { computed } from 'vue'
import { useFlowStore } from '@/stores/flow'
import { useI18n } from 'vue-i18n'
import ActorCard from './ActorCard.vue'
import PacketLane from './PacketLane.vue'

const flow = useFlowStore()
const { t } = useI18n()

const activeActor = computed(() => flow.current.actor)
const dir = computed(() => flow.current.direction)

// Two lanes
const laneBS = computed(() => {
  const d = dir.value
  if (d === 'browser->server') return { active: true, travel: 'forward' as const }
  if (d === 'server->browser') return { active: true, travel: 'backward' as const }
  return { active: false, travel: null }
})
const laneBA = computed(() => {
  const d = dir.value
  if (d === 'browser->authenticator') return { active: true, travel: 'forward' as const }
  if (d === 'authenticator->browser') return { active: true, travel: 'backward' as const }
  return { active: false, travel: null }
})
</script>

<template>
  <div class="bg-gray-50 dark:bg-gray-900 rounded-lg p-6">
    <div class="grid grid-cols-3 gap-2 items-center">
      <div class="flex justify-center">
        <ActorCard actor="browser" label="Browser" :active="activeActor === 'browser'" />
      </div>
      <div class="flex flex-col justify-center gap-1">
        <PacketLane lane="browser-server" :active="laneBS.active" :travel="laneBS.travel" />
      </div>
      <div class="flex justify-center">
        <ActorCard actor="server" label="Server" :active="activeActor === 'server'" />
      </div>
    </div>

    <!-- Authenticator lane (vertical-ish, rendered as horizontal lane below browser) -->
    <div class="mt-4 grid grid-cols-3 gap-2 items-center">
      <div class="flex flex-col items-center gap-2">
        <ActorCard actor="authenticator" label="Authenticator" :active="activeActor === 'authenticator'" />
        <PacketLane lane="browser-authenticator" :active="laneBA.active" :travel="laneBA.travel" />
      </div>
      <div></div>
      <div></div>
    </div>

    <p class="mt-4 text-center text-sm font-medium">
      {{ t('flow.' + flow.current.key + '.title') }}
    </p>
    <p class="mt-1 text-center text-xs text-gray-600 dark:text-gray-400">
      {{ t('flow.' + flow.current.key + '.desc') }}
    </p>
  </div>
</template>
```

- [ ] **Step 3: Verify**

```bash
npm run dev
```
Manually navigate steps (add temporary prev/next buttons in App.vue if not yet present — Task 8 will replace). Expected: a blue dot travels along the lane matching the step's direction. Browser↔Server packets go on the upper lane; Browser↔Authenticator on the lower lane.

- [ ] **Step 4: Typecheck + commit**

```bash
npm run typecheck
git add -A
git commit -m "feat: animate packet flow between actors with GSAP"
```

---

## Task 8: Flow controls (prev/next/play/restart) + ceremony toggle

**Files:**
- Create: `src/components/demo/FlowControls.vue`
- Modify: `src/App.vue` (render DemoView wiring)

- [ ] **Step 1: Create FlowControls.vue**

`src/components/demo/FlowControls.vue`:
```vue
<script setup lang="ts">
import { watch, onUnmounted } from 'vue'
import { useFlowStore } from '@/stores/flow'
import { useI18n } from 'vue-i18n'

const flow = useFlowStore()
const { t } = useI18n()

// Auto-play timer
let timer: number | null = null
function startTimer() {
  stopTimer()
  timer = window.setInterval(() => {
    if (flow.currentStep < flow.total - 1) flow.next()
    else flow.pause()
  }, 2200)
}
function stopTimer() {
  if (timer) { clearInterval(timer); timer = null }
}
watch(() => flow.isPlaying, (p) => p ? startTimer() : stopTimer())
onUnmounted(stopTimer)
</script>

<template>
  <div class="flex flex-wrap items-center gap-3 p-3 bg-gray-100 dark:bg-gray-800 rounded">
    <div class="flex gap-1">
      <button
        @click="flow.setCeremony('registration')"
        :class="['px-3 py-1 rounded text-sm', flow.ceremony === 'registration' ? 'bg-blue-600 text-white' : 'bg-white dark:bg-gray-700']"
      >{{ t('flow.ceremony_registration') }}</button>
      <button
        @click="flow.setCeremony('authentication')"
        :class="['px-3 py-1 rounded text-sm', flow.ceremony === 'authentication' ? 'bg-blue-600 text-white' : 'bg-white dark:bg-gray-700']"
      >{{ t('flow.ceremony_authentication') }}</button>
    </div>

    <div class="flex-1 text-center text-sm">
      {{ t('flow.step') }} {{ flow.currentStep + 1 }} / {{ flow.total }}
    </div>

    <div class="flex gap-1">
      <button @click="flow.goTo(0)" class="px-2 py-1 rounded text-sm bg-white dark:bg-gray-700" :title="t('flow.restart')">⏮</button>
      <button @click="flow.prev()" :disabled="flow.currentStep === 0" class="px-2 py-1 rounded text-sm bg-white dark:bg-gray-700 disabled:opacity-40" :title="t('flow.prev')">◀</button>
      <button @click="flow.isPlaying ? flow.pause() : flow.play()" class="px-3 py-1 rounded text-sm bg-white dark:bg-gray-700">
        {{ flow.isPlaying ? t('flow.pause') : t('flow.play') }}
      </button>
      <button @click="flow.next()" :disabled="flow.currentStep === flow.total - 1" class="px-2 py-1 rounded text-sm bg-white dark:bg-gray-700 disabled:opacity-40" :title="t('flow.next')">▶</button>
      <button @click="flow.goTo(flow.total - 1)" class="px-2 py-1 rounded text-sm bg-white dark:bg-gray-700" title="⏭">⏭</button>
    </div>
  </div>
</template>
```

- [ ] **Step 2: DemoView scaffold (will be completed in Task 10)**

For now, create `src/components/demo/DemoView.vue`:
```vue
<script setup lang="ts">
import FlowControls from './FlowControls.vue'
import AnimationStage from './AnimationStage.vue'
</script>

<template>
  <div class="max-w-6xl mx-auto space-y-4">
    <FlowControls />
    <AnimationStage />
  </div>
</template>
```

- [ ] **Step 3: Update App.vue to render DemoView**

In `src/App.vue`, replace the demo placeholder line with:
```vue
<DemoView v-if="settings.activeView === 'demo'" />
```
And import: `import DemoView from '@/components/demo/DemoView.vue'`

- [ ] **Step 4: Verify**

```bash
npm run dev
```
Expected: controls render above the stage. Prev/Next/Play/Restart all work. Auto-play advances every 2.2s. Ceremony toggle resets to step 0.

- [ ] **Step 5: Typecheck + commit**

```bash
npm run typecheck
git add -A
git commit -m "feat: add FlowControls with play/pause/step/ceremony toggle"
```

---

## Task 9: Authentication ceremony steps

**Files:**
- Modify: `src/composables/useFlowSteps.ts` (fill `authenticationSteps`)
- Modify: `src/locales/en-US.ts`, `src/locales/zh-CN.ts` (replace `auth.step*` placeholders)

- [ ] **Step 1: Replace `authenticationSteps` array**

In `src/composables/useFlowSteps.ts`, replace the placeholder:
```ts
const authenticationSteps: FlowStep[] = [
  {
    key: 'auth.step1',
    actor: 'browser',
    direction: 'browser->server',
    code: {
      lang: 'ts',
      label: 'browser.ts',
      body: `// User clicks "Sign in". Browser asks server for authentication options.
const res = await fetch('/login/begin', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: 'demo-user' }),
});
const options = await res.json();`,
    },
    input: { username: 'demo-user' },
    output: null,
  },
  {
    key: 'auth.step2',
    actor: 'server',
    direction: 'server->browser',
    code: {
      lang: 'ts',
      label: 'server.ts',
      body: `import { generateAuthenticationOptions } from '@simplewebauthn/server';

const options = await generateAuthenticationOptions({
  rpID: rp.id,
  challenge: crypto.randomUUID(),
  allowCredentials: user.credentials.map(c => ({
    id: c.credentialID,
    type: 'public-key',
  })),
  userVerification: 'preferred',
});
return options;`,
    },
    input: null,
    output: {
      challenge: '<challenge>',
      rpId: m.rp.id,
      timeout: 60000,
      allowCredentials: [{ id: '<credential_id>', type: 'public-key' }],
      userVerification: 'preferred',
    },
  },
  {
    key: 'auth.step3',
    actor: 'browser',
    direction: null,
    code: {
      lang: 'ts',
      label: 'browser.ts',
      body: `const assertion = await navigator.credentials.get({
  publicKey: {
    ...options,
    challenge: base64url.decode(options.challenge),
    allowCredentials: options.allowCredentials?.map(c => ({
      ...c,
      id: base64url.decode(c.id),
    })),
  },
});`,
    },
    input: null,
    output: null,
  },
  {
    key: 'auth.step4',
    actor: 'authenticator',
    direction: 'browser->authenticator',
    showAuthenticatorModal: true,
    code: {
      lang: 'ts',
      label: 'authenticator',
      body: `// Authenticator prompts the user.
// It locates the credential for this RP (via rpId), and asks for user verification.`,
    },
    input: null,
    output: null,
  },
  {
    key: 'auth.step5',
    actor: 'authenticator',
    direction: 'authenticator->browser',
    code: {
      lang: 'ts',
      label: 'authenticator',
      body: `// Authenticator signs over authenticatorData || SHA-256(clientDataJSON)
// using the private key stored at registration.
// Returns an AuthenticatorAssertionResponse.`,
    },
    input: null,
    output: {
      id: '<credential_id>',
      rawId: '<credential_id_bytes>',
      type: 'public-key',
      response: {
        authenticatorData: '<auth_data_bytes>',
        clientDataJSON: '<json_bytes>',
        signature: '<sig_bytes>',
        userHandle: '<user_id_bytes>',
      },
    },
    decoded: {
      clientDataJSON: m.clientData(m.rp.origin, '<challenge>', 'webauthn.get'),
      authenticatorData: m.authenticatorDataDecoded('<rp_id_hash>', 1),
      signature: '<ECDSA signature, 64 bytes, base64url>',
    },
  },
  {
    key: 'auth.step6',
    actor: 'browser',
    direction: 'browser->server',
    code: {
      lang: 'ts',
      label: 'browser.ts',
      body: `const body = {
  id: assertion.id,
  rawId: assertion.id,
  type: assertion.type,
  response: {
    authenticatorData: base64url.encode(assertion.response.authenticatorData),
    clientDataJSON: base64url.encode(assertion.response.clientDataJSON),
    signature: base64url.encode(assertion.response.signature),
    userHandle: base64url.encode(assertion.response.userHandle),
  },
};
await fetch('/login/finish', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});`,
    },
    input: null,
    output: {
      id: '<credential_id>',
      type: 'public-key',
      response: {
        authenticatorData: '<auth_data_b64>',
        clientDataJSON: '<json_b64>',
        signature: '<sig_b64>',
        userHandle: '<user_id_b64>',
      },
    },
  },
  {
    key: 'auth.step7',
    actor: 'server',
    direction: null,
    code: {
      lang: 'ts',
      label: 'server.ts',
      body: `import { verifyAuthenticationResponse } from '@simplewebauthn/server';

const verification = await verifyAuthenticationResponse({
  response: body,
  expectedChallenge: storedChallenge,
  expectedOrigin: rp.origin,
  expectedRPID: rp.id,
  credential: storedCredential, // { id, publicKey, counter }
});

if (!verification.verified) throw new Error('Invalid assertion');

// Update counter to detect cloned authenticators
storedCredential.counter = verification.authenticationInfo.newCounter;`,
    },
    input: null,
    output: null,
  },
  {
    key: 'auth.step8',
    actor: 'server',
    direction: 'server->browser',
    code: {
      lang: 'ts',
      label: 'server.ts',
      body: `// Set session cookie / issue JWT
return { status: 'ok', user: { id: user.id, name: user.name } };`,
    },
    input: null,
    output: { status: 'ok', user: { id: '<user_id>', name: 'demo-user' } },
  },
  {
    key: 'auth.step9',
    actor: 'browser',
    direction: null,
    code: {
      lang: 'ts',
      label: 'browser.ts',
      body: `// User is now authenticated. The private key was used to sign,
// but never transmitted. No password crossed the wire.`,
    },
    input: null,
    output: null,
  },
]
```

- [ ] **Step 2: Replace auth step i18n placeholders**

In `src/locales/en-US.ts`, replace the `auth.step1...step9` placeholders:
```ts
auth: {
  step1: { title: 'Begin login', desc: 'The browser asks the server to start authentication.' },
  step2: { title: 'Server sends options', desc: 'Server returns PublicKeyCredentialRequestOptions with allowed credential ids and a fresh challenge.' },
  step3: { title: 'Browser calls WebAuthn API', desc: 'navigator.credentials.get() is invoked with the options.' },
  step4: { title: 'Authenticator prompt', desc: 'The user confirms on the authenticator (biometric / touch / PIN).' },
  step5: { title: 'Authenticator signs assertion', desc: 'The authenticator signs authenticatorData + clientDataJSON hash with the private key. The signature is returned; the private key never leaves.' },
  step6: { title: 'Browser sends assertion', desc: 'The assertion is serialized and POSTed to /login/finish.' },
  step7: { title: 'Server verifies', desc: 'The server verifies the signature against the stored public key, checks origin + challenge + counter.' },
  step8: { title: 'Server responds', desc: 'Success is returned; user is logged in.' },
  step9: { title: 'Authenticated', desc: 'Login complete — no password was used.' },
},
```
Mirror in `src/locales/zh-CN.ts`:
```ts
auth: {
  step1: { title: '开始登录', desc: '浏览器请求服务器开始认证流程。' },
  step2: { title: '服务器下发选项', desc: '服务器返回 PublicKeyCredentialRequestOptions，包含允许的凭据 ID 与新的 challenge。' },
  step3: { title: '浏览器调用 WebAuthn API', desc: '调用 navigator.credentials.get() 并传入选项。' },
  step4: { title: '认证器提示', desc: '用户在认证器上确认（生物识别 / 触摸 / PIN）。' },
  step5: { title: '认证器签名断言', desc: '认证器用私钥对 authenticatorData + clientDataJSON 的哈希签名。返回签名；私钥永不外泄。' },
  step6: { title: '浏览器发送断言', desc: '断言被序列化后 POST 到 /login/finish。' },
  step7: { title: '服务器校验', desc: '服务器用已存储的公钥校验签名，并检查 origin、challenge、计数器。' },
  step8: { title: '服务器响应', desc: '返回成功，用户已登录。' },
  step9: { title: '认证完成', desc: '登录完成 —— 全程未使用密码。' },
},
```

- [ ] **Step 3: Verify**

```bash
npm run dev
```
Toggle to Authentication ceremony. Expected: 9 steps play with proper code/payloads, animation directions correct.

- [ ] **Step 4: Typecheck + commit**

```bash
npm run typecheck
git add -A
git commit -m "feat: add authentication ceremony step definitions and i18n"
```

---

## Task 10: Code panel + payload panel + authenticator modal

**Files:**
- Create: `src/components/demo/CodePanel.vue`
- Create: `src/components/demo/PayloadPanel.vue`
- Create: `src/components/demo/AuthenticatorModal.vue`
- Modify: `src/components/demo/DemoView.vue`

- [ ] **Step 1: CodePanel.vue (syntax-ish display, no full highlighter — keeps bundle small)**

`src/components/demo/CodePanel.vue`:
```vue
<script setup lang="ts">
defineProps<{ code: { lang: string; label: string; body: string } }>()
</script>

<template>
  <div class="bg-gray-900 text-gray-100 rounded-lg overflow-hidden">
    <div class="px-3 py-1.5 text-xs bg-gray-800 border-b border-gray-700 flex items-center gap-2">
      <span class="text-gray-400">📋</span>
      <span class="font-mono">{{ code.label }}</span>
    </div>
    <pre class="p-3 text-xs overflow-x-auto leading-relaxed"><code>{{ code.body }}</code></pre>
  </div>
</template>
```

- [ ] **Step 2: PayloadPanel.vue (with raw/decoded toggle)**

`src/components/demo/PayloadPanel.vue`:
```vue
<script setup lang="ts">
import { ref, computed } from 'vue'

const props = defineProps<{
  input: unknown | null
  output: unknown | null
  decoded?: Record<string, unknown>
}>()

const tab = ref<'input' | 'output'>('output')
const showDecoded = ref(true)

const value = computed(() => tab.value === 'input' ? props.input : props.output)

function format(v: unknown): string {
  if (v == null) return '—'
  return JSON.stringify(v, null, 2)
}

// If the value has fields named in `decoded`, swap them with the decoded version when showDecoded
const displayValue = computed(() => {
  const v = value.value
  if (!v || typeof v !== 'object' || !props.decoded) return v
  const merged = { ...(v as Record<string, unknown>) }
  return merged
})

// Special rendering: show decoded sub-trees as separate blocks below the main JSON
const decodedEntries = computed(() => {
  if (!props.decoded) return []
  return Object.entries(props.decoded)
})
</script>

<template>
  <div class="bg-gray-50 dark:bg-gray-800 rounded-lg overflow-hidden">
    <div class="flex items-center justify-between px-3 py-1.5 text-xs border-b border-gray-200 dark:border-gray-700">
      <div class="flex gap-2">
        <button
          @click="tab = 'input'"
          :class="['px-2 py-0.5 rounded', tab === 'input' ? 'bg-blue-600 text-white' : 'bg-white dark:bg-gray-700']"
        >Input</button>
        <button
          @click="tab = 'output'"
          :class="['px-2 py-0.5 rounded', tab === 'output' ? 'bg-blue-600 text-white' : 'bg-white dark:bg-gray-700']"
        >Output</button>
      </div>
      <label v-if="decodedEntries.length" class="flex items-center gap-1">
        <input type="checkbox" v-model="showDecoded" class="accent-blue-600" />
        <span>Decoded</span>
      </label>
    </div>
    <pre class="p-3 text-xs overflow-x-auto"><code>{{ format(value) }}</code></pre>
    <div v-if="showDecoded && decodedEntries.length" class="border-t border-gray-200 dark:border-gray-700">
      <div v-for="[k, v] in decodedEntries" :key="k" class="px-3 py-2 border-b last:border-b-0 border-gray-200 dark:border-gray-700">
        <div class="text-xs font-mono text-blue-600 dark:text-blue-400 mb-1">{{ k }}</div>
        <pre class="text-xs overflow-x-auto"><code>{{ format(v) }}</code></pre>
      </div>
    </div>
  </div>
</template>
```

- [ ] **Step 3: AuthenticatorModal.vue**

`src/components/demo/AuthenticatorModal.vue`:
```vue
<script setup lang="ts">
import { useI18n } from 'vue-i18n'
const { t } = useI18n()
const emit = defineEmits<{ confirm: [] }>()
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
    <div class="bg-white dark:bg-gray-900 rounded-xl p-6 max-w-sm w-full mx-4 shadow-2xl">
      <div class="text-3xl text-center mb-2">🔐</div>
      <h3 class="text-center font-semibold">{{ t('flow.auth_modal_title') }}</h3>
      <p class="text-center text-sm text-gray-600 dark:text-gray-400 mt-1">{{ t('flow.auth_modal_body') }}</p>
      <button
        @click="emit('confirm')"
        class="mt-4 w-full bg-blue-600 text-white rounded py-2 text-sm hover:bg-blue-700"
      >{{ t('flow.auth_modal_confirm') }}</button>
    </div>
  </div>
</template>
```

- [ ] **Step 4: Wire into DemoView with responsive layout**

`src/components/demo/DemoView.vue`:
```vue
<script setup lang="ts">
import { useFlowStore } from '@/stores/flow'
import FlowControls from './FlowControls.vue'
import AnimationStage from './AnimationStage.vue'
import CodePanel from './CodePanel.vue'
import PayloadPanel from './PayloadPanel.vue'
import AuthenticatorModal from './AuthenticatorModal.vue'

const flow = useFlowStore()
</script>

<template>
  <div class="max-w-6xl mx-auto space-y-4">
    <FlowControls />
    <div class="grid md:grid-cols-2 gap-4">
      <AnimationStage />
      <div class="space-y-3">
        <CodePanel :code="flow.current.code" />
        <PayloadPanel
          :input="flow.current.input"
          :output="flow.current.output"
          :decoded="flow.current.decoded"
        />
      </div>
    </div>
    <AuthenticatorModal
      v-if="flow.current.showAuthenticatorModal"
      @confirm="flow.next()"
    />
  </div>
</template>
```

- [ ] **Step 5: Add auth modal strings to locales (already added in Task 5)**

Verify `flow.auth_modal_title`, `auth_modal_body`, `auth_modal_confirm` exist in both locale files. If missing, add.

- [ ] **Step 6: Verify**

```bash
npm run dev
```
Expected: code panel + payload panel render beside the stage. Decoded toggle shows/hides decoded sub-trees. At step 4 (reg or auth), the modal appears; clicking Confirm advances the flow.

- [ ] **Step 7: Typecheck + commit**

```bash
npm run typecheck
git add -A
git commit -m "feat: add CodePanel, PayloadPanel, AuthenticatorModal; wire into DemoView"
```

---

## Task 11: Knowledge view

**Files:**
- Create: `src/components/knowledge/KnowledgeSection.vue`
- Create: `src/components/knowledge/KnowledgeView.vue`
- Modify: `src/locales/en-US.ts`, `src/locales/zh-CN.ts`

- [ ] **Step 1: Add knowledge i18n content**

In both locale files, add a `knowledge` section. en-US example (zh-CN mirrors):
```ts
knowledge: {
  title: 'Knowledge',
  sections: {
    what: {
      title: 'What is WebAuthn',
      body: 'WebAuthn is a W3C standard for passwordless authentication using public-key cryptography. It is the browser-facing part of FIDO2. Instead of sending a password to the server, the user proves possession of a private key by signing a challenge.',
    },
    actors: {
      title: 'The Four Actors',
      body: 'Client (browser) — runs the WebAuthn JS API. Relying Party (RP / server) — issues challenges, stores public keys. Authenticator — holds the private key; platform (Touch ID, Windows Hello) or roaming (YubiKey). Attestation CA — vouches for authenticator provenance (optional).',
    },
    phishing: {
      title: 'Why phishing-resistant',
      body: 'The origin is embedded in clientDataJSON, signed by the authenticator, and verified by the server. A fake site cannot obtain a valid signature for the real RP — the authenticator will refuse to sign for a mismatched origin.',
    },
    attestation_vs_assertion: {
      title: 'Attestation vs Assertion',
      body: 'Attestation happens once, at registration — proves a genuine authenticator created a new keypair. Assertion happens every login — proves the holder of the private key is initiating this sign-in.',
    },
    passkeys: {
      title: 'Passkeys',
      body: 'Passkeys are syncable WebAuthn credentials — the private key is backed up via the OS cloud (iCloud Keychain, Google Password Manager). This solves the device-loss problem while keeping the phishing-resistant property.',
    },
    glossary: {
      title: 'Glossary',
      body: 'Relying Party (RP) — the website. RP ID — domain bound to the credential. Credential ID — opaque id for the keypair. Challenge — random nonce per ceremony. Origin — scheme + host + port. Counter — monotonic, detects clones. User Presence (UP) — user is there. User Verification (UV) — user is identified (biometric/PIN).',
    },
  },
},
```

For zh-CN, translate each `title` and `body`.

- [ ] **Step 2: KnowledgeSection.vue**

`src/components/knowledge/KnowledgeSection.vue`:
```vue
<script setup lang="ts">
defineProps<{ id: string; title: string; body: string }>()
</script>

<template>
  <section :id="id" class="border-l-2 border-blue-500 pl-4 py-2">
    <h2 class="text-lg font-semibold">{{ title }}</h2>
    <p class="mt-1 text-sm leading-relaxed text-gray-700 dark:text-gray-300">{{ body }}</p>
  </section>
</template>
```

- [ ] **Step 3: KnowledgeView.vue**

`src/components/knowledge/KnowledgeView.vue`:
```vue
<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import KnowledgeSection from './KnowledgeSection.vue'

const { t, tm } = useI18n()

const sectionKeys = ['what', 'actors', 'phishing', 'attestation_vs_assertion', 'passkeys', 'glossary'] as const
</script>

<template>
  <div class="max-w-3xl mx-auto space-y-6">
    <h1 class="text-2xl font-bold">{{ t('knowledge.title') }}</h1>
    <KnowledgeSection
      v-for="k in sectionKeys"
      :key="k"
      :id="k"
      :title="t(`knowledge.sections.${k}.title`)"
      :body="t(`knowledge.sections.${k}.body`)"
    />
  </div>
</template>
```

- [ ] **Step 4: Wire into App.vue**

In `src/App.vue`:
```vue
<KnowledgeView v-else-if="settings.activeView === 'knowledge'" />
```
And import: `import KnowledgeView from '@/components/knowledge/KnowledgeView.vue'`

- [ ] **Step 5: Verify**

```bash
npm run dev
```
Switch to Knowledge view. Expected: 6 sections render with translated content.

- [ ] **Step 6: Typecheck + commit**

```bash
npm run typecheck
git add -A
git commit -m "feat: add Knowledge view with 6 explainer sections"
```

---

## Task 12: About view + responsive polish

**Files:**
- Create: `src/components/about/AboutView.vue`
- Modify: `src/App.vue`
- Modify: `src/locales/en-US.ts`, `src/locales/zh-CN.ts`

- [ ] **Step 1: Add about i18n**

In both locales, add:
```ts
about: {
  title: 'About',
  body: 'A pure-frontend demonstration of the WebAuthn registration and authentication ceremonies. No data is sent anywhere — all credentials and signatures are mocked. Built with Vue 3, Vite, Tailwind CSS, and GSAP.',
  spec_link: 'W3C WebAuthn Level 3 specification',
  spec_url: 'https://www.w3.org/TR/webauthn-3/',
},
```
zh-CN translation:
```ts
about: {
  title: '关于',
  body: '一个纯前端的 WebAuthn 注册与认证流程演示。所有数据均不外发 —— 凭据与签名全部为模拟生成。使用 Vue 3、Vite、Tailwind CSS、GSAP 构建。',
  spec_link: 'W3C WebAuthn Level 3 规范',
  spec_url: 'https://www.w3.org/TR/webauthn-3/',
},
```

- [ ] **Step 2: AboutView.vue**

`src/components/about/AboutView.vue`:
```vue
<script setup lang="ts">
import { useI18n } from 'vue-i18n'
const { t } = useI18n()
</script>

<template>
  <div class="max-w-2xl mx-auto space-y-3">
    <h1 class="text-2xl font-bold">{{ t('about.title') }}</h1>
    <p class="text-sm leading-relaxed text-gray-700 dark:text-gray-300">{{ t('about.body') }}</p>
    <a
      :href="t('about.spec_url')"
      target="_blank"
      rel="noopener"
      class="text-blue-600 dark:text-blue-400 underline text-sm"
    >{{ t('about.spec_link') }} ↗</a>
  </div>
</template>
```

- [ ] **Step 3: Wire into App.vue**

```vue
<AboutView v-else />
```
Import: `import AboutView from '@/components/about/AboutView.vue'`

- [ ] **Step 4: Responsive tweaks**

In `src/components/demo/DemoView.vue` the grid is `md:grid-cols-2` — single column on mobile. Verify the `AnimationStage` actor cards reflow nicely: in `AnimationStage.vue`, the grid-cols-3 for actor cards may be cramped at 375px. Add responsive classes:
- Actor card text size: add `text-sm md:text-base`
- Lane svg: keep `w-full`
- Nav: in `AppNav.vue`, wrap title with `hidden sm:inline` on small screens to save horizontal space. Modify the `<span class="font-semibold">` to `<span class="font-semibold hidden sm:inline">`.

- [ ] **Step 5: Verify at multiple widths**

```bash
npm run dev
```
Test at 375px, 768px, 1280px (browser devtools). All three views render cleanly.

- [ ] **Step 6: Typecheck + commit**

```bash
npm run typecheck
git add -A
git commit -m "feat: add About view, polish responsive layout"
```

---

## Task 13: Build verification + manual test checklist

**Files:**
- Create: `docs/MANUAL_TEST.md`
- Modify: `README.md` (created by Vite scaffold — overwrite)

- [ ] **Step 1: Production build**

```bash
npm run build
```
Expected: builds successfully, output in `dist/`.

- [ ] **Step 2: Typecheck**

```bash
npm run typecheck
```
Expected: no errors.

- [ ] **Step 3: Preview the build**

```bash
npm run preview
```
Open the URL, click through both ceremonies, both themes, both locales. Fix any issues found.

- [ ] **Step 4: Write manual test checklist**

`docs/MANUAL_TEST.md`:
```markdown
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
```

- [ ] **Step 5: Overwrite README**

`README.md`:
```markdown
# WebAuthn Animation

A pure-frontend demonstration of the WebAuthn registration and authentication ceremonies, with animated flow, realistic JS code, and JSON payloads per step.

## Stack
Vite, Vue 3 + TypeScript, Pinia, vue-i18n, Tailwind CSS, GSAP.

## Develop
```bash
npm install
npm run dev
```

## Build
```bash
npm run typecheck
npm run build
npm run preview
```

## Manual test
See [docs/MANUAL_TEST.md](docs/MANUAL_TEST.md).
```

- [ ] **Step 6: Final commit**

```bash
git add -A
git commit -m "docs: add manual test checklist and README"
```

- [ ] **Step 7: Verify clean working tree**

```bash
git status
```
Expected: nothing to commit, working tree clean.

---

## Self-Review Notes

- **Spec coverage:** every section of the spec maps to a task. Demo flow → Tasks 5-10. Knowledge → Task 11. About → Task 12. Theme/i18n → Tasks 2-3. Responsive → Tasks 10, 12. Verification → Task 13.
- **Type consistency:** `FlowStep` shape (Task 4) is used unchanged in Tasks 5, 9, and consumed in Tasks 6, 7, 10. Store method names (`setCeremony`, `next`, `prev`, `goTo`, `play`, `pause`) match between Task 5 (definition) and Task 8 (use).
- **Placeholders:** the `(pending)` strings in `auth.step*` are explicitly replaced in Task 9 — flagged for the engineer, not left as real placeholders.
- **Scope:** single self-contained plan producing working software. No sub-project decomposition needed.

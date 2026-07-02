export type Ceremony = 'registration' | 'authentication'
export type Actor = 'browser' | 'server' | 'authenticator'
export type Direction =
  | 'browser->server'
  | 'server->browser'
  | 'browser->authenticator'
  | 'authenticator->browser'

export interface FlowStep {
  key: string // i18n key, e.g. 'reg.step1'
  actor: Actor
  direction: Direction | null // null = internal action, no packet
  code: { lang: 'ts' | 'js' | 'json'; label: string; body: string }
  input: unknown | null
  output: unknown | null
  // For fields that are binary/base64, a decoded version is provided
  decoded?: Record<string, unknown>
  // Whether the authenticator modal should appear when this step is active
  showAuthenticatorModal?: boolean
}

import { useBase64Url } from './useBase64Url'

export function useMockPayloads() {
  const { randomId } = useBase64Url()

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
  function clientData(
    origin: string,
    challenge: string,
    type: 'webauthn.create' | 'webauthn.get',
  ) {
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
    rp,
    user,
    newChallenge,
    newCredentialId,
    mockPublicKeyJwk,
    fakeSignature,
    clientData,
    attestationObjectDecoded,
    authenticatorDataDecoded,
  }
}

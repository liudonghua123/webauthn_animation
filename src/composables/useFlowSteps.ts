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
          transports: ['internal'],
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

  return { registrationSteps, authenticationSteps }
}

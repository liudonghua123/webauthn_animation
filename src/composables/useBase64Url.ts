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

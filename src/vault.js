// Secret codes are encrypted in the browser. The master password is never stored or sent.
const encoder = new TextEncoder()
const decoder = new TextDecoder()
const CHECK = 'vault'

const toBase64 = (bytes) => btoa(Array.from(new Uint8Array(bytes), (byte) => String.fromCharCode(byte)).join(''))
const fromBase64 = (text) => Uint8Array.from(atob(text), (character) => character.charCodeAt(0))

async function deriveKey(password, salt) {
  const material = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(salt), iterations: 600000 },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export async function encrypt(key, value) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode(JSON.stringify(value)))
  return { iv: toBase64(iv), data: toBase64(data) }
}

export async function decrypt(key, { iv, data }) {
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(iv) }, key, fromBase64(data))
  return JSON.parse(decoder.decode(plain))
}

export async function createVault(password) {
  const salt = toBase64(crypto.getRandomValues(new Uint8Array(16)))
  const key = await deriveKey(password, salt)
  return { key, meta: { salt, check: await encrypt(key, CHECK) } }
}

export const MIN_LENGTH = 12
const COMMON = /password|passw0rd|qwerty|asdfgh|zxcvbn|letmein|welcome|iloveyou|admin|abcdef|abc123|0?123456(7(89?0?)?)?|1234|987654(3(21?0?)?)?/g

// Returns what is wrong with a new master password, or an empty string.
export function passwordProblem(password) {
  if (password.length < MIN_LENGTH) return `Use at least ${MIN_LENGTH} characters.`
  const rest = password.toLowerCase().replace(COMMON, '')
  if (rest.length < 8 || new Set(rest).size < 6) {
    return 'That password is too easy to guess. Try four or more random words.'
  }
  return ''
}

export async function openVault(password, meta) {
  const key = await deriveKey(password, meta.salt)
  try {
    if ((await decrypt(key, meta.check)) === CHECK) return key
  } catch {
    // A wrong password makes decryption fail.
  }
  throw new Error('Wrong master password.')
}

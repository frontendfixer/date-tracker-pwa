import type { Tracker } from './timeline'

export type VaultKey = { key: CryptoKey; salt: string }
export type Sealed = { salt: string; iv: string; ciphertext: string }
const encode = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes))
const decode = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const random = (n: number) => crypto.getRandomValues(new Uint8Array(n))
const text = new TextEncoder()

export async function derive(pin: string, salt = encode(random(16))): Promise<VaultKey> {
  const material = await crypto.subtle.importKey('raw', text.encode(pin), 'PBKDF2', false, ['deriveKey'])
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: decode(salt), iterations: 600_000, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
  return { key, salt }
}

export async function seal(data: Tracker, { key, salt }: VaultKey): Promise<Sealed> {
  const iv = random(12)
  const bytes = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, text.encode(JSON.stringify(data)))
  return { salt, iv: encode(iv), ciphertext: encode(new Uint8Array(bytes)) }
}

export async function openVault(record: Sealed, pin: string) {
  const vault = await derive(pin, record.salt)
  const bytes = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: decode(record.iv) },
    vault.key,
    decode(record.ciphertext),
  )
  return { vault, data: JSON.parse(new TextDecoder().decode(bytes)) as Tracker }
}

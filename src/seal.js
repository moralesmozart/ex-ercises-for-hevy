// Encrypts the session cookie. The key is derived from the Hevy client secret,
// so replacing that secret also signs everyone out.
const text = new TextEncoder();

const keyFrom = async secret => crypto.subtle.deriveKey(
  { name: 'HKDF', hash: 'SHA-256', salt: text.encode('ex-ercises'), info: text.encode('session cookie v1') },
  await crypto.subtle.importKey('raw', text.encode(secret), 'HKDF', false, ['deriveKey']),
  { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);

const toText = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const toBytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

export async function seal(data, secret) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const box = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFrom(secret), text.encode(JSON.stringify(data)));
  return toText(new Uint8Array([...iv, ...new Uint8Array(box)]));
}

// Returns null for anything that was changed, cut short or sealed with another secret.
export async function open(sealed, secret) {
  try {
    const b = toBytes(sealed);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, await keyFrom(secret), b.slice(12))));
  } catch { return null; }
}

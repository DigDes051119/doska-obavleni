/* Zero-dependency Web Push (VAPID ES256 + RFC 8291 aes128gcm) via Web Crypto API.
 * Compatible with both Node.js 20+ and Cloudflare Workers.
 */

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
  icon?: string;
}

export interface PushTarget {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface PushSendResult {
  ok: boolean;
  status?: number;
  expired?: boolean;
  error?: string;
}

const textEncoder = new TextEncoder();

function concatBytes(...arrays: Uint8Array[]): Uint8Array {
  const total = arrays.reduce((sum, arr) => sum + arr.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const arr of arrays) {
    out.set(arr, offset);
    offset += arr.length;
  }
  return out;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlDecode(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (str.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function hmacSha256(keyBytes: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    toArrayBuffer(keyBytes),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, toArrayBuffer(data));
  return new Uint8Array(sig);
}

async function hkdfExtractAndExpand(
  salt: Uint8Array,
  ikm: Uint8Array,
  info: Uint8Array,
  length: number
): Promise<Uint8Array> {
  const prk = await hmacSha256(salt, ikm);
  const input = concatBytes(info, new Uint8Array([1]));
  const okm = await hmacSha256(prk, input);
  return okm.slice(0, length);
}

async function createVapidJwt(
  audience: string,
  subject: string,
  publicKeyB64u: string,
  privateKeyB64u: string
): Promise<string> {
  const pubBytes = base64UrlDecode(publicKeyB64u);
  if (pubBytes.length !== 65 || pubBytes[0] !== 4) {
    throw new Error("Invalid VAPID public key format");
  }

  const x = base64UrlEncode(pubBytes.slice(1, 33));
  const y = base64UrlEncode(pubBytes.slice(33, 65));

  const signingKey = await crypto.subtle.importKey(
    "jwk",
    {
      kty: "EC",
      crv: "P-256",
      x,
      y,
      d: privateKeyB64u,
      ext: false,
    },
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"]
  );

  const header = base64UrlEncode(textEncoder.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const exp = Math.floor(Date.now() / 1000) + 12 * 3600;
  const claims = base64UrlEncode(
    textEncoder.encode(JSON.stringify({ aud: audience, exp, sub: subject }))
  );
  const unsigned = `${header}.${claims}`;

  const signature = new Uint8Array(
    await crypto.subtle.sign(
      { name: "ECDSA", hash: "SHA-256" },
      signingKey,
      toArrayBuffer(textEncoder.encode(unsigned))
    )
  );

  return `${unsigned}.${base64UrlEncode(signature)}`;
}

async function encryptPayloadAes128Gcm(
  plaintext: Uint8Array,
  uaPublicKeyB64u: string,
  authSecretB64u: string
): Promise<Uint8Array> {
  const uaPublicBytes = base64UrlDecode(uaPublicKeyB64u);
  const authSecret = base64UrlDecode(authSecretB64u);

  const uaPublicKey = await crypto.subtle.importKey(
    "raw",
    toArrayBuffer(uaPublicBytes),
    { name: "ECDH", namedCurve: "P-256" },
    false,
    []
  );

  const asKeyPair = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveBits"]
  );

  const asPublicBytes = new Uint8Array(await crypto.subtle.exportKey("raw", asKeyPair.publicKey));
  const sharedSecret = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: "ECDH", public: uaPublicKey },
      asKeyPair.privateKey,
      256
    )
  );

  const keyInfo = concatBytes(
    textEncoder.encode("WebPush: info\0"),
    uaPublicBytes,
    asPublicBytes
  );
  const ikm = await hkdfExtractAndExpand(authSecret, sharedSecret, keyInfo, 32);

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdfExtractAndExpand(
    salt,
    ikm,
    textEncoder.encode("Content-Encoding: aes128gcm\0"),
    16
  );
  const nonce = await hkdfExtractAndExpand(
    salt,
    ikm,
    textEncoder.encode("Content-Encoding: nonce\0"),
    12
  );

  const contentKey = await crypto.subtle.importKey(
    "raw",
    toArrayBuffer(cek),
    { name: "AES-GCM" },
    false,
    ["encrypt"]
  );

  const record = concatBytes(plaintext, new Uint8Array([2]));
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: toArrayBuffer(nonce), tagLength: 128 },
      contentKey,
      toArrayBuffer(record)
    )
  );

  const rsBytes = new Uint8Array([0, 0, 16, 0]); // 4096 bytes big-endian
  const idLen = new Uint8Array([asPublicBytes.length]);
  return concatBytes(salt, rsBytes, idLen, asPublicBytes, ciphertext);
}

export function isWebPushConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY
  );
}

export async function sendWebPushNotification(
  target: PushTarget,
  payload: PushPayload
): Promise<PushSendResult> {
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:312agent007@gmail.com";

  if (!pub || !priv) {
    return { ok: false, error: "VAPID keys not configured" };
  }

  try {
    const endpointUrl = new URL(target.endpoint);
    const jwt = await createVapidJwt(endpointUrl.origin, subject, pub, priv);
    const bodyBytes = await encryptPayloadAes128Gcm(
      textEncoder.encode(JSON.stringify(payload)),
      target.p256dh,
      target.auth
    );

    const res = await fetch(target.endpoint, {
      method: "POST",
      headers: {
        Authorization: `vapid t=${jwt}, k=${pub}`,
        "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream",
        TTL: "86400",
      },
      body: toArrayBuffer(bodyBytes),
      signal: AbortSignal.timeout(10000),
    });

    if (res.status === 404 || res.status === 410) {
      return { ok: false, status: res.status, expired: true, error: "Subscription expired" };
    }

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return { ok: false, status: res.status, error: text || `HTTP ${res.status}` };
    }

    return { ok: true, status: res.status };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Push send error",
    };
  }
}

import { webcrypto } from 'node:crypto';
import { argv, exit } from 'node:process';

const HASH_PREFIX = 'hmac_sha256';

const password = argv[2];
if (!password) {
  console.error('Usage: node scripts/hash-password.mjs "mot-de-passe"');
  exit(1);
}

const salt = bytesToBase64Url(webcrypto.getRandomValues(new Uint8Array(16)));
const hash = await hmacSha256(password, salt);

console.log(`${HASH_PREFIX}$${salt}$${hash}`);

async function hmacSha256(value, saltValue) {
  const key = await webcrypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(saltValue),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await webcrypto.subtle.sign('HMAC', key, new TextEncoder().encode(value));

  return bytesToBase64Url(new Uint8Array(signature));
}

function bytesToBase64Url(bytes) {
  return Buffer.from(bytes)
    .toString('base64')
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

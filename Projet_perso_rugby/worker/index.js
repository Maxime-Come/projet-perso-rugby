const SESSION_COOKIE = 'rugby_session';
const SESSION_TTL_SECONDS = 15 * 60;
const PASSWORD_HASH_KEY = 'PASSWORD_HASH';
const HASH_PREFIX = 'hmac_sha256';

export default {
  async fetch(request, env) {
    try {
      return await handleRequest(request, env);
    } catch (error) {
      console.error(error);
      return withSecurityHeaders(
        new Response('Erreur serveur.', {
          status: 500,
          headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
        })
      );
    }
  },
};

async function handleRequest(request, env) {
  const url = new URL(request.url);

  if (url.pathname === '/robots.txt') {
    return withSecurityHeaders(
      new Response('User-agent: *\nDisallow: /\n', {
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      })
    );
  }

  if (url.pathname === '/logout') {
    return redirect('/', [
      clearSessionCookie(),
    ]);
  }

  const session = await readSession(request, env);
  if (session.valid) {
    if (url.pathname === '/login') {
      return redirect('/', [await createSessionCookie(env, url)]);
    }

    const assetResponse = await env.ASSETS.fetch(request);
    const response = withSecurityHeaders(assetResponse);
    response.headers.append('Set-Cookie', await createSessionCookie(env, url));
    return response;
  }

  if (url.pathname === '/login' && request.method === 'POST') {
    return handleLogin(request, env, url);
  }

  if (url.pathname === '/login') {
    return renderLogin();
  }

  return redirect('/login');
}

async function handleLogin(request, env, url) {
  const body = await request.text();
  const form = new URLSearchParams(body);
  const password = String(form.get('password') ?? '');
  const expectedHash = await env.AUTH_CONFIG.get(PASSWORD_HASH_KEY);

  if (!expectedHash) {
    return renderLogin('Le mot de passe serveur n est pas encore configure.');
  }

  const passwordMatches = await verifyPassword(password, expectedHash);
  if (!passwordMatches) {
    return renderLogin('Mot de passe incorrect.');
  }

  return redirect('/', [await createSessionCookie(env, url)]);
}

function renderLogin(errorMessage = '') {
  const errorHtml = errorMessage
    ? `<p class="error" role="alert">${escapeHtml(errorMessage)}</p>`
    : '';

  return withSecurityHeaders(
    new Response(
      `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Acces protege</title>
    <style>
      * { box-sizing: border-box; }
      body {
        margin: 0;
        min-height: 100vh;
        display: grid;
        place-items: center;
        padding: 1rem;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        color: #edf3f8;
        background: #18202a;
      }
      main {
        width: min(100%, 360px);
        padding: 1.25rem;
        border: 1px solid #314258;
        border-radius: 8px;
        background: #152238;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.28);
      }
      h1 {
        margin: 0 0 1rem;
        font-size: 1.3rem;
        font-weight: 750;
      }
      label {
        display: block;
        margin-bottom: 0.4rem;
        color: #c7d2df;
        font-size: 0.9rem;
      }
      input {
        width: 100%;
        height: 2.6rem;
        padding: 0 0.75rem;
        color: #edf3f8;
        background: #0f1724;
        border: 1px solid #314258;
        border-radius: 6px;
        font-size: 1rem;
      }
      button {
        width: 100%;
        height: 2.6rem;
        margin-top: 1rem;
        border: 0;
        border-radius: 6px;
        color: #121820;
        background: #30c878;
        font-weight: 700;
        cursor: pointer;
      }
      .error {
        margin: 0 0 0.85rem;
        color: #ffd1d1;
        font-size: 0.9rem;
      }
    </style>
  </head>
  <body>
    <main>
      <h1>Combinaisons rugby</h1>
      ${errorHtml}
      <form method="post" action="/login">
        <label for="password">Mot de passe</label>
        <input id="password" name="password" type="password" autocomplete="current-password" autofocus required>
        <button type="submit">Entrer</button>
      </form>
    </main>
  </body>
</html>`,
      {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      }
    )
  );
}

async function readSession(request, env) {
  if (!env.SESSION_SECRET) {
    return { valid: false };
  }

  const cookieHeader = request.headers.get('Cookie') ?? '';
  const token = cookieHeader
    .split(';')
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1);

  if (!token) return { valid: false };

  const [expiresAtRaw, signature] = token.split('.');
  const expiresAt = Number(expiresAtRaw);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now() || !signature) {
    return { valid: false };
  }

  const expectedSignature = await sign(expiresAtRaw, env.SESSION_SECRET);
  return { valid: timingSafeEqual(signature, expectedSignature) };
}

async function createSessionCookie(env, url) {
  if (!env.SESSION_SECRET) {
    throw new Error('SESSION_SECRET is not configured');
  }

  const expiresAt = String(Date.now() + SESSION_TTL_SECONDS * 1000);
  const signature = await sign(expiresAt, env.SESSION_SECRET);
  const secure = url.protocol === 'https:' ? '; Secure' : '';

  return `${SESSION_COOKIE}=${expiresAt}.${signature}; Path=/; Max-Age=${SESSION_TTL_SECONDS}; HttpOnly; SameSite=Lax${secure}`;
}

function clearSessionCookie() {
  return `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`;
}

async function verifyPassword(password, storedHash) {
  const [prefix, salt, expectedHash] = storedHash.split('$');

  if (prefix !== HASH_PREFIX || !salt || !expectedHash) {
    return false;
  }

  const actualHash = await hmacSha256(password, salt);
  return timingSafeEqual(actualHash, expectedHash);
}

async function hmacSha256(value, salt) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(salt),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value));
  return bytesToBase64Url(new Uint8Array(signature));
}

async function sign(value, secret) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value));
  return bytesToBase64Url(new Uint8Array(signature));
}

function redirect(location, cookies = []) {
  const response = withSecurityHeaders(
    new Response(null, {
      status: 302,
      headers: { Location: location, 'Cache-Control': 'no-store' },
    })
  );

  for (const cookie of cookies) {
    response.headers.append('Set-Cookie', cookie);
  }

  return response;
}

function withSecurityHeaders(response) {
  const headers = new Headers(response.headers);
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'no-referrer');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  headers.set('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'");

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function timingSafeEqual(a, b) {
  const left = new TextEncoder().encode(a);
  const right = new TextEncoder().encode(b);
  if (left.length !== right.length) return false;

  let result = 0;
  for (let i = 0; i < left.length; i++) {
    result |= left[i] ^ right[i];
  }
  return result === 0;
}

function bytesToBase64Url(bytes) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  let output = '';

  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = bytes[i + 1];
    const c = bytes[i + 2];

    output += chars[a >> 2];
    output += chars[((a & 3) << 4) | ((b ?? 0) >> 4)];

    if (i + 1 < bytes.length) {
      output += chars[((b & 15) << 2) | ((c ?? 0) >> 6)];
    }

    if (i + 2 < bytes.length) {
      output += chars[c & 63];
    }
  }

  return output;
}

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

// netlify/functions/registre.mjs
// Route unique : /api/registre
// Méthodes : POST /register, GET /lookup/:code, POST /unregister, GET /health
//
// Netlify Blobs = stockage clé-valeur gratuit, persistant entre les invocations.
// Doc : https://docs.netlify.com/blobs/overview/

import { getStore } from '@netlify/blobs';

const TTL_MS = 4 * 60 * 60 * 1000; // 4 heures

function json(status, obj) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}

function codeValide(code) { return /^\d{4}$/.test(code); }
function peerIdValide(p)  { return typeof p === 'string' && p.length > 0 && p.length <= 200; }

export default async function handler(req) {
  const url  = new URL(req.url);
  // Netlify rewrite : /api/registre/lookup/1234 → path = /lookup/1234
  const path = url.pathname.replace(/^\/api\/registre/, '') || '/';
  const method = req.method.toUpperCase();

  // Preflight CORS
  if (method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  }

  const store = getStore('appeldirect');

  // ── GET /health ────────────────────────────────────────────
  if (method === 'GET' && path === '/health') {
    return json(200, { ok: true, backend: 'netlify-blobs' });
  }

  // ── POST /register ─────────────────────────────────────────
  if (method === 'POST' && path === '/register') {
    let body;
    try { body = await req.json(); } catch { return json(400, { erreur: 'JSON invalide' }); }

    const { code, peerId } = body;
    if (!codeValide(code))    return json(400, { erreur: 'Code doit être 4 chiffres' });
    if (!peerIdValide(peerId)) return json(400, { erreur: 'peerId invalide' });

    await store.setJSON(code, { peerId, expiresAt: Date.now() + TTL_MS });
    console.log(`[REG] ${code} → ${peerId.slice(0, 12)}…`);
    return json(200, { ok: true, code });
  }

  // ── GET /lookup/:code ──────────────────────────────────────
  const matchLookup = path.match(/^\/lookup\/(\d{4})$/);
  if (method === 'GET' && matchLookup) {
    const code = matchLookup[1];
    const entry = await store.get(code, { type: 'json' });

    if (!entry) return json(404, { erreur: 'Code introuvable ou expiré' });
    if (entry.expiresAt < Date.now()) {
      await store.delete(code);
      return json(404, { erreur: 'Code expiré' });
    }

    // Rafraîchir le TTL
    await store.setJSON(code, { peerId: entry.peerId, expiresAt: Date.now() + TTL_MS });
    console.log(`[LOOKUP] ${code} → trouvé`);
    return json(200, { peerId: entry.peerId });
  }

  // ── POST /unregister ───────────────────────────────────────
  if (method === 'POST' && path === '/unregister') {
    let body;
    try { body = await req.json(); } catch { return json(400, { erreur: 'JSON invalide' }); }

    const { code } = body;
    if (!codeValide(code)) return json(400, { erreur: 'Code doit être 4 chiffres' });

    await store.delete(code);
    console.log(`[UNREG] ${code} supprimé`);
    return json(200, { ok: true });
  }

  return json(404, { erreur: 'Route inconnue' });
}

export const config = {
  path: '/api/registre/*',
};

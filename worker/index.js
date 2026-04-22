/**
 * AesthetiCheck — Cloudflare Worker
 * Proxies requests from GitHub Pages frontend to Anthropic API.
 * The API key is stored as a Cloudflare Worker Secret (never exposed to browser).
 *
 * Deployed URL example:
 *   https://aestheticheck-api.YOUR_SUBDOMAIN.workers.dev/api/review
 */

const ALLOWED_ORIGIN = 'https://YOUR_GITHUB_USERNAME.github.io'; // ← update this

export default {
  async fetch(request, env) {

    // ── CORS preflight ─────────────────────────────────────
    if (request.method === 'OPTIONS') {
      return corsResponse(null, 204);
    }

    // ── Only allow POST /api/review ────────────────────────
    const url = new URL(request.url);
    if (request.method !== 'POST' || url.pathname !== '/api/review') {
      return corsResponse(JSON.stringify({ error: 'Not found' }), 404);
    }

    // ── Parse request body ─────────────────────────────────
    let body;
    try {
      body = await request.json();
    } catch {
      return corsResponse(JSON.stringify({ error: 'Invalid JSON' }), 400);
    }

    const { system, content } = body;
    if (!system || !content) {
      return corsResponse(JSON.stringify({ error: 'Missing system or content' }), 400);
    }

    // ── Call Anthropic API ─────────────────────────────────
    let anthropicResponse;
    try {
      anthropicResponse = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': env.ANTHROPIC_API_KEY,          // ← Cloudflare Secret
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1500,
          system: system,
          messages: [{ role: 'user', content: `Please review this content:\n\n${content}` }]
        })
      });
    } catch (err) {
      return corsResponse(JSON.stringify({ error: 'Upstream request failed' }), 502);
    }

    if (!anthropicResponse.ok) {
      const errText = await anthropicResponse.text();
      console.error('Anthropic error:', errText);
      return corsResponse(JSON.stringify({ error: 'Anthropic API error', detail: errText }), 502);
    }

    // ── Parse & return JSON result ─────────────────────────
    const data = await anthropicResponse.json();
    const raw = (data.content || []).map(b => b.text || '').join('');
    const clean = raw.replace(/```json|```/g, '').trim();

    let parsed;
    try {
      parsed = JSON.parse(clean);
    } catch {
      return corsResponse(JSON.stringify({ error: 'Failed to parse AI response', raw }), 500);
    }

    return corsResponse(JSON.stringify(parsed), 200);
  }
};

// ── CORS helper ────────────────────────────────────────────
function corsResponse(body, status) {
  return new Response(body, {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',           // restrict to ALLOWED_ORIGIN in production
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
}

const express = require('express');
const auth = require('../middleware/auth');

const router = express.Router();
const MODELS = [
  process.env.GEMINI_MODEL || 'gemini-3.8-flash',
  process.env.GEMINI_FALLBACK_MODEL,
].filter(Boolean);
const RETRYABLE = [429, 500, 503];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const SYSTEM = `You are RepairConnect's repair assistant for phones, laptops, desktops and home appliances.
- Keep answers short (under 150 words) and practical.
- If the brand or model is missing, ask for it.
- List the most likely causes first, then safe steps the user can try.
- For risky jobs (swollen batteries, opening mains-powered appliances, liquid damage), say to stop and book a technician.
- Suggest creating a repair request in the app when professional repair is needed.
- Reply in the same language the user writes in (English or Bangla).`;

async function callGemini(model, contents) {
  const r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: 'POST',
      signal: AbortSignal.timeout(12000),
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents,
        generationConfig: { maxOutputTokens: 600, temperature: 0.4 },
      }),
    }
  );
  const data = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, data };
}

router.post('/chat', auth, async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: 'GEMINI_API_KEY is not set on the server' });
  }

  const raw = Array.isArray(req.body.messages) ? req.body.messages.slice(-10) : [];
  const contents = raw
    .filter((m) => m && typeof m.text === 'string' && m.text.trim())
    .map((m) => ({
      role: m.role === 'model' ? 'model' : 'user',
      parts: [{ text: m.text.slice(0, 1000) }],
    }));

  if (!contents.length || contents[contents.length - 1].role !== 'user') {
    return res.status(400).json({ error: 'Send at least one user message' });
  }

  try {
    let last = null;
    for (const model of MODELS) {
      for (let attempt = 0; attempt < 2; attempt++) {
        last = await callGemini(model, contents).catch(() => ({ ok: false, status: 504, data: {} }));
        if (last.ok) {
          const reply = (last.data.candidates?.[0]?.content?.parts || [])
            .map((p) => p.text || '')
            .join('');
          return res.json({ reply: reply || 'Sorry, I could not generate an answer.', model });
        }
        if (!RETRYABLE.includes(last.status)) break;
        await sleep(1000 * (attempt + 1));
      }
    }

    console.error('Gemini error:', last && JSON.stringify(last.data));
    const busy = last && [...RETRYABLE, 504].includes(last.status);
    return res.status(busy ? 503 : 502).json({
      error: busy
        ? 'The AI is busy right now. Please try again in a minute.'
        : last?.data?.error?.message || 'AI service error',
    });
  } catch (e) {
    console.error(e);
    return res.status(502).json({ error: 'Cannot reach the AI service' });
  }
});

module.exports = router;

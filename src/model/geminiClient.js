const FALLBACK_MESSAGE = 'Suggestions unavailable right now. You can still browse and book sessions';

async function callGemini(requirement, availableSessions, fetchImpl = global.fetch) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return fallback();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    const response = await fetchImpl(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `Requirement: ${requirement}\nAvailable sessions: ${JSON.stringify(availableSessions)}\nReturn a ranked JSON array with sessionId and reason. Suggestions only.` }] }],
        }),
        signal: controller.signal,
      },
    );

    if (!response.ok) {
      throw new Error(`Gemini request failed with ${response.status}`);
    }

    const payload = await response.json();
    const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Gemini returned no text');

    const suggestions = JSON.parse(text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, ''));
    return { suggestions: suggestions.map((item) => ({ ...item, suggestion: true })) };
  } catch (error) {
    return fallback();
  } finally {
    clearTimeout(timeout);
  }
}

function fallback() {
  return { suggestions: [], fallback: FALLBACK_MESSAGE };
}

module.exports = { callGemini, fallback, FALLBACK_MESSAGE };

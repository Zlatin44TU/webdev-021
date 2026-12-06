export function createModelService({ apiKey, modelName, fetchImpl = fetch }) {
  return {
    async suggest({ text }) {
      if (!text?.trim()) {
        throw Object.assign(new Error('Text is required'), { status: 400 });
      }
      if (!apiKey) return { suggestion: 'Choose a one-hour lab slot and add a clear booking title.', source: 'fallback' };

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      return fetchImpl(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `Suggest a concise lab-booking title for: ${text}` }] }],
          }),
          signal: controller.signal,
        }
      )
        .then(async (response) => {
          if (!response.ok) throw new Error(`Model provider returned ${response.status}`);
          const body = await response.json();
          let suggestion = '';
          if (body.candidates?.length) {
            const candidate = body.candidates[0];
            if (candidate.content?.parts?.length) {
              suggestion = candidate.content.parts[0].text?.trim() || '';
            }
          }
          if (!suggestion) throw new Error('Model provider returned no suggestion');
          return { suggestion, source: 'model' };
        })
        .catch(() => ({ suggestion: 'Choose a one-hour lab slot and add a clear booking title.', source: 'fallback' }))
        .finally(() => clearTimeout(timeout));
    },
  };
}

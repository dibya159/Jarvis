const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
    if (url.pathname !== '/api/chat' || request.method !== 'POST') {
      return Response.json({ error: 'Not found' }, { status: 404, headers: corsHeaders });
    }
    if (!env.GEMINI_API_KEY) {
      return Response.json({ error: 'Server API key is not configured' }, { status: 500, headers: corsHeaders });
    }
    try {
      const body = await request.json();
      const messages = Array.isArray(body.messages) ? body.messages.slice(-12) : [];
      const contents = messages.map(item => ({
        role: item.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(item.content || '').slice(0, 4000) }]
      }));
      const system = 'You are Jarvis, a helpful Android voice assistant. Reply naturally and concisely. Understand Hindi, English and Hinglish. Never claim to have performed an Android action unless the browser actually did it. Explain that a web app cannot freely control other apps or read the screen. Ask for confirmation before consequential actions. Keep responses suitable for a teen user.';
      const apiResponse = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents,
            generationConfig: { temperature: 0.7, maxOutputTokens: 700 }
          }),
          signal: AbortSignal.timeout(25000)
        }
      );
      const result = await apiResponse.json();
      if (!apiResponse.ok) {
        return Response.json({ error: result.error?.message || 'AI request failed' }, { status: 502, headers: corsHeaders });
      }
      const reply = result.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('') || 'I could not form a reply.';
      return Response.json({ reply }, { headers: corsHeaders });
    } catch (error) {
      return Response.json({ error: 'Request failed. Please retry.' }, { status: 500, headers: corsHeaders });
    }
  }
};

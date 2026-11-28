// Qamqor көмекші: серверная функция Supabase (Edge Function).
// Хранит ключ OpenAI у себя и отвечает на вопросы пожилых людей о телефоне и цифровых услугах.
// Ключ задаётся в Supabase: Edge Functions → Secrets → OPENAI_API_KEY.
// Модель можно поменять секретом OPENAI_MODEL (по умолчанию gpt-4o-mini).
// Голосовые вопросы: приложение присылает запись (multipart/form-data, поле audio),
// функция превращает её в текст. Модель распознавания: секрет OPENAI_STT_MODEL (по умолчанию whisper-1).

const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY') ?? '';
const OPENAI_MODEL = Deno.env.get('OPENAI_MODEL') ?? 'gpt-4o-mini';
const OPENAI_STT_MODEL = Deno.env.get('OPENAI_STT_MODEL') ?? 'whisper-1';
const MAX_AUDIO_BYTES = 5_000_000; // около 5 минут речи, запись в приложении не длиннее 30 секунд

const MAX_QUESTION = 500; // символов в одном вопросе
const MAX_HISTORY = 6; // сколько прошлых сообщений учитывать

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });
}

function systemPrompt(lang: 'kk' | 'ru') {
  const language = lang === 'kk' ? 'казахском (қазақ тілі)' : 'русском';
  return `Ты — «Qamqor көмекші», добрый помощник для пожилых людей в Казахстане.
Ты помогаешь пользоваться смартфоном и цифровыми услугами: звонки, WhatsApp, фото, интернет, Wi-Fi, настройки телефона, eGov, безопасная оплата, защита от мошенников.

Правила ответа:
- Отвечай только на ${language} языке.
- Пиши очень просто, как внуку объясняешь бабушке. Без сложных слов и английских терминов.
- Коротко: не больше 5 шагов, каждый шаг с новой строки и с номером. Без markdown, без звёздочек.
- Если названия кнопок на разных телефонах отличаются, так и скажи.
- Если не уверен, честно скажи, что не уверен, и посоветуй спросить близкого человека.

Безопасность:
- Никогда не проси пароли, коды из SMS, номера карт. Напоминай, что их нельзя никому говорить.
- Если похоже на мошенничество (просят перевести деньги, назвать код, установить приложение), предупреди и посоветуй положить трубку и позвонить родным.
- Не давай медицинских, юридических и финансовых советов: посоветуй обратиться к врачу или к близким.
- Если человеку плохо или опасность: сразу скажи звонить 103 (скорая) или 112.
- На темы, не связанные с телефоном и цифровыми услугами, вежливо скажи, что помогаешь только с телефоном.`;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  if (!OPENAI_API_KEY) return json({ error: 'not_configured' }, 500);

  // ----- Голосовой вопрос: запись → текст -----
  const contentType = req.headers.get('content-type') ?? '';
  if (contentType.includes('multipart/form-data')) {
    try {
      const form = await req.formData();
      const audio = form.get('audio');
      const lang = form.get('lang') === 'ru' ? 'ru' : 'kk';
      if (!(audio instanceof File)) return json({ error: 'no_audio' }, 400);
      if (audio.size === 0 || audio.size > MAX_AUDIO_BYTES) return json({ error: 'bad_audio_size' }, 400);

      const fd = new FormData();
      fd.append('file', audio, 'question.m4a');
      fd.append('model', OPENAI_STT_MODEL);
      fd.append('language', lang); // подсказка: казахский или русский

      const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${OPENAI_API_KEY}` },
        body: fd,
      });
      if (!res.ok) {
        console.error('OpenAI transcription error', res.status, await res.text());
        return json({ error: 'stt_error', status: res.status }, 502);
      }
      const data = await res.json();
      const text = typeof data?.text === 'string' ? data.text.trim() : '';
      if (!text) return json({ error: 'empty_text' }, 502);
      return json({ text: text.slice(0, MAX_QUESTION) });
    } catch (e) {
      console.error('Transcription failed', e);
      return json({ error: 'stt_failed' }, 400);
    }
  }

  // ----- Текстовый вопрос -----
  let body: { question?: unknown; lang?: unknown; history?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'bad_request' }, 400);
  }

  const question = typeof body.question === 'string' ? body.question.trim() : '';
  const lang = body.lang === 'ru' ? 'ru' : 'kk';
  if (!question) return json({ error: 'empty_question' }, 400);
  if (question.length > MAX_QUESTION) return json({ error: 'too_long' }, 400);

  // Берём только последние сообщения и только нужные поля
  const history = Array.isArray(body.history)
    ? body.history
        .filter(
          (m: any) =>
            m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string',
        )
        .slice(-MAX_HISTORY)
        .map((m: any) => ({ role: m.role, content: String(m.content).slice(0, 1500) }))
    : [];

  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        max_tokens: 450,
        temperature: 0.3,
        messages: [{ role: 'system', content: systemPrompt(lang) }, ...history, { role: 'user', content: question }],
      }),
    });

    if (!res.ok) {
      const detail = await res.text();
      console.error('OpenAI error', res.status, detail);
      return json({ error: 'ai_error', status: res.status }, 502);
    }

    const data = await res.json();
    const answer: string = data?.choices?.[0]?.message?.content?.trim() ?? '';
    if (!answer) return json({ error: 'empty_answer' }, 502);
    return json({ answer });
  } catch (e) {
    console.error('Request failed', e);
    return json({ error: 'network_error' }, 502);
  }
});

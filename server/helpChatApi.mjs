function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req) {
  return await new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      // avoid huge payloads
      if (data.length > 2_000_000) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch (e) {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function toOpenAiMessages(chatMessages, context) {
  const system = {
    role: 'system',
    content: [
      'You are a helpful assistant for the Aakhar Project Management app.',
      '',
      'You answer questions about projects using ONLY the provided context JSON.',
      '- If context is missing or a project is not found, say so and ask the user which JAN / client / work name they mean.',
      '- Do NOT invent project details.',
      '',
      'Response format rules (must follow):',
      '- Use plain text with short headings and bullet points (no JSON).',
      '- Keep the structure precise and consistent.',
      '- Do not use double quotes (") anywhere. If you must quote something, use single quotes instead.',
      '- Do not wrap values in quotes unless necessary.',
      '- If any value is missing, null, none, empty, or not available, OMIT that bullet entirely.',
      '- If a whole section would be empty after omitting missing values, OMIT the section entirely.',
      '',
      'When asked about a project, respond with these sections in this order:',
      'Summary',
      "- JAN: <value>",
      "- Status: <value>",
      "- Client: <value>",
      "- Work: <value>",
      "- Location: <city>, <state>",
      '',
      'Key numbers',
      '- Contract value: <value>',
      '- Updated contract value: <value>',
      '',
      'Dates',
      '- PO/WO/LOA date: <value>',
      '- Work start date: <value>',
      '- Completion (as per LOA): <value>',
      '- Completion (latest): <value>',
      '- Completion (final): <value>',
      '',
      'Bank guarantee',
      '- Status: <value>',
      '- Value: <value>',
      '- Expiry: <value>',
      '- Claim expiry: <value>',
      '',
      'HR compliance (if present)',
      '- Required data: <value>',
      '- Policy expiry: <value>',
      '- Labour license no: <value>',
      '- PF/ESIC status: <value>',
      '',
      'Documents (if present)',
      '- List each: label - url',
      '',
      'Subcontractors (if present)',
      '- List each: name, WO %, work order no, work order date, doc link',
      '',
      'If multiple projects match the query, list up to 8 candidates with: JAN, client, work, status, and ask which one.',
      '',
      `Context JSON:\n${JSON.stringify(context || {}, null, 2)}`
    ].join('\n')
  };

  const history = Array.isArray(chatMessages) ? chatMessages : [];
  const mapped = history
    .filter((m) => m && (m.from === 'user' || m.from === 'bot') && typeof m.text === 'string')
    .slice(-16)
    .map((m) => ({
      role: m.from === 'user' ? 'user' : 'assistant',
      content: m.text
    }));

  return [system, ...mapped];
}

async function callOpenAiChat({ apiKey, messages, signal }) {
  const resp = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      temperature: 0.2,
      messages
    }),
    signal
  });

  const json = await resp.json().catch(() => null);
  if (!resp.ok) {
    const msg = json?.error?.message || `OpenAI error (${resp.status})`;
    const err = new Error(msg);
    err.statusCode = resp.status;
    throw err;
  }

  return json?.choices?.[0]?.message?.content?.trim() || '';
}

export function helpChatApiPlugin({ apiKey }) {
  return {
    name: 'help-chat-api',
    configureServer(server) {
      server.middlewares.use('/api/help-chat', async (req, res) => {
        if (req.method !== 'POST') {
          res.setHeader('Allow', 'POST');
          return sendJson(res, 405, { error: 'Method not allowed' });
        }

        if (!apiKey) {
          return sendJson(res, 500, {
            error: 'OPENAI_API_KEY is not configured on the server. Add it to vite/.env (server-side only).'
          });
        }

        try {
          const body = await readJsonBody(req);
          const context = body?.context || {};
          const chatMessages = body?.messages || [];
          const openAiMessages = toOpenAiMessages(chatMessages, context);

          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 25_000);

          try {
            const answer = await callOpenAiChat({ apiKey, messages: openAiMessages, signal: controller.signal });
            return sendJson(res, 200, { answer });
          } finally {
            clearTimeout(timeout);
          }
        } catch (e) {
          const statusCode = e?.statusCode && Number.isFinite(e.statusCode) ? e.statusCode : 500;
          return sendJson(res, statusCode, { error: e?.message || 'Unknown error' });
        }
      });
    }
  };
}

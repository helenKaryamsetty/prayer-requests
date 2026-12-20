interface Env {
  GOOGLE_SCRIPT_URL?: string;
}

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export const onRequestPost = async ({ request, env }: { request: Request; env: Env }): Promise<Response> => {
  const raw = await request.text();
  if (raw.length > 16 * 1024) return json({ error: 'Invalid request.' }, 400);

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: 'Invalid request.' }, 400);
  }
  if (!body || typeof body !== 'object') return json({ error: 'Invalid request.' }, 400);

  const { name, gender, phone, category, request: message } = body as Record<string, unknown>;
  if (
    typeof name !== 'string' || !name.trim() || name.length > 100 ||
    typeof gender !== 'string' ||
    typeof phone !== 'string' || !/^[+0-9() .-]{7,20}$/.test(phone) || (phone.match(/\d/g) || []).length < 7 ||
    typeof category !== 'string' ||
    typeof message !== 'string' || !message.trim() || message.length > 5000
  ) {
    return json({ error: 'Please check the form and try again.' }, 400);
  }

  const scriptUrl = env.GOOGLE_SCRIPT_URL;
  if (!scriptUrl || !/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(scriptUrl)) {
    console.error('Google Sheets integration is not configured.');
    return json({ error: 'Prayer requests are temporarily unavailable.' }, 503);
  }

  try {
    const googleResponse = await fetch(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.trim(), gender, phone: phone.trim(), category, request: message.trim() }),
      signal: AbortSignal.timeout(15000)
    });
    const result: unknown = await googleResponse.json();
    if (!googleResponse.ok || !result || typeof result !== 'object' || (result as { success?: unknown }).success !== true) {
      throw new Error('Google Sheets did not confirm the submission.');
    }
    return json({ success: true }, 201);
  } catch (error) {
    console.error('Prayer request submission could not be confirmed:', error instanceof Error ? error.message : 'Unknown error');
    return json({ error: 'Could not confirm submission.' }, 502);
  }
};

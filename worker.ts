import { onRequestPost } from './functions/api/prayer-requests';

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  GOOGLE_SCRIPT_URL?: string;
}

export default {
  fetch(request: Request, env: Env): Promise<Response> | Response {
    const path = new URL(request.url).pathname;

    if (path === '/api/prayer-requests') {
      if (request.method !== 'POST') {
        return new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
      }
      return onRequestPost({ request, env });
    }

    if (path.startsWith('/api/')) {
      return new Response('Not found', { status: 404 });
    }

    return env.ASSETS.fetch(request);
  }
};

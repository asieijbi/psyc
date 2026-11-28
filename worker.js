import {APPLICATION_TOPICS, applicationSchema, buildWhatsAppHandoffUrl} from './lib/routing';
import regions from './data/regions.json';
import assets from 'portal:assets';

const json = (body, status = 200) => Response.json(body, {
  status, headers: {'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer'}
});

async function readApplication(request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let body = '';
  let size = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > 16000) {
        await reader.cancel();
        return null;
      }
      body += decoder.decode(chunk.value, {stream: true});
    }
    return JSON.parse(body + decoder.decode());
  } catch {
    return null;
  }
}

async function consultation(request, env, automatic) {
  if (request.headers.get('Origin') !== new URL(request.url).origin ||
      request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') {
    return json({error: 'invalid_origin'}, 403);
  }

  const raw = await readApplication(request);
  const parsed = applicationSchema.safeParse(raw);
  if (!parsed.success || raw.consent !== true) return json({error: 'invalid_request'}, 400);
  const data = parsed.data;
  const psychologist = regions.find(item => item.region_code === data.regionCode && item.whatsapp_number);
  const topic = APPLICATION_TOPICS.find(item => item.id === data.topic);
  if (!psychologist || !topic) return json({error: 'invalid_request'}, 400);

  const referenceCode = 'PK-' + crypto.randomUUID().slice(0, 8).toUpperCase();
  const topicLabel = topic[data.language];
  const telUrl = 'tel:+' + psychologist.whatsapp_number;
  const handoff = buildWhatsAppHandoffUrl({...data, psychologist, referenceCode, topicLabel});
  if (!automatic) return json({referenceCode, psychologist, whatsappUrl: handoff, telUrl, automatic});

  const locale = env.WA_LANGUAGE || 'ru';
  const label = locale === 'kk' ? psychologist.region_name_kk : psychologist.region_name_ru;
  const displayName = data.isAnonymous ? '' : data.applicantName;
  const parameters = [label, displayName || (locale === 'kk' ? 'Анонимді' : 'Анонимно'),
    data.contactInfo || '—', topicLabel, Array.from(data.message).slice(0, 700).join('')];
  try {
    const response = await fetch('https://graph.facebook.com/' + env.WA_GRAPH_VERSION + '/' + env.WA_PHONE_ID + '/messages', {
      method: 'POST',
      headers: {'Authorization': 'Bearer ' + env.WA_TOKEN, 'Content-Type': 'application/json'},
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: psychologist.whatsapp_number,
        type: 'template',
        template: {
          name: env.WA_TEMPLATE,
          language: {code: locale},
          components: [{type: 'body', parameters: parameters.map(value => ({
            type: 'text', text: value.replace(/\s+/g, ' ')
          }))}]
        }
      }),
      signal: AbortSignal.timeout(10000)
    });
    if (response.ok && (await response.json()).messages?.[0]?.id) {
      return json({referenceCode, psychologist, whatsappUrl: 'https://wa.me/' + psychologist.whatsapp_number, telUrl, automatic}, 202);
    }
  } catch {
    return json({error: 'provider_unavailable'}, 502);
  }
  return json({error: 'provider_rejected'}, 502);
}

export default {
  async fetch(request, env) {
    const automatic = Boolean(env.WA_TOKEN && /^\d+$/.test(env.WA_PHONE_ID || '') &&
      /^v\d+\.\d+$/.test(env.WA_GRAPH_VERSION || '') && env.WA_TEMPLATE);
    const {pathname} = new URL(request.url);
    if (pathname === '/api/consultation' && request.method === 'POST') {
      return consultation(request, env, automatic);
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, {status: 405});
    if (pathname === '/api/regions') return json({automatic, psychologists: regions});

    const path = /^\/section\/[^/]+\/?$/.test(pathname) ? '/' : pathname;
    if (!Object.hasOwn(assets, path)) return new Response('Страница не найдена', {status: 404});
    const {content, type, binary} = assets[path];
    const body = request.method === 'HEAD' ? null :
      binary ? Uint8Array.from(atob(content), char => char.charCodeAt(0)) : content;
    return new Response(body, {headers: {
      'Content-Type': type,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache'
    }});
  }
};

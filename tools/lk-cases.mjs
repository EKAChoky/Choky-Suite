import http from 'node:http';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

function request(port, { path, method = 'GET', host = `127.0.0.1:${port}`, origin, payload }) {
  const headers = { Host: host };
  if (origin) headers.Origin = origin;
  if (payload !== undefined) {
    headers['Content-Type'] = 'text/plain';
    headers['Content-Length'] = Buffer.byteLength(payload);
  }
  return new Promise((resolve, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port, path, method, headers, agent: false }, res => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', chunk => { body += chunk; });
      res.on('error', reject);
      res.on('end', () => resolve({ status: res.statusCode, cors: res.headers['access-control-allow-origin'], body }));
    });
    req.on('error', reject);
    req.setTimeout(600, () => req.destroy(new Error('Tiempo agotado en el servidor de enlaces')));
    req.end(payload);
  });
}

export async function serverCases({ port, root, token, C }) {
  const content = '<p>Enlace en vivo</p>';
  const file = '/k/s/content.html';
  const origin = 'https://evil.example';
  const ping = { path: '/__ping', status: 200, body: 'choky ver=2', cors: '*', origin };
  await mkdir(join(root, 'k-s', '.oculto'), { recursive: true });
  await mkdir(`${root}-x`, { recursive: true });
  for (const [name, body] of [
    [join(root, 'k-s', 'content.html'), content],
    [join(`${root}-x`, 'secret.html'), 'fuera de la raíz'],
    [join(root, '.oculto.html'), 'oculto'],
    [join(root, 'k-s', '.oculto', 'content.html'), 'oculto'],
    [join(root, 'chokyserver.ps1'), '# fixture'],
    [join(root, 'x.exe'), 'extensión excluida'],
  ]) await writeFile(name, body);

  const send = spec => request(port, spec).catch(() => null);
  const startup = Date.now() + 10000;
  while (Date.now() < startup) {
    if ((await send(ping))?.body === ping.body) break;
    await sleep(100);
  }
  const cases = [
    { path: file, status: 200, body: content },
    { path: file, origin, status: 200, body: content },
    { path: file, host: `evil.example:${port}`, status: [400, 403] },
    { path: file, host: `localhost:${port}`, status: 200, body: content },
    { path: file, method: 'POST', status: 405 },
    { path: file, method: 'HEAD', status: 200, body: '' },
    ping,
    { path: '/__stop', status: 403 },
    { path: '/__stop', method: 'POST', status: 403 },
    { path: '/__stop', method: 'POST', payload: 'z'.repeat(64), status: 403 },
    { ...ping, label: 'Ping tras rechazar la parada' },
    ...[
      '/%2e%2e/root-x/secret.html', '/k/s/..%2f..%2froot-x/secret.html', '/..%5croot-x/secret.html',
      '/../root-x/secret.html', '/chokyserver.ps1', '/.choky-stop.token', '/.oculto.html', '/k/s/%2eoculto/content.html', '/x.exe', '/a:b.html',
    ].map(path => ({ path, status: 404 })),
    { path: '/__stop', method: 'POST', payload: token, label: 'Parada con token válido', status: 200 },
  ];
  for (const spec of cases) {
    const res = await send(spec);
    const label = spec.label ?? `${spec.method ?? 'GET'} ${spec.path} (Host ${spec.host ?? '127.0.0.1'}, Origin ${spec.origin ?? 'ausente'})`;
    const statuses = [spec.status].flat();
    C.check(statuses.includes(res?.status), `${label}: HTTP ${statuses.join(' o ')} (recibido ${res?.status ?? 'sin respuesta'})`);
    C.check(res && res.cors === spec.cors, `${label}: CORS esperado`);
    if (spec.body !== undefined) C.check(res?.body === spec.body, `${label}: cuerpo esperado`);
  }

  const deadline = Date.now() + 3000;
  do {
    if (!await send(ping)) {
      C.check(true, 'El servidor deja de responder tras la parada');
      return;
    }
    await sleep(100);
  } while (Date.now() < deadline);
  C.check(false, 'El servidor deja de responder tras la parada');
}

// Same-origin local preview. Metro and Traefik stay on loopback.
const http = require('node:http');

const port = Number(process.env.ADVENTURE_PREVIEW_PORT || 8188);
const metroPort = Number(process.env.ADVENTURE_METRO_PORT || 8189);
const apiPort = Number(process.env.ADVENTURE_HTTP_PORT || 8090);
const host = process.env.ADVENTURE_PREVIEW_HOST || '127.0.0.1';

function proxy(req) {
  const isApi = /^\/(?:v1\/(?:auth|profile|interests)|api\/(?:events|v1\/(?:chats|notifications)))(?:[/?]|$)/.test(req.url);
  const headers = { ...req.headers };
  for (const name of Object.keys(headers)) {
    if (name.startsWith('x-forwarded-') || name === 'forwarded' || name === 'x-user-id' || name === 'x-user-name') {
      delete headers[name];
    }
  }
  return http.request({ hostname: '127.0.0.1', port: isApi ? apiPort : metroPort, path: req.url, method: req.method, headers });
}

const server = http.createServer((req, res) => {
  const upstream = proxy(req);
  upstream.setTimeout(60_000, () => upstream.destroy());
  upstream.on('response', (response) => {
    res.writeHead(response.statusCode, response.headers);
    response.on('error', () => res.destroy());
    response.pipe(res);
  });
  upstream.on('error', () => {
    if (res.headersSent) res.destroy();
    else { res.writeHead(502); res.end('Local service unavailable'); }
  });
  res.on('close', () => { if (!res.writableFinished) upstream.destroy(); });
  req.pipe(upstream);
});

server.on('upgrade', (req, downstream, incomingHead) => {
  const upstream = proxy(req);
  upstream.setTimeout(10_000, () => upstream.destroy());
  upstream.on('upgrade', (response, socket, outgoingHead) => {
    const headerLines = [];
    for (let index = 0; index < response.rawHeaders.length; index += 2) {
      headerLines.push(response.rawHeaders[index] + ': ' + response.rawHeaders[index + 1]);
    }
    downstream.write('HTTP/1.1 101 Switching Protocols\r\n' + headerLines.join('\r\n') + '\r\n\r\n');
    if (outgoingHead.length) downstream.write(outgoingHead);
    if (incomingHead.length) socket.write(incomingHead);
    socket.setTimeout(0);
    socket.on('error', () => downstream.destroy());
    downstream.on('close', () => socket.destroy());
    socket.on('close', () => downstream.destroy());
    downstream.pipe(socket).pipe(downstream);
  });
  upstream.on('response', (response) => {
    response.resume();
    downstream.end('HTTP/1.1 ' + response.statusCode + ' ' + response.statusMessage + '\r\nConnection: close\r\n\r\n');
  });
  upstream.on('error', () => downstream.destroy());
  downstream.on('error', () => upstream.destroy());
  upstream.end();
});

server.listen(port, host, () => console.log('Adventure preview at http://' + host + ':' + port));

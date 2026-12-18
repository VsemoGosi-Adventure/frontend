const http = require('node:http');

const routes = new Set([
  'POST /v1/auth/register',
  'POST /v1/auth/login',
  'POST /v1/auth/logout',
  'GET /v1/profile',
]);

function withAuthProxy(next) {
  return (req, res, onError) => {
    if (!routes.has(`${req.method} ${req.url}`)) {
      return next(req, res, onError);
    }

    const headers = {};
    for (const name of ['authorization', 'content-type', 'content-length']) {
      if (req.headers[name]) headers[name] = req.headers[name];
    }
    const upstream = http.request({
      hostname: '127.0.0.1',
      port: 8090,
      method: req.method,
      path: req.url,
      headers,
      timeout: 10_000,
    }, (response) => {
      res.statusCode = response.statusCode ?? 502;
      res.setHeader('Cache-Control', 'no-store');
      if (response.headers['content-type']) res.setHeader('Content-Type', response.headers['content-type']);
      response.on('error', () => res.destroy());
      response.pipe(res);
    });

    upstream.on('timeout', () => upstream.destroy(new Error('Gateway timeout')));
    upstream.on('error', () => {
      if (res.headersSent) return res.destroy();
      res.writeHead(502, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ error: { code: 'gateway_unavailable' } }));
    });
    res.on('close', () => {
      if (!res.writableFinished) upstream.destroy();
    });
    req.pipe(upstream);
  };
}

module.exports = { withAuthProxy };

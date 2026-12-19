const http = require('node:http');

const routes = new Set([
  'POST /v1/auth/register',
  'POST /v1/auth/login',
  'POST /v1/auth/logout',
  'POST /v1/auth/refresh',
  'GET /v1/profile',
  'PUT /v1/profile',
  'PUT /v1/profile/location',
  'DELETE /v1/profile/location',
  'GET /v1/interests',
  'GET /v1/profile/interests',
]);
const interestWrite = /^(PUT|DELETE) \/v1\/profile\/interests\/[1-9]\d{0,9}$/;
const port = process.env.ADVENTURE_HTTP_PORT || '8090';

function withAuthProxy(next) {
  return (req, res, onError) => {
    const route = `${req.method} ${req.url}`;
    if (!routes.has(route) && !interestWrite.test(route)) {
      return next(req, res, onError);
    }

    const headers = {};
    for (const name of ['authorization', 'content-type', 'content-length']) {
      if (req.headers[name]) headers[name] = req.headers[name];
    }
    const upstream = http.request({
      hostname: '127.0.0.1',
      port,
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

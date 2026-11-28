/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
'use strict';
const http = require('http');
const https = require('https');
const tls = require('tls');

// HTTPS traffic must use this local proxy; no direct fallback.
module.exports = function createProxyAgent(port) {
  const agent = new https.Agent({ keepAlive: false });
  agent.createConnection = function (options, callback) {
    let done = false;
    function finish(error, socket) {
      if (done) return;
      done = true;
      callback(error, socket);
    }
    const host = options.hostname || options.host;
    const targetPort = options.port || 443;
    const connect = http.request({
      host: '127.0.0.1', port: port || 10809, method: 'CONNECT',
      path: host + ':' + targetPort, timeout: 8000
    });
    connect.once('connect', function (response, socket, head) {
      if (response.statusCode !== 200) {
        socket.destroy();
        finish(new Error('Local VPS proxy refused CONNECT: ' + response.statusCode));
        return;
      }
      if (head.length) socket.unshift(head);
      const secure = tls.connect({
        socket: socket, servername: host, rejectUnauthorized: true
      });
      secure.setTimeout(15000, function () { secure.destroy(new Error('VPS TLS timeout')); });
      secure.once('secureConnect', function () { finish(null, secure); });
      secure.once('error', finish);
    });
    connect.once('timeout', function () { connect.destroy(new Error('Local VPS proxy timeout')); });
    connect.once('error', finish);
    connect.end();
  };
  return agent;
};

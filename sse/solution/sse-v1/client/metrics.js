const metrics = {
  start: Date.now(),
  status: 'connecté',
  requests: 0,
  messages: 0,
  bytes: 0,
  latencies: [],
};

const metricsPanel = document.createElement('pre');
metricsPanel.style.cssText =
  'position: fixed; bottom: 0; right: 0; margin: 0; padding: 8px; background: #222; color: #eee; font-size: 12px;';
document.body.append(metricsPanel);

function renderMetrics() {
  const seconds = Math.round((Date.now() - metrics.start) / 1000);
  const count = metrics.latencies.length;
  const last = count ? metrics.latencies[count - 1] + ' ms' : '-';
  const average = count
    ? Math.round(metrics.latencies.reduce((a, b) => a + b, 0) / count) + ' ms'
    : '-';

  metricsPanel.textContent = [
    `État           : ${metrics.status}`,
    `Durée          : ${seconds} s`,
    `Requêtes HTTP  : ${metrics.requests}`,
    `Messages reçus : ${metrics.messages}`,
    `Données reçues : ${(metrics.bytes / 1024).toFixed(1)} Ko`,
    `Latence        : ${last} (moyenne ${average})`,
  ].join('\n');
}

setInterval(renderMetrics, 1000);
renderMetrics();

function countRequest(bytes) {
  metrics.requests++;
  metrics.bytes += bytes;
  renderMetrics();
}

function countMessage(bytes) {
  metrics.messages++;
  metrics.bytes += bytes;
  renderMetrics();
}

function recordLatency(ms) {
  metrics.latencies.push(Math.max(0, Math.round(ms)));
  renderMetrics();
}

function setStatus(text) {
  metrics.status = text;
  renderMetrics();
}

const lastSeen = {};
function trackChange(key, changedAt) {
  const isNew = !(key in lastSeen) && changedAt > metrics.start;
  const isChanged = key in lastSeen && lastSeen[key] !== changedAt;
  if (isNew || isChanged) {
    recordLatency(Date.now() - changedAt);
  }
  lastSeen[key] = changedAt;
}

async function api(url, method = 'GET', body) {
  const options = { method };
  if (body !== undefined) {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(url, options);
  } catch (err) {
    setStatus('serveur injoignable');
    throw err;
  }

  const text = await res.text();
  countRequest(new Blob([text]).size);
  setStatus('connecté');

  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new Error(data && data.error ? data.error : 'Erreur ' + res.status);
  }
  return data;
}

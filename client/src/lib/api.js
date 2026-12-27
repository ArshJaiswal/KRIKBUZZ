const API_BASE = import.meta.env.VITE_API_URL || '';

export function getWsUrl(matchId, sinceSeq) {
  const configured = import.meta.env.VITE_WS_URL;
  let base;
  if (configured) {
    base = configured.replace(/\/$/, '');
  } else {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    base = `${proto}//${window.location.host}/ws`;
  }
  const params = new URLSearchParams({ matchId });
  if (typeof sinceSeq === 'number' && sinceSeq > 0) {
    params.set('since', String(sinceSeq));
  }
  return `${base}?${params.toString()}`;
}

export async function apiFetch(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

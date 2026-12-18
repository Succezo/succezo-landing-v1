import React, { useEffect, useState } from 'react';

export default function IntegrationStatus({ category }) {
  const [rows, setRows] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const token = sessionStorage.getItem('bookme_token') || localStorage.getItem('bookme_token');
    setRows(null);
    setFailed(false);
    fetch('/api/integrations/status/' + category, {
      signal: controller.signal, headers: { Authorization: 'Bearer ' + token }
    }).then(async response => {
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (!Array.isArray(data)) throw new Error();
      if (!controller.signal.aborted) setRows(data);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [category]);

  return <section className="rounded-xl border p-6">
    <h2 className="font-semibold mb-3">Configured connections</h2>
    {failed ? <p role="alert">Could not load connection status.</p>
      : !rows ? <p role="status">Loading connections…</p>
      : rows.length ? <ul>{rows.map(row => <li key={row.id}>{row.provider} — {row.status}</li>)}</ul>
      : <p>No connections configured.</p>}
    <a className="inline-block mt-4 underline" href="/integrations">Manage integrations</a>
  </section>;
}

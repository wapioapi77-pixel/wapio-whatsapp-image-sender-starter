import { readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { build } from './workflow.mjs';

const { values } = parseArgs({ options: {
  config: { type: 'string' },
  at: { type: 'string' },
  live: { type: 'boolean' },
} });

async function request(path, auth, operation) {
  const headers = { Authorization: `Bearer ${auth.key}` };
  if (auth.sessionId) headers['X-Session-Id'] = auth.sessionId;
  if (operation) {
    headers['Content-Type'] = 'application/json';
    headers['Idempotency-Key'] = operation.id;
  }
  const response = await fetch(new URL(path, 'https://api.wapio.io'), {
    method: operation ? 'POST' : 'GET',
    headers,
    body: operation ? JSON.stringify(operation.body) : undefined,
    redirect: 'error',
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`Wapio returned HTTP ${response.status}. Check the dashboard before retrying with the same ID.`);
  return response.json();
}

try {
  if (values.live && (!values.config || values.at)) {
    throw new Error('Live mode needs an explicit --config file and uses the current clock.');
  }
  const now = values.at ? Date.parse(values.at) : Date.now();
  if (!Number.isFinite(now)) throw new Error('Provide a valid --at timestamp.');
  const filename = values.config ?? new URL('./example.json', import.meta.url);
  const config = JSON.parse(await readFile(filename, 'utf8'));
  const operations = build(config, now);
  if (!values.live) {
    console.log(JSON.stringify({ mode: 'preview', operations }, null, 2));
  } else {
    const { WAPIO_SESSION_KEY: key, WAPIO_PAT: pat, WAPIO_SESSION_ID: sessionId } = process.env;
    if (key && pat) throw new Error('Provide one authentication method: WAPIO_SESSION_KEY or WAPIO_PAT.');
    if (pat ? !pat.startsWith('bps_pat_') || !sessionId?.trim() : !key?.startsWith('bps_sk_')) {
      throw new Error('Set WAPIO_SESSION_KEY, or set WAPIO_PAT and WAPIO_SESSION_ID together, in your private environment.');
    }
    const auth = pat ? { key: pat, sessionId: sessionId.trim() } : { key };
    for (const operation of operations) {
      if (operation.groupLookup) {
        const group = await request(`/api/groups/${encodeURIComponent(operation.groupLookup)}`, auth);
        if ((group.id ?? group.jid ?? group.data?.id) !== operation.groupLookup) {
          throw new Error('Wapio returned a different group ID. Check the configured destination.');
        }
      }
      const result = await request('/api/send-message', auth, operation);
      if (result.success !== true || !result.data?.msgId) throw new Error('Wapio did not return a message ID. Check the dashboard before retrying.');
      console.log(JSON.stringify({ result: 'accepted', messageId: result.data.msgId }));
    }
    if (operations.length === 0) console.log('No messages eligible to send.');
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : 'The starter failed.');
  process.exitCode = 1;
}

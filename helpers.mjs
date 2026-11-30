export function requiredText(value, name) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`Enter ${name}.`);
  return value.trim();
}

export function recipient(value) {
  const number = requiredText(value, 'a recipient phone number');
  if (!/^\+?[1-9]\d{6,14}$/.test(number)) throw new Error('Use an international phone number with no spaces.');
  return number;
}

export function action(prefix, id, body) {
  const identity = requiredText(id, 'a stable operation ID');
  if (!/^[A-Za-z0-9_.:-]{1,120}$/.test(identity)) throw new Error('Use a short operation ID with letters, numbers, dots, colons, underscores, or hyphens.');
  return { id: `${prefix}:${identity}`, body };
}

export function utc(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)) {
    throw new Error('Use an ISO 8601 UTC timestamp ending in Z.');
  }
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString() !== value.replace(/(?<!\.\d{3})Z$/, '.000Z')) {
    throw new Error('Use a valid calendar date and time.');
  }
  return timestamp;
}

export function due(timestamp, now) {
  return timestamp <= now && now - timestamp < 15 * 60_000;
}

export function media(config, kind) {
  if (config.consent !== true) return [];
  const url = new URL(requiredText(config.url, 'a public HTTPS media URL'));
  if (url.protocol !== 'https:' || url.username || url.password) {
    throw new Error('Use a public HTTPS media URL without embedded credentials.');
  }
  const caption = typeof config.caption === 'string' ? config.caption.trim() : '';
  return [action(kind, config.id, {
    to: recipient(config.to),
    [`${kind}Url`]: url.href,
    ...(caption ? { caption } : {}),
  })];
}

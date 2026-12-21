const schema = [
  'CREATE TABLE IF NOT EXISTS app_state (id INTEGER PRIMARY KEY, revision INTEGER NOT NULL, marker TEXT)',
  'CREATE TABLE IF NOT EXISTS app_chunks (table_name TEXT NOT NULL, part INTEGER NOT NULL, payload TEXT NOT NULL, PRIMARY KEY (table_name, part))',
  'INSERT OR IGNORE INTO app_state (id, revision) VALUES (1, 0)',
];

const encode = (value) => JSON.stringify(value)?.replace(/[\u007f-\uffff]/g,
  (character) => `\\u${character.charCodeAt(0).toString(16).padStart(4, '0')}`);

export async function loadState(db, seed) {
  await db.batch(schema.map((sql) => db.prepare(sql)));
  const [meta, rows] = await db.batch([
    db.prepare('SELECT revision FROM app_state WHERE id = 1'),
    db.prepare('SELECT table_name, part, payload FROM app_chunks ORDER BY table_name, part'),
  ]);
  const revision = meta.results[0].revision;
  if (revision === 0) return { revision, data: structuredClone(seed), initial: true };
  const chunks = {};
  for (const row of rows.results) (chunks[row.table_name] ??= []).push(row.payload);
  const data = Object.fromEntries(Object.entries(chunks).map(([name, parts]) => [name, JSON.parse(parts.join(''))]));
  return { revision, data, initial: false };
}

export async function saveState(db, previous, data) {
  const marker = crypto.randomUUID();
  const statements = [db.prepare('UPDATE app_state SET revision = revision + 1, marker = ? WHERE id = 1 AND revision = ?')
    .bind(marker, previous.revision)];
  const names = new Set([...Object.keys(previous.data), ...Object.keys(data)]);
  for (const name of names) {
    if (!previous.initial && encode(previous.data[name]) === encode(data[name])) continue;
    statements.push(db.prepare('DELETE FROM app_chunks WHERE table_name = ? AND EXISTS (SELECT 1 FROM app_state WHERE id = 1 AND marker = ?)')
      .bind(name, marker));
    if (!(name in data)) continue;
    const value = encode(data[name]);
    for (let offset = 0, part = 0; offset < value.length; offset += 60000, part++) {
      statements.push(db.prepare('INSERT INTO app_chunks (table_name, part, payload) SELECT ?, ?, ? WHERE EXISTS (SELECT 1 FROM app_state WHERE id = 1 AND marker = ?)')
        .bind(name, part, value.slice(offset, offset + 60000), marker));
    }
  }
  const result = await db.batch(statements);
  return result[0].meta.changes === 1;
}

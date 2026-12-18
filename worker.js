importScripts('./vendor/sql-wasm.js');

let engine;

function rows(db, sql) {
  const result = db.exec(sql)[0];
  return result ? result.values : [];
}

function replay(db, history) {
  for (const entry of history) {
    if (!Number.isInteger(entry.reel_id) || !Number.isInteger(entry.channel_id)) {
      throw new Error('Vigane mänguseis.');
    }
    const match = rows(db, `SELECT minutes, quality, points FROM options
      WHERE reel_id = ${entry.reel_id} AND channel_id = ${entry.channel_id}`)[0];
    if (!match) throw new Error('Edastust ei saa mänguseisu taastada.');
    db.run('INSERT INTO transmissions VALUES (?, ?, ?, ?, ?)',
      [entry.reel_id, entry.channel_id, ...match]);
  }
}

function summary(db) {
  const [count, elapsed, points, genres] = rows(db, `
    SELECT COUNT(*), COALESCE(SUM(minutes), 0), COALESCE(SUM(points), 0),
      COUNT(DISTINCT CASE WHEN quality >= 65 THEN genre END)
    FROM transmissions JOIN reels USING (reel_id)
  `)[0];
  const options = db.exec('SELECT * FROM options')[0];
  const available = options ? options.values.map(row =>
    Object.fromEntries(options.columns.map((column, index) => [column, row[index]]))) : [];
  const logResult = db.exec(`SELECT t.reel_id, r.title, c.name AS channel, t.minutes, t.quality, t.points
    FROM transmissions t JOIN reels r USING (reel_id) JOIN channels c USING (channel_id)
    ORDER BY t.reel_id`)[0];
  const log = logResult ? logResult.values.map(row =>
    Object.fromEntries(logResult.columns.map((column, index) => [column, row[index]]))) : [];
  return { count, elapsed, points, genres, available, log };
}

self.onmessage = async ({ data }) => {
  let db;
  try {
    engine ??= await initSqlJs({ locateFile: file => './vendor/' + file });
    db = new engine.Database();
    db.run(data.seed);
    replay(db, data.history);
    if (data.action === 'summary') {
      self.postMessage({ summary: summary(db) });
      return;
    }
    if (!/^\s*(SELECT|WITH)\b/i.test(data.query)) {
      throw new Error('Kasuta SELECT- või WITH-päringut.');
    }
    const statements = db.iterateStatements(data.query);
    const statement = statements.next().value;
    if (!statement) throw new Error('Sisesta SQL-päring.');
    try {
      const columns = statement.getColumnNames();
      const values = [];
      while (values.length < 101 && statement.step()) values.push(statement.get());
      if (!statements.next().done) throw new Error('Käivita üks päring korraga.');
      self.postMessage({ columns, rows: values.slice(0, 100), truncated: values.length > 100 });
    } finally {
      statement.free();
      statements.return();
    }
  } catch (error) {
    self.postMessage({ error: error.message });
  } finally {
    db?.close();
  }
};





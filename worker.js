importScripts('./vendor/sql-wasm.js');
let engine;

function result(db, sql) {
  const statements = db.iterateStatements(sql);
  const statement = statements.next().value;
  if (!statement) throw new Error('Sisesta SQL-päring.');
  try {
    const columns = statement.getColumnNames();
    const rows = [];
    while (statement.step()) {
      if (rows.length >= 1000) throw new Error('Päring tagastas üle 1000 rea. Piira tulemust.');
      rows.push(statement.get());
    }
    if (!statements.next().done) throw new Error('Käivita üks käsk korraga.');
    return { columns, rows };
  } finally {
    statement.free();
    statements.return?.();
  }
}

function values(db, sql) {
  return db.exec(sql)[0]?.values ?? [];
}

function plan(db) {
  return values(db, 'SELECT reel_id, channel_id FROM transmissions ORDER BY reel_id');
}

function sources(db) {
  return JSON.stringify([
    values(db, 'SELECT * FROM reels ORDER BY reel_id'),
    values(db, 'SELECT * FROM channels ORDER BY channel_id'),
    values(db, 'SELECT type, name, sql FROM sqlite_master ORDER BY type, name')
  ]);
}

function summary(db) {
  const [count, minutes, points, genres] = values(db, `
    SELECT COUNT(*), COALESCE(SUM(minutes),0), COALESCE(SUM(points),0),
      COUNT(DISTINCT CASE WHEN quality >= 65 THEN genre END) FROM dispatches
  `)[0];
  const log = db.exec('SELECT * FROM dispatches ORDER BY reel_id')[0];
  return { count, minutes, points, genres, log: log ? log.values.map(row =>
    Object.fromEntries(log.columns.map((name, i) => [name, row[i]]))) : [] };
}

function validatePlan(db) {
  const [count, minutes, invalid] = values(db, `
    SELECT COUNT(*), COALESCE(SUM(minutes),0),
      COALESCE(SUM(CASE WHEN quality < 65 THEN 1 ELSE 0 END),0) FROM dispatches
  `)[0];
  if (count !== plan(db).length) throw new Error('Kõik salvestised ja ühendused peavad olemas olema.');
  if (count > 4 || minutes > 75 || invalid) throw new Error('Plaan ületab aja või kohtade piiri või sisaldab liiga mürarikast edastust.');
}

self.onmessage = async ({ data }) => {
  let db, expected;
  try {
    const { seed, tasks } = await import('./data.js');
    engine ??= await initSqlJs({ locateFile: file => './vendor/' + file });
    const stage = data.stage;
    if (!Number.isInteger(stage) || stage < 0 || stage > tasks.length) throw new Error('Vigane mänguseis.');
    db = new engine.Database();
    db.run(seed);
    for (let i = 3; i < stage; i++) db.run(tasks[i].reference);
    if (data.action === 'summary') {
      self.postMessage({ summary: summary(db) });
      return;
    }
    if (!/^\s*(SELECT|WITH|INSERT|UPDATE|DELETE)\b/i.test(data.query)) {
      throw new Error('Kasuta SELECT-, INSERT-, UPDATE- või DELETE-käsku.');
    }
    const beforeSources = sources(db);
    const beforePlan = JSON.stringify(plan(db));
    const task = tasks[stage];
    let target;
    if (task) {
      expected = new engine.Database();
      expected.run(seed);
      for (let i = 3; i < stage; i++) expected.run(tasks[i].reference);
      if (stage < 3) target = result(expected, task.reference).rows;
      else { expected.run(task.reference); target = plan(expected); }
    }
    const output = result(db, data.query);
    if (sources(db) !== beforeSources) throw new Error('Muuta saab ainult edastusplaani.');
    validatePlan(db);
    const afterPlan = JSON.stringify(plan(db));
    const changed = beforePlan !== afterPlan;
    const correct = Boolean(task) && (stage < 3
      ? !changed && JSON.stringify(output.rows) === JSON.stringify(target)
      : changed && afterPlan === JSON.stringify(target));
    self.postMessage({ ...output, changed, correct, summary: summary(db) });
  } catch (error) {
    self.postMessage({ error: error.message });
  } finally {
    db?.close();
    expected?.close();
  }
};

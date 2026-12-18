importScripts('./vendor/sql-wasm.js');

let database;

self.onmessage = async ({ data }) => {
  try {
    if (!database) {
      const SQL = await initSqlJs({ locateFile: file => './vendor/' + file });
      database = new SQL.Database();
      database.run(data.seed);
    }
    const statement = database.prepare(data.query);
    try {
      const columns = statement.getColumnNames();
      const rows = [];
      while (rows.length < 101 && statement.step()) rows.push(statement.get());
      self.postMessage({ columns, rows: rows.slice(0, 100), truncated: rows.length > 100 });
    } finally {
      statement.free();
      database.close();
      database = null;
    }
  } catch (error) {
    if (database) database.close();
    database = null;
    self.postMessage({ error: error.message });
  }
};


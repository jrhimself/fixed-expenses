// A stand-in for the Cloudflare D1 API on top of a node:sqlite database, so the route handler in
// functions/api/[[route]].js runs unchanged on the local server (server.js) and in the tests.
// It takes an open DatabaseSync and imports nothing itself: the Pages build never sees node:sqlite.

class D1Statement {
  constructor(db, sql, params = []) {
    this._db = db;
    this._sql = sql;
    this._params = params;
  }

  bind(...params) {
    return new D1Statement(this._db, this._sql, params);
  }

  async all() {
    return { results: this._db.prepare(this._sql).all(...this._params) };
  }

  async first() {
    return this._db.prepare(this._sql).get(...this._params) ?? null;
  }

  async run() {
    const info = this._db.prepare(this._sql).run(...this._params);
    return { meta: { last_row_id: Number(info.lastInsertRowid), changes: info.changes } };
  }

  _execSync() {
    return this._db.prepare(this._sql).run(...this._params);
  }
}

export class D1Database {
  constructor(db) {
    this._db = db;
  }

  prepare(sql) {
    return new D1Statement(this._db, sql);
  }

  async batch(statements) {
    this._db.exec('BEGIN');
    try {
      const results = statements.map(s => s._execSync());
      this._db.exec('COMMIT');
      return results;
    } catch (e) {
      this._db.exec('ROLLBACK');
      throw e;
    }
  }
}

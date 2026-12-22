/** Redis de mentira con las órdenes que usa api/juego.js. */
export function fakeRedis() {
  const db = new Map<string, any>();
  const run = (c: string[]): unknown => {
    const [op, k, ...a] = c;
    const h = () => { if (!db.has(k)) db.set(k, new Map()); return db.get(k) as Map<string, any>; };
    switch (op) {
      case 'INCR': db.set(k, (db.get(k) ?? 0) + 1); return db.get(k);
      case 'EXPIRE': return 1;
      case 'SET': db.set(k, a[0]); return 'OK';
      case 'GETDEL': { const v = db.get(k) ?? null; db.delete(k); return v; }
      case 'HINCRBY': h().set(a[0], Number(h().get(a[0]) ?? 0) + Number(a[1])); return h().get(a[0]);
      case 'HSET': h().set(a[0], a[1]); return 1;
      case 'HDEL': return h().delete(a[0]) ? 1 : 0;
      case 'ZSCORE': return h().has(a[0]) ? String(h().get(a[0])) : null;
      case 'HGETALL': return [...(db.get(k) ?? new Map())].flat().map(String);
      case 'ZADD': h().set(a[2], Math.max(h().get(a[2]) ?? 0, Number(a[1]))); return 1;
      case 'ZREM': return h().delete(a[0]) ? 1 : 0;
      case 'ZREVRANK': { const i = [...h()].sort((x, y) => y[1] - x[1]).findIndex(([n]) => n === a[0]); return i < 0 ? null : i; }
      case 'ZRANGE': return [...h()].sort((x, y) => y[1] - x[1]).slice(Number(a[0]), Number(a[1]) + 1).flatMap(([n, v]) => [n, String(v)]);
    }
    throw new Error(`orden sin simular: ${op}`);
  };
  return { db, run };
}

// Tabla de dificultad: distancia que alcanza cada tipo de jugador simulado. Uso: npm run balance
import { BOTS, sample } from './bots.ts';
console.log('jugador'.padEnd(20), 'p10'.padStart(6), 'p50'.padStart(6), 'p90'.padStart(6), 'max'.padStart(6), 't50(s)'.padStart(7));
for (const name of Object.keys(BOTS)) {
  const r = sample(name);
  console.log(name.padEnd(20), ...[r.p10, r.p50, r.p90, r.max].map((v) => v.toFixed(0).padStart(6)), r.t50.toFixed(1).padStart(7));
}

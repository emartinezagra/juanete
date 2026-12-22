import type { ItemKind } from './CarriedItems.ts';
import type { DropSkin, Hazard, HazardKind } from './HazardManager.ts';
import type { ObstacleKind } from './ObstacleManager.ts';

export const START = ['¡Voy bien, voy bien...!', '¡Despacio, que todavía tengo los puntos frescos!', '¡Mis pies no estaban preparados para esto!'];
export const DANGER = [
  '¡Bailando con mis amigos pierdo el control!', '¡Que no voy borracho, que es la operación!',
  '¡Que me voy, que me voy!', '¡Que alguien me traiga una silla!', '¡Por ahí no, que me da un tirón!',
  '¡Uy, uy, uy, UY!', '¡Los dientes no, que soy dentista!', '¡Agárrame, Mari Carmen!', '¡Me cago en la rehabilitación!', '¡Esto no me lo cubre el seguro!',
];
export const HIT: Record<Exclude<HazardKind, 'drop'> | DropSkin, string[]> = {
  pot: ['¡Los geranios, señora, los geranios!', '¡Vecina! ¡Que hay gente debajo!'],
  shoe: ['¡Mamá, que ya voy, que ya voy!', '¡La zapatilla no!'],
  ham: ['¡Me ha dado un jamón! ¡Un JAMÓN!', '¡Al menos que sea ibérico!'],
  ball: ['¡Niño! ¡Que te lo pincho!', '¡Falta, árbitro!'],
  pigeon: ['¡Fuera, bicho, que no soy una estatua!', '¡Que me picotea el flequillo!'],
  gust: ['¡Que me vuelo, que me vuelo!', '¡Mi bata! ¡Que hace vela!'],
};
export const hazardKey = (h: Hazard) => (h.kind === 'drop' ? h.skin : h.kind);
export const SHOUTS = ['¡UY-UY-UY-UY-UY!', '¡BEEEEEE!', '¡HIP! ¡Perdón!', '¡AAAH-iiiii-OOOH!', '¡Yodel-iii-JUUU!', '¡Mamáááá!', '¡iiiIIIIIH!', '¡Ay! ¡Ay! ¡AY!', '¡Uoooo-OOO-oooh!', '¡Ji, ji... AY!'];
export const MISS = ['¡Por los pelos! Y tengo muchos.', '¡Ja! ¡Has fallado, Puri!', '¡Reflejos de gacela coja!'];
export const SAVED = ['¡Esto con un Invisalign se arregla!', '¡Controlado! Todo controlado.', '¡Si es que soy un gimnasta!', '¡Ha sido aposta!', '¡Olé mis pies!'];
export const IDLE = [
  'Cuando Gabino vino al mundo...', 'Esto con un Invisalign se arregla.',
  'Bailando con mis amigos pierdo el control...', '¡No pienso pagar, pagar por entrar en tu mierda de bar!',
  '¿Cómo que con vendas no se entra? ¡Si van a juego con la bata!', 'Yo no ando raro. Es que llevo el ritmo por dentro.',
  'Una copa y me voy. Bueno, me caigo.', 'En mis tiempos yo cerraba las discotecas. Ahora, ni la puerta.',
  '¡No siento las piernas! Bueno, un poco sí.', 'El médico dijo reposo. Pero no dijo cuánto.', '¿Falta mucho para el bar?',
  'Yo de muelas sé mucho. De pies, poco.', '¿Y si paso la consulta a videollamada?', 'Un pasito... y otro pasito...', 'Esto con unas pantuflas no pasaba.', 'Total, solo son veinte puntos por pie.',
];
export const TRIP: Record<ObstacleKind, string[]> = {
  pothole: ['¡Este bache lleva aquí desde el 92!', '¡Ay, el dedo gordo!'],
  tile: ['¡La baldosa, la madre que la...!', '¡Señor alcalde, por favor!'],
  curb: ['¡¿Quién ha puesto esto aquí?!', '¡Mis puntos!'],
  bump: ['¡Raíces! ¡Hasta los árboles me odian!', '¡Ay, ay, ay!'],
  banana: ['¡¿Un plátano?! ¿En serio?', '¡De Canarias tenía que ser!'],
};
export const ITEM: Record<ItemKind, string[]> = {
  bag: ['¡Ya que sales, trae la compra, dice!'],
  bread: ['¡Que no se me parta el pan!'],
  bottle: ['¡¿En la cabeza?! ¿Pero quién...?'],
  eggs: ['¡Como se rompa uno, me matan!'],
  oranges: ['¡Zumo no sé, pero mareo...!'],
  twobags: ['¡Un solo viaje, por orgullo!'],
};

const FALL = [
  'Juanete ha durado menos que un yogur fuera de la nevera.',
  'La Seguridad Social acaba de recibir una notificación.',
  'El traumatólogo no está contento.',
  '¡Se acabó! Juanete vuelve a rehabilitación.',
  'La vecina del tercero lo ha grabado todo.',
  'Se ha dejado los piños. Menos mal que es dentista.',
  'Consulta cerrada: el dentista está en el suelo.',
  'El suelo estaba ahí. Lo ha confirmado con la cara.',
];
const FALL_SHORT = [
  'Hay gente que tarda más en atarse los zapatos.',
  'Ha llegado más lejos la camilla.',
  'Juanete ha durado menos que un yogur fuera de la nevera.',
];
const FALL_LONG = [
  'Récord de distancia... para alguien con los pies recién estrenados.',
  'El cirujano quiere una foto firmada.',
  'Ya puede ir andando a la próxima revisión.',
];
const FALL_TRIP: Record<ObstacleKind, string> = {
  pothole: 'El bache 1, Juanete 0. El Ayuntamiento no hará declaraciones.',
  tile: 'Una baldosa suelta. La de toda la vida. La de tu calle.',
  curb: 'Un escalón de diez centímetros. Diez.',
  bump: 'Derrotado por un árbol que ni se ha movido.',
  banana: 'Un plátano. En pleno siglo XXI. Un plátano.',
};
const FALL_ITEM: Record<ItemKind, string> = {
  bag: 'La compra ha sobrevivido. Juanete, no.',
  bread: 'El pan, crujiente. Juanete, también.',
  bottle: 'La botella iba bien. El de debajo, regular.',
  eggs: 'Esta noche, tortilla.',
  oranges: 'Zumo de naranja con pulpa de Juanete.',
  twobags: 'Dos bolsas, un viaje, cero dignidad.',
};

const FALL_HAZARD: Record<keyof typeof HIT, string> = {
  pot: 'Tenía que ser geranio. La vecina pide que le devuelvan la maceta.',
  shoe: 'Zapatillazo desde el tercero. Puntería de madre.',
  ham: 'Abatido por un jamón. Hay formas peores de irse.',
  ball: 'Gol. Por toda la escuadra de Juanete.',
  pigeon: 'La paloma está bien. Gracias por preguntar.',
  gust: 'Se lo ha llevado el viento. Y no es una película.',
};

/** Comentario de la caída: primero la causa concreta y, si no hay, algo según la distancia. */
export function fallComment(o: { meters: number; trip: ObstacleKind | null; hazard: Hazard | null; item: ItemKind | null; rnd: number }): string {
  const pick = (a: string[]) => a[Math.floor(o.rnd * a.length) % a.length];
  if (o.hazard) return FALL_HAZARD[hazardKey(o.hazard)];
  if (o.trip) return FALL_TRIP[o.trip];
  if (o.item && o.rnd < 0.7) return FALL_ITEM[o.item];
  if (o.meters < 12) return pick(FALL_SHORT);
  if (o.meters >= 100) return pick(FALL_LONG);
  return pick(FALL);
}

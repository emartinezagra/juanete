import type { Scene } from './StageManager.ts';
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
  beer: ['¡Eh, que esa ronda no la pago!', '¡Y encima sin alcohol!'],
  guitar: ['¡El solo era sin guitarrazo!', '¡Buah, temazo!'],
  tooth: ['¡Me ha mordido el cráneo!', '¡Esa muela tiene caries!'],
  brush: ['¡Tres veces al día, pero no así!', '¡Cepillado capilar!'],
  turkey: ['¡El pavo! ¡Y con relleno!', '¡Suegra, esa puntería!'],
  turron: ['¡Del duro! ¡Tenía que ser del duro!', '¡Adiós, muelas! Bueno, tengo cita.'],
  cheese: ['¡Un queso! ¡Y curado!', '¡Me han quesificado!'],
  melon: ['¡Melón va! ¡Melón fue!', '¡Pues ha salido bueno!'],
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

/** Lo que dice mientras pasea por cada escenario. */
export const SCENE_IDLE: Record<Scene, string[]> = {
  street: IDLE,
  bar: ['¡No pienso pagar, pagar por entrar en tu mierda de bar!', 'Bailando con mis amigos pierdo el control...', 'Aquí el que anda recto soy yo.', 'Una copa y me voy. Bueno, me caigo.', 'Paco, ponme una silla. Para beber no: para sentarme.'],
  concert: ['¡Esta me la sé! ¡La, la, laaa!', 'Yo no salto. Yo es que tropiezo con ritmo.', '¡Otra, otra! ¡Otra operación no!', '¿Hay pogo? Que alguien pare el pogo.', 'Bailando con mis amigos pierdo el control...'],
  clinic: ['Esto con un Invisalign se arregla.', '¡Abra la boca! Perdón, es la costumbre.', 'Llego tarde a mi propia consulta.', '¿Quién ha pedido hora para los pies?', 'Cuando Gabino vino al mundo...'],
  xmas: ['Cuñado, no me toques los puntos.', '«Eso te lo operaba yo más barato», dice.', '¿Quién ha sentado a Gabino con los niños?', 'Yo solo venía por el turrón.', 'Que sí, cuñado, que por la nacional se tarda menos.', '¡Feliz Navidad! ¡Y feliz traumatología!'],
  village: ['¿Y tú de quién eres? ¡Del dentista!', 'Cuando Gabino vino al mundo... aquí ya había cuestas.', 'Esa cabra me está mirando los pies.', 'Aquí me conocen todos. Por las caídas.', 'La abuela dice que esto se cura con ajo.'],
};
/** Tropiezos de cada escenario (los de la calle están en TRIP). */
export const SCENE_TRIP: Record<Exclude<Scene, 'street'>, Record<ObstacleKind, string[]>> = {
  bar: { pothole: ['¡Perdone, caballero! Siga durmiendo.'], tile: ['¡Qué desperdicio de cerveza!'], curb: ['¡El taburete también va pedo!'], bump: ['¡Paco, recoge los cascos!'], banana: ['¡Estas gambas están vivas!'] },
  concert: { pothole: ['¡He desenchufado al bajista!'], tile: ['¡Doce euros de cubata al suelo!'], curb: ['¡SUBE EL... AY!'], bump: ['¡Señorita, que el cantante está allí!'], banana: ['¡He pisado una púa! ¡En los puntos!'] },
  clinic: { pothole: ['¡Me ha mordido la dentadura de don Julián!'], tile: ['¡Con flúor y con mala leche!'], curb: ['¡Mi maletín! ¡Mis alicates!'], bump: ['¡El aspirador de babas, no!'], banana: ['¡Enjuáguese! ¡Digo, socorro!'] },
  xmas: { pothole: ['¡Niño, recoge el tren!'], tile: ['¡El cava bueno no!'], curb: ['¡Espero que fuera frágil!'], bump: ['¡Me he enchufado al árbol!'], banana: ['¡A precio de oro, y yo pisándolos!'] },
  village: { pothole: ['¡Dicen que da suerte! ¡Qué asco!'], tile: ['¡Adoquín! ¡Se lo digo a la piedra!'], curb: ['¡Con paja y todo!'], bump: ['¡Perdone usted, señora gallina!'], banana: ['¡Ni en las fiestas patronales!'] },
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
const FALL_SCENE: Record<Exclude<Scene, 'street'>, Record<ObstacleKind, string>> = {
  bar: { pothole: 'Ahora hay dos durmiendo en el suelo del bar.', tile: 'Resbalón con espuma. Bien tirada, eso sí.', curb: 'Derrotado por un taburete que ya estaba en el suelo.', bump: 'Pleno de botellas. Lástima que no sea una bolera.', banana: 'Una de gambas y una de Juanete, para compartir.' },
  concert: { pothole: 'Se ha ido la luz del concierto. Adivina quién ha sido.', tile: 'Doce euros de cubata y otros doce de tintorería.', curb: 'Ha caído a 120 decibelios.', bump: 'Dos desmayados. Uno por el cantante.', banana: 'Una púa. El rock ha muerto, y Juanete casi.' },
  clinic: { pothole: 'Mordido por una dentadura sin dueño. En su propia clínica.', tile: 'Aliento fresco, dignidad cero.', curb: 'Tropezó con su propio maletín. Profesional hasta el final.', bump: 'La manguera sigue en paradero desconocido.', banana: 'Se ha enjuagado entero.' },
  xmas: { pothole: 'Atropellado por un tren. De juguete.', tile: 'Brindis en horizontal.', curb: 'El regalo era para él: unas muletas.', bump: 'Encendido como un árbol. Todos han aplaudido.', banana: 'Ha pisado los langostinos. La familia no se lo perdona.' },
  village: { pothole: 'Dicen que da suerte. No ha sido el caso.', tile: 'El adoquín lleva ahí desde los romanos.', curb: 'Encontrado en un pajar. Más fácil que la aguja.', bump: 'La gallina está bien y pide disculpas por escrito.', banana: 'Sandía abierta, Juanete cerrado por reformas.' },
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
  beer: 'Una caña en la cabeza. La casa invita a hielo.',
  guitar: 'El guitarrista ha roto la guitarra. Contra quien no debía.',
  tooth: 'Noqueado por una muela del juicio. Del suyo, ninguno.',
  brush: 'Cepillado y listo para dormir.',
  turkey: 'El pavo ha volado más que él.',
  turron: 'Turrón del duro. Hoy también abre la clínica.',
  cheese: 'Tumbado por un queso. Curado, él todavía no.',
  melon: 'Un melonazo. Y encima salió pepino.',
  gust: 'Se lo ha llevado el viento. Y no es una película.',
};

/** Comentario de la caída: primero la causa concreta y, si no hay, algo según la distancia. */
export function fallComment(o: { meters: number; trip: ObstacleKind | null; scene: Scene; hazard: Hazard | null; item: ItemKind | null; rnd: number }): string {
  const pick = (a: string[]) => a[Math.floor(o.rnd * a.length) % a.length];
  if (o.hazard) return FALL_HAZARD[hazardKey(o.hazard)];
  if (o.trip) return o.scene === 'street' ? FALL_TRIP[o.trip] : FALL_SCENE[o.scene][o.trip];
  if (o.item && o.rnd < 0.7) return FALL_ITEM[o.item];
  if (o.meters < 12) return pick(FALL_SHORT);
  if (o.meters >= 100) return pick(FALL_LONG);
  return pick(FALL);
}

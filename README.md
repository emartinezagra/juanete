# JUANETE: ¡No te me caigas!

Juanete, dentista, acaba de operarse los pies y ha decidido salir a andar. Juego web de equilibrio para móvil,
100 % estático: sin backend, sin cuentas y sin cookies.

## Ejecutar

```bash
npm install
npm run dev        # desarrollo; muestra también la dirección para abrirlo desde el móvil en la misma wifi
npm run build      # genera dist/
npm run preview    # sirve dist/
```

Controles: mantener pulsado el lado contrario al que se cae. Teclado: ← → o A/D; Espacio para empezar.

## Publicar

`dist/` se sube tal cual a cualquier hosting estático con HTTPS (Netlify, Cloudflare Pages, Vercel, GitHub Pages, un FTP).
Las rutas son relativas, así que también funciona en una subcarpeta.

En Vercel no hay que configurar nada: detecta Vite y usa el dominio de producción. En otros sitios, compila indicando
la dirección final, que WhatsApp necesita para enseñar la miniatura:

```bash
SITE_URL=https://tudominio.com/ npm run build
```

Los enlaces de reto usan la dirección real de la página. WhatsApp solo hace pulsables las direcciones públicas: con
`localhost`, una IP de casa o el archivo suelto saldrán como texto (el juego lo avisa). Si compilas con `SITE_URL`,
también las pruebas en local compartirán ya el enlace público.

## Escenarios

Se empieza en la calle y a los 25 m, y después cada 50, se cruza una puerta a otro sitio (bar, concierto, clínica dental, cena de Navidad o pueblo, al azar y sin repetir
seguido). Cada nivel es más rápido y más inestable. La duración y los textos están en `src/StageManager.ts`; los nombres de
los obstáculos, en `src/ObstacleManager.ts`; las frases de cada sitio, en `src/phrases.ts` (`SCENE_IDLE`, `SCENE_TRIP`, `FALL_SCENE`).

## Contador, ranking y nombres

- **Retos con nombre y ranking del grupo:** viajan en el propio enlace (`?challenge=127&de=Gabino&r=Gabino.127_Ana.90`). No necesitan servidor.
- **Contador de visitas y ranking mundial:** función de Vercel en `api/juego.js` con Redis. Para activarla:
  1. En el proyecto de Vercel, *Storage* → *Create Database* → *Upstash for Redis* (plan gratuito) → conectar al proyecto.
  2. *Settings* → *Environment Variables* → `CLAVE_PANEL` con una contraseña de 8 caracteres o más.
  3. *Deployments* → último → *Redeploy*.
  4. Panel privado: `https://TU-PROYECTO.vercel.app/api/juego?panel=TU_CLAVE` (visitas, partidas y borrar nombres del ranking).
- Para que la copia de GitHub Pages cuente también, crear la variable de repositorio `API_URL` con `https://TU-PROYECTO.vercel.app/api/juego`.
- Cada nombre es un jugador, juegue desde donde juegue (sin contraseña: quien escribe «Gabino» juega como Gabino). Las marcas hechas sin conexión se suben solas, hasta 300 m.
- No se guardan IP ni datos personales: solo totales y, si el jugador lo escribe, su nombre con su mejor marca.

## Música

La polca de circo es original y se sintetiza en directo (`src/MusicPlayer.ts`). Para usar una pista propia, guárdala como
`public/musica.mp3` y vuelve a compilar: la sustituye y suena en bucle.

## Pruebas

```bash
npm test           # física, dificultad, puntuación, retos y mensajes (Node 24 o superior)
npm run balance    # tabla de metros que alcanza cada tipo de jugador simulado
npx playwright install --with-deps chromium && npm run test:e2e   # partidas en móvil emulado
npm run assets     # regenera og.jpg e iconos a partir del propio juego (tras npm run build)
npm run single     # juanete-prueba.html, todo en un archivo (tras npm run build)
```

`?debug` en la URL expone `window.juanete` para las pruebas.

## Arquitectura (`src/`)

| Módulo | Qué hace |
|---|---|
| `GameEngine` | Bucle, estados, cámara y conexión entre módulos |
| `World` | Simulación completa y determinista a 120 Hz, sin DOM |
| `PhysicsController` | Péndulo invertido que camina: gravedad, apoyo, músculo, inercia, caída |
| `DifficultyManager` | La curva de dificultad según los metros. **Aquí se ajusta casi todo** |
| `Terrain` / `ObstacleManager` | Cuestas y curvas / baches, baldosas, escalones, raíces y plátanos |
| `HazardManager` / `hazardArt` | Sustos: macetas, zapatillas, jamones, balones, palomas y viento / su dibujo |
| `StageManager` / `sceneArt` | Orden de escenarios y suma de metros / fondos, gente y obstáculos de cada uno |
| `CarriedItems` | Objetos con masa y péndulo propios que tiran del cuerpo |
| `AnimationController` / `JuaneteCharacter` | Convierte la física en pose / la dibuja |
| `Scenery`, `Particles`, `itemArt`, `draw` | Dibujo vectorial |
| `ScoreManager` / `ChallengeManager` | Récord local / reto en la URL y mensajes de WhatsApp |
| `AudioManager` | Efectos de sonido; la música está en `MusicPlayer` |
| `InputController` / `UIController` | Toques y teclado / pantallas |
| `phrases` | Todas las frases de Juanete y los comentarios de las caídas |

**Por qué no Phaser:** la física es propia y todo el dibujo es vectorial, así que solo aportaría el bucle a cambio de
multiplicar la descarga. Con Canvas 2D el JavaScript ocupa unos 25 KB comprimidos y abre enseguida desde WhatsApp.

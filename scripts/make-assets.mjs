// Genera la miniatura de WhatsApp y los iconos a partir del propio juego. Uso: npm run build && npm run assets
import { chromium } from 'playwright';
import { preview } from 'vite';
const srv = await preview({ preview: { port: 4197 }, logLevel: 'error' });
const b = await chromium.launch();
async function scene(w, h, cfg, css, html, path, type) {
  const pg = await b.newPage({ viewport: { width: w, height: h } });
  await pg.goto('http://localhost:4197/?debug=1');
  await pg.addStyleTag({ content: `#app{max-width:none!important;border:0!important} section,#btn-mute{display:none!important} ${css}` });
  await pg.evaluate(({ cfg, html }) => {
    document.getElementById('app').insertAdjacentHTML('beforeend', html);
    juanete.resize();
    const s = juanete.scenery;
    Object.assign(s, cfg.s);
    s.buildSprites(1, true);
    setInterval(() => { const p = juanete.world.physics; p.theta = cfg.theta; p.omega = 0; p.hopY = 0; }, 3);
  }, { cfg, html });
  await pg.waitForTimeout(cfg.wait ?? 900);
  await pg.screenshot({ path, type, ...(type === 'jpeg' ? { quality: 84 } : {}) });
  await pg.close();
}
await scene(1200, 630, { theta: 0.8, wait: 620, s: { ppm: 280, baseY: 570, groundY: 570, anchorX: 765 } },
  '.t{position:absolute;left:44px;top:92px;text-align:center}.t .logo{font-size:138px}.t .logo-sub{font-size:46px;margin-top:22px}.t p{margin:34px auto 0;font-size:33px!important;max-width:560px!important}',
  '<div class="t"><h1 style="margin:0"><span class="logo">JUANETE</span><span class="logo-sub">¡No te me caigas!</span></h1><p class="caption">¿Cuántos metros aguanta contigo?</p></div>', 'public/og.jpg', 'jpeg');
for (const n of [512, 192]) await scene(n, n, { theta: 0.3, s: { ppm: n * 1.08, baseY: n * 2.24, groundY: n * 2.24, anchorX: n * -0.12 } }, '', '', `public/icon-${n}.png`, 'png');
await b.close(); await srv.close(); process.exit(0);

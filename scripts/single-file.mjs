// Empaqueta dist/ en un único HTML para probarlo sin servidor. Uso: npm run build && npm run single
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const A = 'dist/assets/';
const files = readdirSync(A);
let css = readFileSync(A + files.find((f) => f.endsWith('.css')), 'utf8');
css = css.replace(/url\(([^)]+?\.(woff2?))\)/g, (_, u, ext) => `url(data:font/${ext};base64,${readFileSync(A + u.split('/').pop()).toString('base64')})`);
css = css.replace(/url\(([^)]+?\.svg)\)/g, (_, u) => `url(data:image/svg+xml;base64,${readFileSync(A + u.split('/').pop()).toString('base64')})`);
const js = readFileSync(A + files.find((f) => f.endsWith('.js')), 'utf8').replaceAll('</script', '<\\/script');
let html = readFileSync('dist/index.html', 'utf8');
html = html.replace(/<script type="module"[^>]*><\/script>/, '').replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${css}</style>`).replace(/<link rel="(icon|apple-touch-icon|manifest)"[^>]*>/g, '');
html = html.replace('</body>', () => `<script type="module">${js}</script></body>`);
writeFileSync('juanete-prueba.html', html);
console.log('juanete-prueba.html', Math.round(html.length / 1024), 'KB');

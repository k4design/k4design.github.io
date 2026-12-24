import { build } from 'esbuild'; import fs from 'fs';
await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', outfile: 'app.js', legalComments: 'none', loader: { '.jpg': 'dataurl' } });
const f = n => fs.readFileSync(`fonts/${n}.woff2`).toString('base64');
const css = `@font-face{font-family:Shrikhand;src:url(data:font/woff2;base64,${f('shrikhand')}) format('woff2');font-display:block}\n@font-face{font-family:Overpass;font-weight:400 900;src:url(data:font/woff2;base64,${f('overpass')}) format('woff2');font-display:block}\n`;
fs.writeFileSync('fonts.css', css); console.log('built', (fs.statSync('app.js').size / 1024 | 0) + ' KB');

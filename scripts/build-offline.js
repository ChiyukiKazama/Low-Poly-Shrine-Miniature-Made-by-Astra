import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { build } from 'vite';

// Reuse the source entry, without the split vendor chunks used by the website.
// An inline classic script can run directly from file:// without any requests.
const { output }=await build({
  configFile:false,
  publicDir:false,
  build:{
    write:false,
    cssCodeSplit:false,
    rollupOptions:{input:'src/main.js',output:{format:'iife',inlineDynamicImports:true}},
  },
});
const code=output.find(file=>file.type==='chunk'&&file.isEntry).code;
const css=output.find(file=>file.type==='asset'&&file.fileName.endsWith('.css')).source;
const [template,icon,license]=await Promise.all([
  readFile('index.html','utf8'),readFile('public/sakura.svg','base64'),readFile('node_modules/three/LICENSE','utf8'),
]);
const html=template
  .replace('href="/sakura.svg"',`href="data:image/svg+xml;base64,${icon}"`)
  .replace('</head>',()=>`<style>${css}</style>\n  </head>`)
  .replace('<script type="module" src="/src/main.js"></script>',()=>
    `<script>\n/*! ${license} */\n${code.replace(/<\/script/gi,'<\\/script')}\n</script>`);
if(html.includes('src="/src/')||!html.includes(code.slice(0,64)))throw Error('Missing inline entry');
await mkdir('dist',{recursive:true});
await writeFile('dist/Narukami.html',html);
console.log('Standalone garden saved to dist/Narukami.html');

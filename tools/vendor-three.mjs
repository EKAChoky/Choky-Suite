// v4.9: copia three.js (MIT) a vendor/three.js como script normal (window.THREE), sin módulos ni internet,
// más RoomEnvironment (reflejos) y la licencia. Uso: node tools/vendor-three.mjs (después de npm install three@0.170.0)
import fs from 'fs';
const src = fs.readFileSync('node_modules/three/build/three.module.min.js', 'utf8');
const m = /export\{([^}]*)\};?\s*$/.exec(src); if (!m) throw new Error('vendor-three: no encuentro el export final');
const pairs = m[1].split(',').map(s => s.trim()).filter(Boolean).map(s => { const [a, b] = s.split(/\s+as\s+/); return `${b || a}:${a}`; });
let room = fs.readFileSync('node_modules/three/examples/jsm/environments/RoomEnvironment.js', 'utf8').replace(/import\s*\{[\s\S]*?\}\s*from\s*'three';/, '').replace(/export\s*\{[^}]*\};?/, '');
const out = `/* three.js r170 — MIT License — Copyright © 2010-2024 three.js authors — https://threejs.org (copiado por tools/vendor-three.mjs) */\n` +
  `window.THREE=(function(){\n${src.slice(0, m.index)}\nreturn {${pairs.join(',')}};})();\n` +
  `(function(){const {BackSide,BoxGeometry,Mesh,MeshBasicMaterial,MeshStandardMaterial,PointLight,Scene}=THREE;\n${room}\nTHREE.RoomEnvironment=RoomEnvironment;})();\n`;
fs.writeFileSync('vendor/three.js', out); fs.copyFileSync('node_modules/three/LICENSE', 'vendor/three-LICENSE.txt');
console.log('OK vendor/three.js', (out.length / 1024).toFixed(0) + ' KB');

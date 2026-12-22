import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { quantize, resample, prune, dedup } from '@gltf-transform/functions'; import fs from 'fs';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const I = '../alpha-z-work/out/', O = 'public/a/m/';
for (const d of ['char', 'prop']) for (const f of fs.readdirSync(I + d).filter(f => f.endsWith('.glb'))) {
  const doc = await io.read(I + d + '/' + f); const names = [];
  if (f === 'anims.glb') { for (const a of doc.getRoot().listAnimations()) { names.push(a.getName()); for (const c of a.listChannels()) { const p = c.getTargetPath(), n = c.getTargetNode()?.getName(); if (p === 'scale' || (p === 'translation' && n !== 'Bip01 Pelvis')) { const s = c.getSampler(); c.dispose(); s?.dispose(); } } } await doc.transform(resample(), prune({ keepLeaves: true }), dedup()); }
  else await doc.transform(prune({ keepLeaves: true }), dedup(), quantize({ pattern: /^(NORMAL|TEXCOORD_0|WEIGHTS_0)$/, quantizeTexcoord: 14, quantizeNormal: 10 }));
  await io.write(O + f, doc); if (names.length) console.log(names.join(' ')); if (d === 'char') console.log(f, fs.statSync(O + f).size, doc.getRoot().listNodes().filter(n => n.getMesh()).map(n => n.getName()), doc.getRoot().listNodes().length); }

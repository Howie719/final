const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const files=['board.jpg','escape-banner.jpg','escape-horror-bg.jpg',...['urban','pool','retro','y2k','cyber'].map(x=>'cards/'+x+'.jpg'),...['adventurer','prospector','locksmith','clown','back'].map(x=>'roles/'+x+'.jpg'),...['urban','pool','retro','y2k','cyber'].map(x=>'models/'+x+'.glb'),'models/model-viewer.min.js'];
const init='renderDrawCards();resetIntro();';
const script=read('src/game.js').replace(init,read('src/refined-ui.js')+'\n'+init+'\n'+read('src/language-ui.js')+'\n'+read('src/horror-ui.js')+'\n'+read('src/atmosphere.js')+'\n'+read('src/card-tilt.js'));
new vm.Script(script);
const base=read('src/page.html').replace('/*__STYLES__*/',['base','refined-ui','horror-ui','atmosphere','card-tilt'].map(name=>read('src/'+name+'.css')).join('\n')).replace('/*__GAME_SCRIPT__*/',script);
let linked=base,offline=base;const assets=[];
for(const file of files){const bytes=fs.readFileSync(path.join(root,'assets/runtime',file)),mime=file.endsWith('.jpg')?'image/jpeg':file.endsWith('.glb')?'model/gltf-binary':'text/javascript';if(!base.includes(file))throw Error('Unused asset: '+file);linked=linked.split(file).join('../assets/runtime/'+file);offline=offline.split(file).join('data:'+mime+';base64,'+bytes.toString('base64'));assets.push({path:'assets/runtime/'+file,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')});}
const license=read('assets/runtime/models/model-viewer-LICENSE.txt');
offline=offline.replace('</head>','<!-- Bundled offline edition. Original artwork, layout and game logic preserved. model-viewer license:\n'+license.replace(/-->/g,'-- >')+'\n-->\n</head>');
fs.mkdirSync(path.join(root,'dist'),{recursive:true});fs.writeFileSync(path.join(root,'dist/index.html'),linked);fs.writeFileSync(path.join(root,'dist/offline.html'),offline);
fs.writeFileSync(path.join(root,'docs/runtime-assets.json'),JSON.stringify(assets,null,2));
console.log(JSON.stringify({linked:'dist/index.html',offline:'dist/offline.html',bytes:Buffer.byteLength(offline),assets:assets.length,sha256:crypto.createHash('sha256').update(offline).digest('hex')}));


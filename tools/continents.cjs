// Refait les contours des continents de content/quiz/cartes.js (Natural Earth, domaine public), coupés à l'Oural.
// Hors du jeu : npm i world-atlas@2.0.2 topojson-client world-countries mapshaper dans un dossier à part, puis
// MODULES=ce-dossier OUT=continents.js node tools/continents.cjs
const M=require('path').resolve(process.env.MODULES??'.');
const R=require('module').createRequire(M+'/');const fs=require('fs');const topo=require(M+'/node_modules/world-atlas/countries-50m.json');
const tj=R('topojson-client');const wc=JSON.parse(fs.readFileSync(M+'/node_modules/world-countries/countries.json'));const ms=R('mapshaper');
const by={};for(const c of wc){const s=c.subregion;let k={Africa:'afrique',Europe:'europe',Asia:'asie',Oceania:'oceanie',Antarctic:'antarctique'}[c.region];if(c.region==='Americas')k=s==='South America'?'ameriqueSud':'ameriqueNord';by[c.ccn3]=k}
Object.assign(by,{'196':'asie','010':'antarctique','260':null,'239':null,'334':null,'074':null,'654':'afrique'});
// Une frontière qui passe le 180e méridien saute de 180 à -180 : on la déplie. L'Antarctique fait le tour du pôle : on la ferme en bas.
const deplie=r=>{r=r.filter(p=>p[1]>-89);if(r.length<4)return [];const q=[[...r[0]]];for(let i=1;i<r.length;i++){let x=r[i][0];const l=q[i-1][0];while(x-l>180)x-=360;while(x-l<-180)x+=360;q.push([x,r[i][1]])}
 const a=q[0],b=q.at(-1);if(Math.abs(a[0]-b[0])>300){q.push([b[0],-90],[a[0],-90],[...a])}return q};
const out=[];const miss=new Set;
for(const f of tj.feature(topo,topo.objects.countries).features){
 const id=f.id;let base=by[id];const n=f.properties.name;
 if(!base)base={Kosovo:'europe',Somaliland:'afrique','N. Cyprus':'asie','Siachen Glacier':'asie'}[n];if(!base){miss.add(n);continue}
 const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
 for(const raw of polys){const p=raw.map(deplie).filter(x=>x.length);if(!p.length)continue;let x=0,y=0;for(const q of p[0]){x+=q[0];y+=q[1]}x/=p[0].length;y/=p[0].length;let k=base;
  if(['250','528','578','620','724','826'].includes(id)){ // territoires loin de l'Europe
   if(y<13&&x<-50&&x>-56)k='ameriqueSud';else if(x<-50)k='ameriqueNord';else if(y<30&&x>40)k='afrique';else if(y<37&&x<-10)k='afrique';}
  if(id==='840'&&y<25&&x<-150)k='oceanie';
  if(id==='360'&&x>134&&y<0)k='oceanie'; // Nouvelle-Guinée : l'île entière est en Océanie
  if((id==='643'||id==='398'))k='coupe';
  out.push({type:'Feature',properties:{k},geometry:{type:'Polygon',coordinates:p}})}}
console.log('ignorés',[...miss].join());
// Limite Europe/Asie : mer de Kara, crête de l'Oural, fleuve Oural, mer Caspienne, puis frontière russe du Caucase
const cut=[[10,90],[72,90],[72,77],[69,75.2],[63,73.5],[63,70.5],[64.9,69.3],[66.2,67.8],[65,66],[61,64.6],[59.4,62],[59.3,60],[58.9,58],[59.5,56],[59,54],[58.9,52.5],[58.6,51.2],[56.5,51.1],[55,51.7],[53,51.5],[51.4,51.1],[51.7,49.5],[51.6,48],[51.9,46.8],[50,44],[49,41.3],[46,41],[38,42],[10,42],[10,90]];
const fc=a=>JSON.stringify({type:'FeatureCollection',features:a});
const inp={'tout.json':fc(out.filter(f=>f.properties.k!=='coupe')),'coupe.json':fc(out.filter(f=>f.properties.k==='coupe')),'eu.json':fc([{type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[cut]}}])};
(async()=>{
 const a=await ms.applyCommands(`-i coupe.json -clip eu.json -each 'k="europe"' -o a.json format=geojson`,{...inp});
 const b=await ms.applyCommands(`-i coupe.json -erase eu.json -each 'k="asie"' -o b.json format=geojson`,{...inp});
 const all=[...JSON.parse(inp['tout.json']).features,...JSON.parse(a['a.json']).features,...JSON.parse(b['b.json']).features];
 const back=JSON.parse(JSON.stringify(all));const bk=c=>typeof c[0]==='number'?[c[0]-360,c[1]]:c.map(bk);for(const f of back)f.geometry.coordinates=bk(f.geometry.coordinates);
 const move=JSON.parse(JSON.stringify(all));const sh=c=>typeof c[0]==='number'?[c[0]+360,c[1]]:c.map(sh);for(const f of move)f.geometry.coordinates=sh(f.geometry.coordinates);
 const pct=process.argv[2]||'7%',isl=process.argv[3]||'1.3';
 const o=await ms.applyCommands(`-i m.json -clip bbox=-169.5,-85,190,84 -snap -dissolve k -simplify weighted ${pct} keep-shapes -clean -filter-islands min-area=${isl} -explode -o o.json format=geojson precision=0.1`,{'m.json':fc([...all,...move,...back])});
 const g={};for(const f of JSON.parse(o['o.json']).features){if(!f.geometry)continue;(g[f.properties.k]??=[]).push(f.geometry.coordinates[0].map(p=>p.map(v=>+v.toFixed(1)).join(',')).join(' '))}
 for(const k in g)g[k].sort((a,b)=>b.length-a.length);
 const s='export const CONTINENTS = {\n'+['oceanie','afrique','ameriqueNord','asie','ameriqueSud','europe','antarctique'].map(k=>`  ${k}: [${g[k].map(x=>`'${x}'`).join(',\n    ')}],`).join('\n')+'\n};\n';
 fs.writeFileSync(process.env.OUT??'continents.js',s);console.log(s.length,Object.entries(g).map(([k,v])=>k+':'+v.length).join(' '));
})();

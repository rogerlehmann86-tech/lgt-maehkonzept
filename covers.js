const catalog=[
 {id:'sport',name:'Fussballplatz · 580 EPOS',kategorie:'Sportplatz',quelle:'Symbolbild: Garten Hohmann',bild:cover},
 {id:'garden',name:'Privatgarten · NERA',kategorie:'Privatgarten',quelle:'Symbolbild: Robotic Mowing Australia',bild:'__GARDEN__'},
 {id:'business',name:'Gewerbefläche · CEORA',kategorie:'Gewerbe',quelle:'Symbolbild: Husqvarna',bild:'__BUSINESS__'}
]
const categories=['Sportplatz','Privatgarten','Gewerbe','Sonstige'],libPath='/rest/v1/lgt_titelbilder'
let library=[],libReady=false,libWait=null,previewToken=0
function category(g){
 const t=(g.project?.projectType||'').toLowerCase(),devices=products(g)
 if(/sport|football|soccer/.test(t)||areas(g).some(a=>a.properties.cuttingQuality==='ProSport'))return categories[0]
 if(/residen|private|home|garden/.test(t))return categories[1]
 if(/commercial|professional|public|industry|municipal|park/.test(t))return categories[2]
 if(/ceora|\b5\d\d/i.test(devices))return categories[2]
 if(/nera|automower|\b[1-4]\d\d/i.test(devices))return categories[1]
 return categories[3]
}
function normModel(v){return v.toLowerCase().replace(/[^a-z0-9]/g,'')}
function recommendation(g){
 const cat=category(g),models=areas(g).flatMap(a=>a.properties.products||[]).flatMap(p=>[p.name,p.articleNumber]).filter(Boolean).map(normModel)
 let best,score=0
 for(const r of library){
  const m=normModel(r.modell),same=r.kategorie===cat
  const points=m?(models.some(s=>s.includes(m))?1000+(same?200:0)+m.length:0):same?100:0
  if(points>score){score=points;best=r}
 }
 if(best)return best
 if(models.some(s=>s.includes('ceora')))return catalog[2]
 if(models.some(s=>s.includes('580epos')))return catalog[0]
 if(models.some(s=>s.includes('nera'))&&cat!=='Sportplatz')return catalog[1]
 return catalog.find(r=>r.kategorie===cat)||catalog[1]
}
async function fetchLibrary(refresh=false){
 if(!auth)return []
 if(!refresh&&libReady)return library
 if(libWait)return libWait
 libWait=api(libPath+'?select=id,name,modell,kategorie,quelle,mini&order=angelegt.desc').then(v=>{library=v;libReady=true;return v}).finally(()=>libWait=null)
 return libWait
}
const jpg=b=>'data:image/jpeg;base64,'+b
function jpeg(cv,max=2400000){
 for(const q of [.91,.82,.7,.56,.42]){
  const b=cv.toDataURL('image/jpeg',q).split(',')[1];if(b.length<=max)return b
 }
 throw Error('Bitte ein kleineres Bild auswählen.')
}
async function readPhoto(file){
 if(!file)throw Error('Bitte ein Foto auswählen.')
 if(!/^image\/(jpeg|png|webp)$/i.test(file.type))throw Error('Bitte ein JPG-, PNG- oder WebP-Bild auswählen.')
 if(file.size>30*1024*1024)throw Error('Bitte ein Bild unter 30 MB auswählen.')
 const im=await createImageBitmap(file)
 try{
  const scaled=(max,limit)=>{let f=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas')
   c.width=Math.max(1,Math.round(im.width*f));c.height=Math.max(1,Math.round(im.height*f))
   const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);return jpeg(c,limit)}
  return {bild:scaled(2100),mini:scaled(260,120000)}
 }finally{im.close()}
}
function coverRecord(r,mode){
 return {mode,id:r.id,name:r.name,source:r.quelle||'',data:catalog.includes(r)?'':r.bild,z:1,x:.5,y:.5}
}
async function resolveRecord(r,mode){
 if(!catalog.includes(r)){
  const [rec]=await api(libPath+'?id=eq.'+encodeURIComponent(r.id)+'&select=*')
  if(!rec)throw Error('Bild nicht mehr verfügbar. Bitte die Bibliothek neu öffnen.')
  r=rec
 }
 return coverRecord(r,mode)
}
async function ensurePicture(target){
 if(target.picture)return target.picture
 let pic
 try{await fetchLibrary();pic=await resolveRecord(recommendation(target.g),'auto')}
 catch{pic=coverRecord(catalog.find(r=>r.kategorie===category(target.g))||catalog[1],'auto');note('Bibliothek nicht erreichbar. Lokales Standardbild wird verwendet.')}
 if(!target.picture){target.picture=pic;if(j===target)save()}
 return target.picture
}
function setPicture(pic){j.picture=pic;save();showPicture()}
function coverUI(){
 return `<section id="photoSection"><div class=row><h2>Titelbild</h2><button onclick="openLibrary()">Bilderbibliothek verwalten</button></div>
 <div class=pair><div><canvas id="photoPreview" width="1190" height="794" style="width:100%;display:block;cursor:grab;touch-action:none;border-radius:7px;background:#eee"></canvas><small id="photoCredit"></small></div>
 <div><h3 id="photoName">Bild laden …</h3><div class=bar><button id="photoAuto" onclick="autoPicture()">Automatisch</button><button id="photoLib" onclick="openLibrary()">Bibliothek</button><button id="photoOwn" onclick="$('photoFile').click()">Eigenes Foto</button><button id="photoMap" onclick="mapPicture()">Luftbild</button></div>
 <input type=file hidden id=photoFile accept="image/jpeg,image/png,image/webp" onchange="personalPhoto(this)">
 <p class=sub style="margin-top:10px">Vorschlag anhand von Gerät und Projektart. «Automatisch» ermittelt das passende Bild neu. Eigene Fotos bleiben beim Auftrag.</p>
 <label>Zoom <output id="scaleValue"></output><input type=range id=scalePic min=1 max=5 step=.01></label>
 <div class=bar><button id=resetCrop>Ausschnitt zurücksetzen</button><small>Bild mit Maus oder Finger verschieben.</small></div>
 <label>Bildnachweis im PDF<input id=creditPic maxlength=90 placeholder="Optional"></label>
 <small id=photoState></small></div></div></section>`
}
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
async function decoded(pic){
 let b=pic.data||catalog.find(x=>x.id===pic.id)?.bild
 if(!b)throw Error('Titelbild fehlt. Bitte unter Präsentation ein neues Bild wählen.')
 let im=new Image();im.src=jpg(b);await im.decode();return im
}
function paintPhoto(c,im,p){
 const f=Math.max(c.width/im.width,c.height/im.height)*p.z,w=im.width*f,h=im.height*f
 c.getContext('2d').drawImage(im,(c.width-w)*p.x,(c.height-h)*p.y,w,h)
 return [w-c.width,h-c.height]
}
async function showPicture(){
 const token=++previewToken,target=j,c=$('photoPreview')
 if(!c)return
 try{
  const pic=await ensurePicture(target),im=await decoded(pic)
  if(token!==previewToken||target!==j||c!==$('photoPreview'))return
  const scale=$('scalePic'),credit=$('creditPic')
  $('photoName').textContent=({auto:'Automatisch',library:'Bibliothek',own:'Eigenes Foto',aerial:'Luftbild'})[pic.mode]+' · '+pic.name
  Object.entries({photoAuto:'auto',photoLib:'library',photoOwn:'own',photoMap:'aerial'}).forEach(([id,m])=>$(id).classList.toggle('go',pic.mode===m))
  credit.value=pic.source;credit.disabled=pic.mode==='aerial';$('photoCredit').textContent=pic.source
  credit.oninput=()=>{pic.source=credit.value;$('photoCredit').textContent=pic.source;save()}
  let drag,space
  function paint(){space=paintPhoto(c,im,pic);scale.value=pic.z;$('scaleValue').textContent=Math.round(pic.z*100)+' %'}
  scale.oninput=()=>{pic.z=+scale.value;paint()};scale.onchange=save
  $('resetCrop').onclick=()=>{Object.assign(pic,{z:1,x:.5,y:.5});paint();save()}
  c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,pic.x,pic.y];c.style.cursor='grabbing'}
  c.onpointermove=e=>{if(!drag)return;const k=c.width/c.getBoundingClientRect().width
   if(space[0]>.1)pic.x=clamp(drag[2]-(e.clientX-drag[0])*k/space[0],0,1)
   if(space[1]>.1)pic.y=clamp(drag[3]-(e.clientY-drag[1])*k/space[1],0,1);paint()}
  c.onpointercancel=c.onpointerup=c.onlostpointercapture=()=>{if(drag){drag=null;c.style.cursor='grab';save()}}
  $('photoState').textContent='';paint()
 }catch(e){if($('photoState'))$('photoState').textContent=e.message}
}
async function pdfPicture(){
 const p=await ensurePicture(j),im=await decoded(p),c=document.createElement('canvas')
 c.width=1785;c.height=1191;paintPhoto(c,im,p)
 return {data:bytes(jpeg(c)),source:p.source}
}
async function autoPicture(){
 const t=j
 try{await fetchLibrary(true);const p=await resolveRecord(recommendation(t.g),'auto');if(t===j)setPicture(p)}catch(e){alert(e.message)}
}
async function personalPhoto(input){
 if(!input.files.length)return
 const t=j,file=input.files[0];input.value=''
 try{const r=await readPhoto(file);if(t===j)setPicture(coverRecord({...r,name:file.name},'own'))}catch(e){alert(e.message)}
}
async function mapPicture(){
 const t=j,button=$('photoMap');button.disabled=true;button.textContent='Lädt …'
 try{
  const points=areas().flatMap(a=>a.geometry.coordinates.flat()).concat(locs().map(a=>a.geometry.coordinates),t.routes.flatMap(a=>a.p))
  const coords=points.map(xy),xs=coords.map(a=>a[0]),ys=coords.map(a=>a[1])
  const bounds=a=>[Math.min(...a),Math.max(...a)], [x1,x2]=bounds(xs),[y1,y2]=bounds(ys)
  const cx=(x1+x2)/2,cy=(y1+y2)/2,w=Math.max(x2-x1,(y2-y1)*1.5,100)*1.16
  let bild
  if(ortho&&cx-w/2>=0&&cx+w/2<=1280&&cy-w/3>=0&&cy+w/3<=1280){
   const im=new Image();im.src=jpg(ortho);await im.decode()
   const c=document.createElement('canvas');c.width=1190;c.height=794
   c.getContext('2d').drawImage(im,cx-w/2,cy-w/3,w,w/1.5,0,0,1190,794);bild=jpeg(c)
  }else{
   if(!points.every(([lon,lat])=>lon>5.8&&lon<10.6&&lat>45.7&&lat<47.9))throw Error('Kein Schweizer Luftbild verfügbar. Bitte ein eigenes Foto wählen.')
   const z=clamp(Math.floor(18+Math.log2(1280/w)),7,20),f=2**(z-18)
   const xx=(cx+136306*256)*f,yy=(cy+92132*256)*f,width=w*f
   const c=document.createElement('canvas');c.width=Math.round(width);c.height=Math.round(width/1.5)
   const ctx=c.getContext('2d'),left=Math.round(xx-c.width/2),top=Math.round(yy-c.height/2)
   const queue=[]
   for(let x=Math.floor(left/256);x*256<left+c.width;x++)for(let y=Math.floor(top/256);y*256<top+c.height;y++)queue.push([x,y])
   async function worker(){while(queue.length){
    let [x,y]=queue.shift()
    const response=await fetch('https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/3857/'+z+'/'+x+'/'+y+'.jpeg',{referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)})
    if(!response.ok)throw Error('Luftbild nicht verfügbar.')
    const tile=await createImageBitmap(await response.blob());ctx.drawImage(tile,x*256-left,y*256-top,256,256);tile.close()
   }}
   await Promise.all(Array.from({length:5},worker));bild=jpeg(c)
  }
  if(t===j)setPicture(coverRecord({name:'Standort der Installation',bild,quelle:'Luftbild © swisstopo'},'aerial'))
 }catch(e){alert('Das Luftbild konnte nicht geladen werden. Das bisherige Titelbild bleibt erhalten. '+e.message)}
 finally{button.disabled=false;button.textContent='Luftbild'}
}
let libraryView=[]
function openShelf(){
 const d=$('dlg');if(!d.open){d.showModal();d.onclose=()=>{d.style.width='';d.onclose=null}}
 d.style.width='min(950px,95vw)'
}
async function openLibrary(){
 openShelf();const d=$('dlg');d.innerHTML='<p>Bilder werden geladen …</p><button onclick="this.closest(\'dialog\').close()">Schliessen</button>'
 let msg=''
 try{await fetchLibrary(true)}catch{msg='Zentrale Bibliothek nicht erreichbar. Standardbilder bleiben verfügbar.'}
 libraryView=[...library,...catalog]
 d.innerHTML=`<div class=row><h2>Bilderbibliothek</h2><div class=bar><button class=go onclick="editPhoto(-1)">+ Bild hinzufügen</button><button onclick="this.closest('dialog').close()">Schliessen</button></div></div>
 <p class=sub>Gemeinsam für aktive LGT-Zugänge. Bilder mit passendem Modell haben Vorrang. Bei gleicher Zuordnung gewinnt der neueste Eintrag. Die drei mitgelieferten Bilder bleiben als Reserve verfügbar.</p>
 <p>${msg}</p><div class=bar><select aria-label="Bildkategorie" onchange="drawLibrary(this.value)"><option value="">Alle Kategorien</option>${categories.map(c=>'<option>'+c+'</option>').join('')}</select></div><div id=shelf style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));gap:16px;margin-top:18px"></div>`
 drawLibrary('')
}
function drawLibrary(filter){
 $('shelf').innerHTML=libraryView.map((r,i)=>filter&&r.kategorie!==filter?'':`<section style="padding:12px;margin:0"><img alt="" src="${esc(jpg(r.mini||r.bild))}" style="width:100%;aspect-ratio:1.5;object-fit:cover;border-radius:6px"><strong style="overflow-wrap:anywhere">${esc(r.name)}</strong><p class=sub>${esc(r.kategorie)} · ${esc(r.modell||(r.mini?'Kategorie-Standard':'Mitgeliefert'))}</p><div class=bar>${j?'<button class=go onclick="usePhoto('+i+')">Wählen</button>':''}${r.mini?'<button onclick="editPhoto('+i+')">Bearbeiten</button>':''}</div></section>`).join('')||'<p>Noch keine Bilder in dieser Kategorie.</p>'
}
async function usePhoto(i){
 try{const p=await resolveRecord(libraryView[i],'library');$('dlg').close();setPicture(p);if(tab!==2)go(2)}catch(e){alert(e.message)}
}
function editPhoto(i){
 let r=libraryView[i]||{}
 $('dlg').innerHTML=`<h2>${i<0?'Bild für alle LGT-Aufträge hinzufügen':'Bibliotheksbild bearbeiten'}</h2>
 <form id=libForm><label>Bilddatei ${i<0?'':'(optional zum Ersetzen)'}<input type=file id=libFile accept="image/jpeg,image/png,image/webp" ${i<0?'required':''}></label>
 <label>Bezeichnung<input maxlength=90 required id=libName value="${esc(r.name)}"></label>
 <div class=pair><label>Kategorie<br><select id=libCat>${categories.map(c=>'<option '+(c===r.kategorie?'selected':'')+'>'+c+'</option>').join('')}</select></label>
 <label>Modell oder Artikelnummer<input id=libModel maxlength=100 placeholder="z. B. 580 EPOS" value="${esc(r.modell)}"></label></div>
 <p class=sub>Modell leer lassen, damit das Bild als Standard für diese Kategorie dient.</p>
 <label>Bildnachweis<input id=libSource maxlength=90 value="${esc(r.quelle)}"></label>
 <div class=bar><button class=go>In Bibliothek speichern</button><button type=button onclick="openLibrary()">Zurück</button>${i<0?'':'<button type=button class=push onclick="removePhoto('+i+')">Löschen</button>'}</div></form>`
 $('libForm').onsubmit=async e=>{
  e.preventDefault();const b=e.submitter;b.disabled=true
  try{
   let f=$('libFile').files[0],values={name:$('libName').value.trim(),kategorie:$('libCat').value,modell:$('libModel').value.trim(),quelle:$('libSource').value.trim()}
   if(!values.name)throw Error('Bitte eine Bezeichnung eingeben.')
   if(f)Object.assign(values,await readPhoto(f))
   await api(libPath+(i<0?'':'?id=eq.'+r.id),i<0?'POST':'PATCH',values)
   libReady=false;await openLibrary()
  }catch(error){alert(error.message)}finally{b.disabled=false}
 }
}
async function removePhoto(i){
 if(!confirm('Dieses Bild aus der gemeinsamen Bibliothek löschen? Bereits gespeicherte Titelbilder bleiben in ihren Aufträgen erhalten.'))return
 try{await api(libPath+'?id=eq.'+libraryView[i].id,'DELETE');libReady=false;await openLibrary()}catch(e){alert(e.message)}
}

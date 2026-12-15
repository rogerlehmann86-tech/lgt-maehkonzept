const endpoint='https://mvjlmubyyfckzxepixil.supabase.co',key='sb_publishable_UCNGucvzQgq3kmZtxo-Bpw_JiPDplZM';
let auth=null,remote=[];
async function api(path,method='GET',data){
 const res=await fetch(endpoint+path,{method,headers:{apikey:key,...(auth?{Authorization:'Bearer '+auth.access_token}:{}),'Content-Type':'application/json',Prefer:'return=representation'},body:data?JSON.stringify(data):undefined});
 if(!res.ok)throw Error(res.status===409?'Diese Nummer existiert bereits. Zuerst den aktuellen Stand laden.':res.status===401?'Bitte erneut anmelden.':'Fehler '+res.status+' – Anmeldung, Verbindung und Projekt prüfen.');
 return res.status===204?null:res.json()
}
async function cloud(){
 const d=$('dlg');if(!d.open)d.showModal();
 if(!endpoint){d.innerHTML='<p>Supabase ist noch nicht eingerichtet. Lokales Speichern und Sicherungen sind verfügbar.</p><button onclick="this.closest(\'dialog\').close()">OK</button>';return}
 if(!auth){d.innerHTML='<h2>LGT Mähkonzept</h2><p>Mit deinem Zugang zum Rechnungstool anmelden.</p><form id=signin><label>E-Mail<input id=mail type=email autocomplete=username required></label><label>Passwort<input id=pw type=password autocomplete=current-password required></label><button class=go>Anmelden</button> <button type=button onclick="this.closest(\'dialog\').close()">Schliessen</button></form>';$('signin').onsubmit=async e=>{e.preventDefault();try{auth=await api('/auth/v1/token?grant_type=password','POST',{email:$('mail').value,password:$('pw').value});let staff=await api('/rest/v1/lgt_staff?select=active&active=eq.true');if(!staff.length)throw Error('Kein aktiver LGT-Zugang.');init();cloud()}catch(e){auth=null;alert(e.message)}};return}
 d.innerHTML='<p>Lade Aufträge …</p><button onclick="this.closest(\'dialog\').close()">Schliessen</button>';
 try{remote=await api('/rest/v1/lgt_maehkonzepte?select=nummer,projekt,stand&order=nummer.desc');
 d.innerHTML='<h2>Meine Aufträge</h2><p>'+esc(auth.user.email)+'</p><p>Speichern überträgt den aktuellen Auftrag inklusive Offerte. Lokale Kopien bleiben nach dem Abmelden im Browser.</p>'+(j?'<button class=go onclick="pushJob()">Auftrag '+esc(j.n)+' in Supabase speichern</button>':'')+'<hr>'+jobList()+'<hr><button onclick="location.reload()">Abmelden</button> <button onclick="this.closest(\'dialog\').close()">Schliessen</button>'
 }catch(e){alert(e.message);location.reload()}
}
async function pushJob(){
 try{
 const target=j,rec=remote.find(x=>x.nummer===target.n);
 if(rec&&rec.stand!==target.sync)throw Error('Abweichender Stand. Lokale Kopie sichern und aktuellen Auftrag laden.');
 const version=await api('/rest/v1/rpc/lgt_maeh_speichern','POST',{auftrag:target,bisher:rec?.stand||null});
 if(typeof version!=='string')throw Error('Speichern nicht bestätigt.');
 target.sync=version;save();$('dlg').close();note('In Supabase gespeichert.');
 }catch(e){alert(e.message)}
}
async function pullJob(i){
 try{
 const n=remote[i].nummer;
 if(jobs.some(x=>x.n===n)&&!confirm('Lokale Version '+n+' durch gespeicherte Version ersetzen?'))return;
 let v=await api('/rest/v1/rpc/lgt_maeh_laden','POST',{nr:n});valid(v.g);
 jobs=jobs.filter(x=>x.n!==n);jobs.push(j=v);save();$('dlg').close();go(0)
 }catch(e){alert(e.message)}
}
function login(){
 $('top').innerHTML='<section style="max-width:570px;margin:8vh auto;padding:38px"><h1>Mähkonzept</h1><p>Mit dem LGT-Zugang anmelden, um Aufträge zu bearbeiten und Kundendossiers zu erstellen.</p><button class=go onclick="cloud()">Anmelden</button></section>';
 document.querySelectorAll('header button').forEach(b=>b.hidden=true);
}

function jobList(){
 const records=remote.map((v,i)=>({n:v.nummer,title:v.projekt,i}))
 jobs.forEach(v=>{if(!records.some(r=>r.n===v.n))records.push({n:v.n,title:v.title,i:-1})})
 return records.map(({n,title,i})=>'<p class=row><button onclick="pullJob('+i+')" '+(i<0?'hidden':'')+'>Laden</button><span>'+esc(n+' · '+title)+(i<0?' · nur lokal':'')+'</span><span class=push></span><button style="color:#aa1017" onclick="eraseJob('+i+','+jobs.findIndex(v=>v.n===n)+')">Angebot löschen</button></p>').join('')
}
async function eraseJob(i,k){
 const rec=remote[i],local=jobs[k],n=rec?.nummer??local?.n
 if(!n||local&&local.n!==n)return cloud()
 const d=$('dlg')
 if(prompt('Angebot '+n+' · '+(rec?.projekt||local.title)+' endgültig löschen?\n\nAlle Auftragsdaten, der Plan und die Offerte werden '+(rec?'aus Supabase und diesem Browser':'aus diesem Browser')+' entfernt. Externe Sicherungen bleiben erhalten.\n\nZur Bestätigung die Angebotsnummer eingeben:')!==String(n))return
 d.innerHTML='<p>Angebot wird gelöscht …</p>'
 const prevent=e=>e.preventDefault()
 d.addEventListener('cancel',prevent)
 let removed=false
 try{
  if(rec){
   if(await api('/rest/v1/rpc/lgt_maeh_loeschen','POST',{nr:n,bisher:rec.stand})!==true)throw Error('Angebot inzwischen geändert oder nicht mehr verfügbar. Bitte Liste prüfen.')
   removed=true
  }
  if(db)await new Promise((resolve,reject)=>{
   const t=db.transaction('jobs','readwrite')
   t.oncomplete=resolve
   t.onabort=()=>reject(Error('Lokale Kopie konnte nicht gelöscht werden.'))
   t.objectStore('jobs').delete(n)
  })
  jobs=jobs.filter(v=>v.n!==n)
  if(j?.n===n){j=jobs[0]||null;$('status').textContent='';go(0)}
  d.close();note('Angebot '+n+' gelöscht.')
 }catch(e){alert((removed?'Online gelöscht. ':'')+e.message);await cloud()}
 finally{d.removeEventListener('cancel',prevent)}
}

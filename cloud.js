const endpoint='',key='';
let auth=null,remote=[];
async function api(path,method='GET',data){
 const res=await fetch(endpoint+path,{method,headers:{apikey:key,...(auth?{Authorization:'Bearer '+auth.access_token}:{}),'Content-Type':'application/json',Prefer:'return=representation'},body:data?JSON.stringify(data):undefined});
 if(!res.ok)throw Error(res.status===409?'Diese Nummer existiert bereits. Zuerst den aktuellen Stand laden.':res.status===401?'Bitte erneut anmelden.':'Fehler '+res.status+' – Anmeldung, Verbindung und Projekt prüfen.');
 return res.status===204?null:res.json()
}
async function cloud(){
 const d=$('dlg');if(!d.open)d.showModal();
 if(!endpoint){d.innerHTML='<p>Supabase ist noch nicht eingerichtet. Lokales Speichern und Sicherungen sind verfügbar.</p><button onclick="this.closest(\'dialog\').close()">OK</button>';return}
 if(!auth){d.innerHTML='<h2>Supabase</h2><form id=signin><label>E-Mail<input id=mail type=email autocomplete=username required></label><label>Passwort<input id=pw type=password autocomplete=current-password required></label><button class=go>Anmelden</button> <button type=button onclick="this.closest(\'dialog\').close()">Schliessen</button></form>';$('signin').onsubmit=async e=>{e.preventDefault();try{auth=await api('/auth/v1/token?grant_type=password','POST',{email:$('mail').value,password:$('pw').value});cloud()}catch(e){alert(e.message)}};return}
 d.innerHTML='<p>Lade Aufträge …</p><button onclick="this.closest(\'dialog\').close()">Schliessen</button>';
 try{remote=await api('/rest/v1/lgt_maehkonzepte?select=nummer,projekt,stand&order=nummer.desc');
 d.innerHTML='<h2>Meine Aufträge</h2><p>'+esc(auth.user.email)+'</p><p>Speichern überträgt den aktuellen Auftrag inklusive Offerte. Lokale Kopien bleiben nach dem Abmelden im Browser.</p>'+(j?'<button class=go onclick="pushJob()">Auftrag '+esc(j.n)+' in Supabase speichern</button>':'')+'<hr>'+remote.map((v,i)=>'<p><button onclick="pullJob('+i+')">Laden</button> '+esc(v.nummer+' · '+v.projekt)+'</p>').join('')+'<hr><button onclick="auth=null;remote=[];this.closest(\'dialog\').close()">Abmelden</button> <button onclick="this.closest(\'dialog\').close()">Schliessen</button>'
 }catch(e){auth=null;alert(e.message);d.close()}
}
const route=n=>'/rest/v1/lgt_maehkonzepte?nummer=eq.'+encodeURIComponent(n);
async function pushJob(){try{let rec=remote.find(x=>x.nummer===j.n);if(rec&&rec.stand!==j.sync)throw Error('Abweichender Stand. Lokale Kopie sichern und aktuellen Auftrag laden.');
let daten=structuredClone(j);delete daten.sync;
let result=await api(rec?route(j.n)+'&stand=eq.'+rec.stand+'&select=stand':'/rest/v1/lgt_maehkonzepte?select=stand',rec?'PATCH':'POST',{daten,projekt:j.title,nummer:j.n,stand:crypto.randomUUID()});
if(result.length!==1)throw Error('Stand inzwischen geändert. Bitte neu laden.');j.sync=result[0].stand;save();$('dlg').close();note('In Supabase gespeichert.')}catch(e){alert(e.message)}}
async function pullJob(i){try{let n=remote[i].nummer;if(jobs.some(x=>x.n===n)&&!confirm('Lokale Version '+n+' durch gespeicherte Version ersetzen?'))return;
let [row]=await api(route(n)+'&select=daten,stand');let v=row.daten;valid(v.g);v.sync=row.stand;jobs=jobs.filter(x=>x.n!==n);jobs.push(j=v);save();$('dlg').close();go(0)}catch(e){alert(e.message)}}

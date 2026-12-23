var VER='0.6.0';
var $=function(i){return document.getElementById(i)};
var ST=[],META={},ROUTE=null,SEL=null,SM={};
var F={tesla:1,ionity:1,more:1,adhoc:0,mp:0};
var STAND='21.12.2026';
// Anbieter: nur was belegt ist, steht als "offiziell"; Blog-Werte sind "unbestätigt"
var PROV={
 'Tesla':{n:'Tesla Supercharger',acc:'Tesla-Konto, keine Anmeldung',price:'Preis zeigt Auto/Tesla-App vor dem Start. Blogs: ca. 0,34–0,42 €/kWh für dich (unbestätigt)',conf:'u',src:'Preise: elektronik-zeit.de, hh-autos.com',link:'https://www.tesla.com/de_de/support/charging/ev-roaming/tesla-multipass'},
 'IONITY':{n:'IONITY',acc:'„Direct“ ohne Anmeldung (QR, Karte/kontaktlos). Abo nur in der IONITY-App',price:'ionity.eu nennt 0,42 €/kWh (Datum der Seite unklar), Blogs 0,69–0,80 €. Widerspruch: vor dem Start in der App prüfen',conf:'u',src:'ionity.eu/network/access-and-payments, gelesen '+STAND,link:'https://ionity.eu/network/access-and-payments'},
 'Fastned':{n:'Fastned',acc:'Karte am Säulen-Leser antippen (Visa, Mastercard, AMEX), ohne Konto',price:'0,69 €/kWh; Gold-Abo 0,49 €/kWh für 5,99 €/Monat (Aktion bis 31.01.2027)',conf:'o',src:'fastnedcharging.com/de, gelesen '+STAND,link:'https://fastnedcharging.com/de'},
 'EnBW':{n:'EnBW mobility+',acc:'App mit Konto oder Ladekarte. Laden ohne Konto: nicht belegt',price:'Fremdsäulen 54–89 ct/kWh (offiziell). Ad hoc ca. 0,79 € laut Blogs (unbestätigt)',conf:'o',src:'enbw.com/elektromobilitaet, gelesen '+STAND,link:'https://www.enbw.com/elektromobilitaet'},
 'Aral pulse':{n:'Aral pulse',acc:'App/Karte; Kartenzahlung an neuen Säulen laut EU-Regel (AFIR)',price:'Blogs: ca. 0,62 € mit Konto, 0,79 € ohne (unbestätigt, Seite war nicht abrufbar)',conf:'u',src:'schmidtisblog.de, hh-autos.com',link:'https://www.aral-pulse.de'}
};
function pv(b){return PROV[b]||null}
var ACC_DEF=[['mp','Tesla MultiPass aktiviert (Tesla-App → Zahlungen verwalten)'],['nfc','EC-/Kreditkarte kontaktlos dabei'],['ionity','IONITY-App/Passport'],['enbw','EnBW mobility+'],['aral','Aral pulse'],['fastned','Fastned-App'],['maingau','Maingau/andere Ladekarte']];
var ACC=JSON.parse(localStorage.getItem('lk_acc')||'{}'),FAV=JSON.parse(localStorage.getItem('lk_fav')||'{}');
function saveAcc(){localStorage.setItem('lk_acc',JSON.stringify(ACC))}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function cls(b){return b=='Tesla'?'tesla':b=='IONITY'?'ionity':'more'}
function col(b){return b=='Tesla'?'#ff5d5d':b=='IONITY'?'#b27bff':'#4aa8ff'}
function key(s){return s[0].toFixed(4)+','+s[1].toFixed(4)}
function dec(str){var i=0,la=0,lo=0,o=[];while(i<str.length){var b,sh=0,r=0;do{b=str.charCodeAt(i++)-63;r|=(b&31)<<sh;sh+=5}while(b>=32);la+=(r&1)?~(r>>1):(r>>1);sh=0;r=0;do{b=str.charCodeAt(i++)-63;r|=(b&31)<<sh;sh+=5}while(b>=32);lo+=(r&1)?~(r>>1):(r>>1);o.push([la/1e5,lo/1e5])}return o}
function hav(a,b,c,d){var R=6371,r=Math.PI/180,x=(c-a)*r,y=(d-b)*r,h=Math.sin(x/2)*Math.sin(x/2)+Math.cos(a*r)*Math.cos(c*r)*Math.sin(y/2)*Math.sin(y/2);return 2*R*Math.asin(Math.sqrt(h))}
// Karte
var map=L.map('map',{preferCanvas:true,zoomControl:false}).setView([52.4,12.5],7);
L.control.zoom({position:'topleft'}).addTo(map);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'© OpenStreetMap · Daten: Bundesnetzagentur (CC BY 4.0)'}).addTo(map);
var allL=L.layerGroup().addTo(map),rteL=L.layerGroup().addTo(map);
function drawAll(){allL.clearLayers();if(map.getZoom()<8||ROUTE)return;var b=map.getBounds().pad(.1),n=0;
 for(var i=0;i<ST.length&&n<1200;i++){var s=ST[i];if(!b.contains([s[0],s[1]]))continue;if(map.getZoom()<10&&s[3]<150)continue;n++;mk(s,3.5)}}
function mk(s,r){var m=L.circleMarker([s[0],s[1]],{radius:r,color:'#fff',weight:1,fillColor:col(s[2]),fillOpacity:.9});m.on('click',function(){show(s)});m.addTo(ROUTE?rteL:allL)}
map.on('moveend',drawAll);
var MPB={'Fastned':['b','Fastned: 2 Quellen (Teslarati 05.11.2025, GoingElectric)'],'IONITY':['w','IONITY: 1 Quelle (GoingElectric), zweite fehlt'],'Shell Recharge':['w','Shell Recharge: Fahrerberichte, keine offizielle Liste'],'EWE Go':['w','EWE Go: Forum, Preise widersprüchlich (50–84 ct)'],'mblty':['w','mblty: Einzelbericht (ca. 66 ct)']};
function mpl(s){if(s[2]=='Tesla')return['s','Supercharger: im Tesla-Konto integriert'];return MPB[s[2]]||['u','Keine Angabe gefunden – Tesla nennt keine Betreiberliste (Stand Dez 2026)']}
function mpTag(s){var m=mpl(s),t={s:'MultiPass: sicher',b:'MultiPass: belegt',w:'MultiPass: wahrscheinlich',u:'MultiPass: unbekannt'}[m[0]];return '<span class="tag mp'+m[0]+'" title="'+esc(m[1])+'">'+t+'</span>'}
function fok(s){var c=cls(s[2]);if(!F[c])return false;if(F.mp&&!(mpl(s)[0]=='s'||mpl(s)[0]=='b'||mpl(s)[0]=='w'))return false;if(F.adhoc&&!(s[5]||s[6]||s[2]=='Tesla'))return false;return s[3]>=+$('mode').value}
// Zahlungsurteil: auf einen Blick, nach deinen Zugängen
function verdict(s){var b=s[2],p=pv(b),how=[];
 if(b=='Tesla')return{l:'g',h:'Sofort: einstecken, Tesla-Konto',d:'Keine Anmeldung, Preis siehst du im Auto/in der Tesla-App.'};
 if(ACC.mp&&['s','b','w'].indexOf(mpl(s)[0])>=0)how.push('Schlüsselkarte antippen oder in der Tesla-App wählen (MultiPass). Ob genau diese Säule dabei ist, zeigt dein Auto-Navi.');
 if(s[5]&&ACC.nfc)how.push('EC-/Kreditkarte kontaktlos');
 var own=(b=='IONITY'&&ACC.ionity)||(b=='EnBW'&&ACC.enbw)||(b=='Aral pulse'&&ACC.aral)||(b=='Fastned'&&ACC.fastned);
 if(own)how.push('dein Konto bei '+p.n);
 if(ACC.maingau&&s[6])how.push('Ladekarte (Roaming), Preis vorher in der App prüfen');
 if(own||(s[5]&&ACC.nfc))return{l:'g',h:'Sofort möglich',d:how.join(' · ')};
 if(ACC.mp&&b!='Tesla'){var m=mpl(s);if(m[0]=='b'||m[0]=='w')return{l:'b',h:(m[0]=='b'?'MultiPass belegt':'MultiPass wahrscheinlich')+' – im Auto-Navi prüfen',d:m[1]+' · '+how.join(' · ')};}
 if(ACC.mp&&b!='Tesla'&&0)return{l:'b',h:'',d:how.join(' · ')+(s[6]?' · sonst QR-Code (Online-Zahlung)':'')};
 if(s[6])return{l:'b',h:'QR-Code, meist ohne Konto',d:'Online-Zahlung mit Karte, ein paar Minuten. '+(s[5]?'Auch Karte am Leser (NFC).':'')};
 if(s[5])return{l:'b',h:'Karte am Leser',d:'EC-/Kreditkarte vorhalten.'};
 return{l:'w',h:'Zahlung unklar',d:'Im Register steht keine Ad-hoc-Zahlung. Konto/Ladekarte nötig oder an der Säule nachsehen.'}}
var GB={'IONITY':1,'EnBW':1,'Fastned':1,'Aral pulse':1,'Allego':1,'Electra':1,'Shell Recharge':1,'E.ON':1,'EWE Go':1,'Vattenfall':1,'Mer':1,'Pfalzwerke':1,'TotalEnergies':1,'Circle K':1,'mblty':1,'Jolt':1};
function bab(s){return /BAB|Autobahn|Raststätte|Rasthof|Autohof|Rastplatz|\bA ?\d{1,3}\b/.test(s[9]+' '+s[8])}
function tags(s){var t=mpTag(s)+'<span class="tag">'+s[3]+' kW</span><span class="tag">'+s[4]+' Punkte</span>';
 if(bab(s))t+='<span class="tag b">Autobahn/Rasthof</span>';
 if(s[7])t+='<span class="tag g">kostenlos</span>';return t}
function nav(s){var q=s[0]+','+s[1];var live='https://www.google.com/maps/search/'+encodeURIComponent(s[2]=='Tesla'?'Tesla Supercharger':(GB[s[2]]?s[2]+' ':'')+'Ladestation')+'/@'+q+',17z';return '<a class="btn s" style="display:block;text-align:center;line-height:48px;text-decoration:none;margin-top:8px" href="'+live+'" target="_blank" rel="noopener">Belegung in Google Maps ansehen</a><div class="row" style="margin-top:8px"><a class="btn s" style="text-align:center;line-height:48px;text-decoration:none" href="https://maps.apple.com/?daddr='+q+'&dirflg=d" target="_blank">Apple Karten</a><a class="btn s" style="text-align:center;line-height:48px;text-decoration:none" href="https://www.google.com/maps/dir/?api=1&destination='+q+'&travelmode=driving" target="_blank">Google Maps</a><button class="btn s" onclick="cp(\''+q+'\',this)">Koordinaten</button></div>'}
window.cp=function(t,b){if(navigator.clipboard)navigator.clipboard.writeText(t);b.textContent='kopiert ✓'};
window.fav=function(k,b){if(FAV[k]){delete FAV[k];b.textContent='☆'}else{FAV[k]=1;b.textContent='★'}localStorage.setItem('lk_fav',JSON.stringify(FAV));meView()};
window.umg=function(k,b){var s=SM[k];b.textContent='Prüfe …';var q='[out:json][timeout:15];(way(around:600,'+s[0]+','+s[1]+')["highway"~"^motorway(_link)?$"];nwr(around:400,'+s[0]+','+s[1]+')["highway"="services"];nwr(around:300,'+s[0]+','+s[1]+')["amenity"~"^(restaurant|fast_food|cafe|toilets)$"];);out tags 60;';
 fetch('https://overpass-api.de/api/interpreter?data='+encodeURIComponent(q)).then(function(r){return r.json()}).then(function(j){var m=0,sv=0,f=0,t=0,fd=0;j.elements.forEach(function(e){var g=e.tags||{};if(/^motorway/.test(g.highway||''))m++;else if(g.highway=='services')sv++;else if(g.amenity=='toilets')t++;else fd++});
  b.parentNode.innerHTML='<div class="sub">Autobahn bis ~600 m: <b>'+(m?'ja':'nein')+'</b> · Rastanlage: <b>'+(sv?'ja':'nein')+'</b> · Essen/Café bis 300 m: <b>'+(fd?'ja ('+fd+')':'nicht eingetragen')+'</b> · WC: <b>'+(t?'ja':'nicht eingetragen')+'</b><br>Quelle OpenStreetMap, Einträge können fehlen.</div>'}).catch(function(){b.textContent='Nicht erreichbar, später nochmal'})};
function umTxt(x){if(x.um!=null){if(x.um<1.5)return'direkt an der Strecke';var t='ca. +'+Math.round(x.um)+' min Umweg (echte Fahrzeit'+(x.uk>=.5?', +'+Math.round(x.uk)+' km':'')+')';return x.um>=8&&x.d<1?'<b style="color:var(--warn)">'+t+' – liegt nah, Zufahrt aber nur über Umweg (z. B. Gegenrichtung)</b>':t}
 return x.d<.8?'nah an der Strecke (Zufahrt ungeprüft)':'ca. +'+Math.max(1,Math.round(x.d*2*1.4/.8))+' min Umweg (geschätzt, '+x.d.toFixed(1)+' km abseits)'}
function card(s,x){var k=key(s),v=verdict(s),p=pv(s[2]),f=FAV[k]?'★':'☆';
 var T=s[2]=='Tesla';return '<div class="card '+(T?'t':'d')+'"><div class="stat"><span class="big">'+(x&&x.km!=null?Math.round(x.km)+' km':'')+'</span><h3><span class="kind '+(T?'t':'d')+'">'+(T?'SUPERCHARGER':'DRITTANBIETER')+'</span>'+esc(s[2])+' · '+esc(s[8])+'</h3><button class="star" onclick="fav(\''+k+'\',this)" aria-label="Favorit">'+f+'</button></div>'+
 '<div class="sub">'+esc(s[9])+(x&&x.d!=null?' · '+umTxt(x):'')+'</div>'+
 '<div class="vd '+v.l+'">'+esc(v.h)+'<small>'+esc(v.d)+'</small></div><div>'+tags(s)+'</div>'+
 '<div class="sub">'+esc(p?'Preis: '+p.price:'Preis: an der Säule/per QR, hier nicht bekannt')+'</div>'+
 '<div class="sub">Frei/besetzt: nicht live. Knopf „Belegung in Google Maps“ nutzen oder im Tesla-Navi prüfen.</div>'+
 (x&&x.rec?'<div class="tag g">Empfohlener Ladebereich</div>':'')+nav(s)+'<div style="margin-top:8px"><button class="btn s" style="width:100%" onclick="umg(\''+k+'\',this)">Umgebung prüfen: Autobahn, Essen, WC</button></div></div>'}
function show(s){SEL=s;L.popup({maxWidth:300}).setLatLng([s[0],s[1]]).setContent('<b>'+esc(s[2])+'</b> '+esc(s[8])+'<br>'+s[3]+' kW · '+s[4]+' Punkte').openOn(map)}
// Route
function nearest(R,la,lo){var best=1e9,bi=0,k=Math.cos(la*Math.PI/180);for(var i=0;i<R.q.length;i++){var dy=(R.q[i][0]-la)*111.2,dx=(R.q[i][1]-lo)*111.2*k,d=dx*dx+dy*dy;if(d<best){best=d;bi=i}}return[Math.sqrt(best),R.qc[bi]]}
function geocode(q){if(/^-?\d+\.\d+,\s*-?\d+\.\d+$/.test(q)){var a=q.split(',');return Promise.resolve([+a[0],+a[1]])}
 return fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=de&q='+encodeURIComponent(q)).then(function(r){return r.json()}).then(function(j){if(!j.length)throw new Error('Ort nicht gefunden: '+q);return[+j[0].lat,+j[0].lon]})}
var GPS=null;$('from').value=localStorage.getItem('lk_f')||'';$('to').value=localStorage.getItem('lk_t')||'';
$('gps').onclick=function(){navigator.geolocation.getCurrentPosition(function(p){GPS=[p.coords.latitude,p.coords.longitude];$('from').value=GPS[0].toFixed(4)+','+GPS[1].toFixed(4)},function(){alert('Standort nicht erlaubt')})};
function getRoute(){var f=$('from').value.trim(),t=$('to').value.trim();
 if(!f||!t)return Promise.reject(new Error('Start und Ziel eingeben'));
 localStorage.setItem('lk_f',f);localStorage.setItem('lk_t',t);
 return Promise.all([geocode(f),geocode(t)]).then(function(c){return fetch('https://router.project-osrm.org/route/v1/driving/'+c[0][1]+','+c[0][0]+';'+c[1][1]+','+c[1][0]+'?overview=full&geometries=polyline&steps=true').then(function(r){return r.json()})}).then(function(d){if(d.code!='Ok')throw new Error('Keine Route');var r=d.routes[0];var st=[];(r.legs||[]).forEach(function(l){(l.steps||[]).forEach(function(x){if(x.distance>0)st.push({d:x.distance/1000,v:x.duration>0?x.distance/x.duration*3.6:50,ab:/(^|;\s*)A ?\d+/.test(x.ref||'')?1:0})})});return{poly:r.geometry,km:r.distance/1000,min:r.duration/60,steps:st}})}
$('go').onclick=function(){var b=$('go');b.textContent='Rechne …';$('rlist').innerHTML='';$('rplan').innerHTML='';
 getRoute().then(function(r){return doRoute(r)}).then(function(){b.textContent='Strecke berechnen'}).catch(function(e){b.textContent='Strecke berechnen';$('rsum').innerHTML='<div class="honest">'+esc(e.message)+'.</div>'})};
// Verbrauchsmodell (ungeprüft, Näherungswerte aus öffentlichen Ratgebern/Erfahrungswerten, siehe Info-Tab)
var BAT={sr:{n:'Standard Range ca. 57 kWh nutzbar (dein Auto, aus Reichweitenwerten abgeleitet)',k:57,pk:170,f:1.0},lr:{n:'Long Range ca. 75 kWh nutzbar',k:75,pk:250,f:0.96}};
function baseKwh(v){var T=[[80,12.5],[100,14.5],[120,17.5],[130,19.5],[140,21.5],[150,24]];if(v<=T[0][0])return T[0][1];for(var i=1;i<T.length;i++)if(v<=T[i][0]){var a=T[i-1],b=T[i];return a[1]+(b[1]-a[1])*(v-a[0])/(b[0]-a[0])}return 24+(v-150)*.15}
function tempF(t){var T=[[-10,1.5],[-5,1.4],[0,1.28],[10,1.12],[20,1.0],[30,1.05]];if(t<=T[0][0])return T[0][1];for(var i=1;i<T.length;i++)if(t<=T[i][0]){var a=T[i-1],b=T[i];return a[1]+(b[1]-a[1])*(t-a[0])/(b[0]-a[0])}return 1.05}
function KF(){return +(localStorage.getItem('lk_k')||1)}
function chargePower(stkW,peak,soc,t){var p=Math.min(stkW,peak),c=soc<30?1:soc<50?1-(soc-30)/20*.3:soc<70?.7-(soc-50)/20*.25:soc<80?.45-(soc-70)/10*.15:.3-(soc-80)/20*.2;var w=t<5?.75:t<12?.9:1;return Math.max(15,p*c*w*.9)}
function chargeMin(stkW,bat,t,from,to){var m=0,s=from;while(s<to){var st=Math.min(1,to-s);m+=st/100*bat.k/chargePower(stkW,bat.pk,s+st/2,t)*60;s+=st}return m}
// Fahrenergie: Autobahn-Abschnitte mit dem gewählten Tempo, Rest mit Straßentempo (v0.6.0)
function mkDrv(R,r,spd,T,bat){var S=[],k=0,sc=R.km/Math.max(.001,r.km),tf=tempF(T)*bat.f/100,cum=[0],ab=0,eab=0;
 (r.steps||[]).forEach(function(x){var d=x.d*sc;S.push({a:k,b:k+d,ab:x.ab,v:x.v});k+=d});
 if(!S.length){var av=R.km/(r.min/60);S.push({a:0,b:R.km,ab:av>75?1:0,v:av})}S[S.length-1].b=R.km;
 S.forEach(function(x){var v=x.ab?Math.min(spd,Math.max(80,x.v/.8)):Math.min(100,x.v/.8);x.e=baseKwh(v)*tf;cum.push(cum[cum.length-1]+x.e*(x.b-x.a));if(x.ab){ab+=x.b-x.a;eab+=x.e*(x.b-x.a)}});
 var f=function(km){if(km<=0)return 0;for(var i=0;i<S.length;i++)if(km<=S[i].b)return cum[i]+S[i].e*(km-S[i].a);return cum[S.length]};
 f.ab=ab;f.eab=ab?eab/ab*100:0;f.erest=R.km-ab>0.5?(cum[S.length]-eab)/(R.km-ab)*100:0;f.tot=cum[S.length];return f}
// Echte Umwege (Fahrzeit Start→Lader→Ziel minus direkt) per OSRM-Tabelle; bei Fehler bleibt die Schätzung
function umwege(R,res){var A=R.p[0],Z=R.p[R.p.length-1],c=res.slice().sort(function(a,b){return b.s[3]-a.s[3]}).slice(0,300),jobs=[];
 for(var i=0;i<c.length;i+=100)jobs.push(c.slice(i,i+100));
 function co(z){return (+z[1]).toFixed(5)+','+(+z[0]).toFixed(5)}
 function get(u){return fetch(u).then(function(r){return r.json()})}
 var ch=Promise.resolve();
 jobs.forEach(function(g){ch=ch.then(function(){var base='https://router.project-osrm.org/table/v1/driving/'+co(A)+';'+co(Z)+';'+g.map(function(x){return co(x.s)}).join(';'),ix=g.map(function(_,i){return i+2}).join(';');
  return get(base+'?sources=0&destinations=1;'+ix+'&annotations=duration,distance').then(function(a){return get(base+'?sources='+ix+'&destinations=1&annotations=duration,distance').then(function(b){
   if(a.code!='Ok'||b.code!='Ok')return;var d0=a.durations[0][0],k0=a.distances[0][0];
   g.forEach(function(x,i){var t1=a.durations[0][i+1],t2=b.durations[i][0];if(t1==null||t2==null||d0==null)return;x.um=Math.max(0,(t1+t2-d0)/60);x.uk=Math.max(0,(a.distances[0][i+1]+b.distances[i][0]-k0)/1000)})})})}).catch(function(){})});
 return Promise.race([ch,new Promise(function(ok){setTimeout(ok,15000)})])}
// Ladeplan: am Lader nie unter MIN %, am Ziel mindestens RES %
var MIN=10,RES=15;
function plan(R,res,soc,bat,pref,T,eL){var stops=[],pos=0,cur=soc,TGT=80,g=0,warn=null,K=bat.k;
 function used(a,b){return R.use(a,b)}   // kWh
 function pct(k){return k/K*100}
 while(g++<10){var rem=used(pos,R.km);if(rem<=(cur-RES)/100*K)break;
  var avail=(cur-MIN)/100*K,k2=pos;while(k2<R.km&&used(pos,k2)<avail){k2+=2}var hiKm=Math.min(R.km,k2-2);
  var lo=pos+Math.max(12,(hiKm-pos)*.5),hi=hiKm-3,ok=function(x){return x.um==null||x.um<=12};
  var c=res.filter(function(x){return x.km>=lo&&x.km<=hi&&x.s[3]>=100&&ok(x)});
  if(!c.length)c=res.filter(function(x){return x.km>pos+8&&x.km<=hi&&ok(x)});
  if(!c.length)c=res.filter(function(x){return x.km>pos+8&&x.km<=hi});
  if(!c.length){warn='Ab Kilometer '+Math.round(pos)+' gibt es mit deinen Filtern keinen Ladeort in Reichweite. Filter lockern oder früher laden.';break}
  c.forEach(function(x){var t=x.s[2]=='Tesla';x.sc=(pref=='tesla'&&t?1000:0)+(pref=='third'&&!t?1000:0)+Math.min(x.s[3],bat.pk)-(x.um!=null?x.um*10:x.d*25)+(x.km-pos)*.6});
  c.sort(function(a,b){return b.sc-a.sc});var x=c[0];
  var u=used(pos,x.km)+(x.uk!=null?x.uk:x.d*2*1.4)*eL*KF(),arr=cur-pct(u),needK=used(x.km,R.km),need=pct(needK)+RES+3,tgt=Math.min(Math.max(TGT,Math.min(100,Math.ceil(arr+5))),Math.max(Math.ceil(need/5)*5,Math.ceil((arr+10)/5)*5));
  var min=Math.round(chargeMin(x.s[3],bat,T,arr,tgt));
  var alt=res.filter(function(y){return y!==x&&Math.abs(y.km-x.km)<=30&&y.s[3]>=50&&ok(y)&&((x.s[2]=='Tesla')?y.s[2]!='Tesla':y.s[2]=='Tesla')}).sort(function(a,b){return b.s[3]-a.s[3]}).slice(0,2);
  stops.push({x:x,arr:arr,tgt:tgt,min:min,alt:alt,u:u});pos=x.km;cur=tgt}
 var endU=pct(used(pos,R.km));return{stops:stops,end:cur-endU,endU:endU,warn:warn}}
function ctx(p){ // Wetter + Höhe (Open-Meteo, kostenlos, ohne Schlüssel); bei Fehler Ersatzwerte
 var n=12,pts=[];for(var i=0;i<n;i++)pts.push(p[Math.round(i*(p.length-1)/(n-1))]);
 var dt=$('wdate').value||'',hh=('0'+Math.max(0,Math.min(23,parseInt($('whour').value,10)||0))).slice(-2);if($('whour').value==='')hh='10';
 var w=fetch('https://api.open-meteo.com/v1/forecast?latitude='+pts.map(function(z){return z[0].toFixed(2)}).join(',')+'&longitude='+pts.map(function(z){return z[1].toFixed(2)}).join(',')+'&hourly=temperature_2m,wind_speed_10m&forecast_days=7&timezone=auto').then(function(r){return r.json()}).then(function(j){var a=Array.isArray(j)?j:[j];var tm=[],wd=[],far=0;a.forEach(function(o){var h=o.hourly,idx=0;var ix=h.time.findIndex(function(t){return t.indexOf((dt||h.time[0].slice(0,10))+'T'+hh)==0});if(ix>=0)idx=ix;else if(dt)far=1;tm.push(h.temperature_2m[idx]);wd.push(h.wind_speed_10m[idx])});return{t:tm.reduce(function(x,y){return x+y},0)/tm.length,w:Math.max.apply(null,wd),ok:1,far:far}}).catch(function(){return{t:+$('tman').value||5,w:0,ok:0}});
 var m=Math.min(100,Math.max(30,Math.round(p.length/1)));var ep=[];for(var i=0;i<m;i++)ep.push(p[Math.round(i*(p.length-1)/(m-1))]);
 var el=fetch('https://api.open-meteo.com/v1/elevation?latitude='+ep.map(function(z){return z[0].toFixed(3)}).join(',')+'&longitude='+ep.map(function(z){return z[1].toFixed(3)}).join(',')).then(function(r){return r.json()}).then(function(j){return j.elevation}).catch(function(){return null});
 return Promise.all([w,el]).then(function(r){return{w:r[0],el:r[1],ep:ep}})}
function mkElev(R,el,ep,mass){ // kumulierte Höhenenergie kWh bei km
 var ks=[],es=[0],acc=0;for(var i=0;i<ep.length;i++){var idx=Math.round(i*(R.p.length-1)/(ep.length-1));ks.push(R.cum[idx])}
 if(el)for(var i=1;i<el.length;i++){var d=el[i]-el[i-1];acc+=(d>0?d:d*.65)*mass*9.81/3.6e6;es.push(acc)}
 return function(km){if(!el)return 0;for(var i=1;i<ks.length;i++)if(km<=ks[i])return es[i-1]+(es[i]-es[i-1])*(km-ks[i-1])/Math.max(.001,ks[i]-ks[i-1]);return es[es.length-1]}}
function doRoute(r){var p=dec(r.poly),cum=[0];for(var i=1;i<p.length;i++)cum.push(cum[i-1]+hav(p[i-1][0],p[i-1][1],p[i][0],p[i][1]));
 var q=[],qc=[],last=-9;for(var i=0;i<p.length;i++){if(cum[i]-last>=.8||i==p.length-1){q.push(p[i]);qc.push(cum[i]);last=cum[i]}}
 var R={p:p,cum:cum,q:q,qc:qc,km:cum[cum.length-1]};
 return ctx(p).then(function(c){R.elev=mkElev(R,c.el,c.ep,1850);return finish(r,R,c)})}
function finish(r,R,c){var p=R.p,q=R.q;ROUTE=R;rteL.clearLayers();allL.clearLayers();
 L.polyline(p,{color:'#3ddc97',weight:5,opacity:.85}).addTo(rteL);map.fitBounds(L.polyline(p).getBounds(),{padding:[20,20]});
 var mnla=1e9,mxla=-1e9,mnlo=1e9,mxlo=-1e9;q.forEach(function(z){mnla=Math.min(mnla,z[0]);mxla=Math.max(mxla,z[0]);mnlo=Math.min(mnlo,z[1]);mxlo=Math.max(mxlo,z[1])});
 var W=3,res=[];for(var i=0;i<ST.length;i++){var s=ST[i];if(s[0]<mnla-.05||s[0]>mxla+.05||s[1]<mnlo-.08||s[1]>mxlo+.08||!fok(s))continue;var n=nearest(R,s[0],s[1]);if(n[0]<=W)res.push({s:s,d:n[0],km:n[1]})}
 res.sort(function(a,b){return a.km-b.km});
 return umwege(R,res).then(function(){render(r,R,c,res)})}
function render(r,R,c,res){var p=R.p;
 var bat=BAT[$('bat').value],soc=Math.max(5,Math.min(100,+$('soc').value||90)),T=c.w.t,spd=+$('spd').value,D=mkDrv(R,r,spd,T,bat),eL=baseKwh(80)*tempF(T)*bat.f/100,e=D.tot/R.km;
 R.use=function(a,b){return (D(b)-D(a)+R.elev(b)-R.elev(a))*KF()};
 var tot=R.use(0,R.km),arr=soc-tot/bat.k*100,need=arr<RES;
 var P=need?plan(R,res,soc,bat,$('pref').value,T,eL):{stops:[],end:arr,endU:tot/bat.k*100};
 var umOk=res.some(function(x){return x.um!=null});
 var sp=Math.max(4,Math.round((need?P.stops.length+1:1)*3+P.endU*.06));
 var lo=Math.max(0,Math.round(P.end-sp)),hi=Math.round(P.end+sp);
 var h='<div class="card"><div class="stat"><span class="big">'+Math.round(R.km)+' km</span><span>ca. '+Math.floor(r.min/60)+' h '+Math.round(r.min%60)+' min Fahrzeit</span></div>';
 var tm=P.stops.reduce(function(a,s){return a+s.min},0);
 h+=need?'<div class="tag w">'+P.stops.length+' Ladestopp'+(P.stops.length==1?'':'s')+', ca. '+tm+' min laden</div>':'<div class="tag g">ohne Ladestopp machbar</div>';
 if(need&&soc<100){var a100=100-tot/bat.k*100;if(a100>=RES)h+='<div class="tag b">Mit 100 % Start: ohne Stopp, Ankunft ca. '+Math.round(a100)+' %</div>'}
 if(need)h+='<div class="sub">Ohne Laden kämst du mit ca. '+Math.round(arr)+' % an'+(arr<5?' – das reicht nicht sicher':' – unter der Reserve von '+RES+' %')+'.</div>';
 h+='<div class="tag g">Ankunft ca. '+lo+'–'+hi+' %</div>';
 h+='<div class="sub" style="margin-top:6px"><b>Grundlage:</b> im Schnitt '+(e*100).toFixed(1)+' kWh/100 km ('+Math.round(D.ab)+' km Autobahn mit '+spd+' km/h: '+D.eab.toFixed(1)+', '+Math.round(R.km-D.ab)+' km Landstraße/Stadt: '+D.erest.toFixed(1)+') bei '+Math.round(T)+' °C'+(c.w.ok?(c.w.far?' (Datum liegt außerhalb der 7-Tage-Vorhersage, Wert von heute)':' (Wettervorhersage Open-Meteo)'):' (Wetter nicht erreichbar, Ersatzwert)')+', '+(c.el?'Höhenprofil (Open-Meteo) eingerechnet':'Höhe nicht eingerechnet')+', '+bat.n+(KF()!=1?', dein Lernfaktor '+KF().toFixed(2):'')+'. Wind '+(c.w.w>25?'stark ('+Math.round(c.w.w)+' km/h, kostet zusätzlich, Spanne eher unten)':'nicht eingerechnet')+'. Ladezeit mit Ladekurve, bei Kälte langsamer. Umwege: '+(umOk?'echte Fahrzeit (OSRM)':'nur geschätzt (Server nicht erreichbar)')+'. <b>Ungeprüft</b>: Werte sind Näherungen, nach der Fahrt unter „Meine“ den echten Stand eintragen.</div>'+
  '<div class="sub">'+res.length+' Ladeorte bis 3 km an der Strecke mit deinen Filtern.</div></div>';
 if(P.warn)h+='<div class="honest">'+esc(P.warn)+'</div>';
 P.stops.forEach(function(st,i){var x=st.x;
  h+='<div class="sub" style="margin:12px 0 0;font-weight:700;color:var(--ac)">Stopp '+(i+1)+' · Ankunft ca. '+Math.max(0,Math.round(st.arr-3))+'–'+Math.round(st.arr+3)+' % → laden auf '+st.tgt+' % (ca. '+st.min+' min)</div>'+card(x.s,x);
  if(st.alt.length)h+='<div class="sub" style="margin:4px 0 0;font-weight:700">'+(x.s[2]=='Tesla'?'Alternative Drittanbieter in der Nähe':'Alternative Supercharger in der Nähe')+'</div>'+st.alt.map(function(y){return card(y.s,y)}).join('')});
 LAST={pred:P.end,soc:soc,stops:P.stops.length};
 $('rsum').innerHTML='<div class="card"><div class="stat"><span class="big">'+Math.round(R.km)+' km</span><span>ca. '+Math.floor(r.min/60)+' h '+Math.round(r.min%60)+' min</span></div><div class="sub">'+res.length+' Ladeorte bis 3 km an der Strecke · <span class="kind t">SUPERCHARGER</span><span class="kind d">DRITTANBIETER</span></div></div>';$('rplan').innerHTML='<details class="plan"><summary>Ladeplan mit Akku &amp; Tempo (Zusatz, optional)</summary>'+h+'</details>';$('rform').style.display='none';$('chg').style.display='block';
 $('rlist').innerHTML='<div class="sub" style="margin:12px 0 0;font-weight:700">Alle Ladeorte an der Strecke ('+res.length+')</div>'+(res.slice(0,150).map(function(x){return card(x.s,x)}).join('')||'<div class="honest">Nichts gefunden – Filter lockern.</div>')+(res.length>150?'<div class="hint">Nur die ersten 150 gezeigt, Karte zeigt alle.</div>':'');
 var pk={};P.stops.forEach(function(st){pk[key(st.x.s)]=1});
 res.forEach(function(x){mk(x.s,pk[key(x.s)]?10:5)});
 $('p-route').scrollTo({top:0});meView()}
var LAST=null;
var LOG=[['v0.6.0 · 23.12.2026','Prüfung: Verbrauch rechnet Autobahn mit dem gewählten Tempo (vorher Mischtempo, zu optimistisch). Umwege als echte Fahrzeit, Rastanlagen der Gegenrichtung erkannt. Betreiber-Namen berichtigt (Hamburger Energiewerke war fälschlich EWE Go, Aral pulse, mblty). Leistung = CCS-Stecker. Reserve am Ziel 15 %. Belegungs-Link sucht an den Koordinaten.'],['v0.5.2 · 21.12.2026','Logo Kieker-Auge.'],['v0.5.0 · 21.12.2026','MultiPass-Stufen je Betreiber und Filter.'],['v0.4.0 · 21.12.2026','Schlanke Startansicht, Ladeorte zuerst.'],['v0.3.0 · 21.12.2026','Ladeplan mit Wetter, Höhe, Ladekurve.']];
$('chg').onclick=function(){$('rform').style.display='block';$('chg').style.display='none'};
// Nähe
$('nearbtn').onclick=function(){var c=map.getCenter(),a=[];ST.forEach(function(s){if(fok(s)){var d=hav(c.lat,c.lng,s[0],s[1]);if(d<40)a.push({s:s,d:d})}});a.sort(function(x,y){return x.d-y.d});
 $('nlist').innerHTML=a.slice(0,25).map(function(x){return card(x.s,{km:x.d,d:null})}).join('')||'<div class="honest">Keine Treffer im Umkreis von 40 km.</div>'};
// Tabs
document.querySelectorAll('nav button').forEach(function(b){b.onclick=function(){document.querySelectorAll('nav button').forEach(function(x){x.classList.remove('on')});b.classList.add('on');document.querySelectorAll('.pane').forEach(function(p){p.classList.remove('on')});$('p-'+b.dataset.t).classList.add('on')}});
document.querySelectorAll('#flt .chip').forEach(function(c){c.onclick=function(){var k=c.dataset.f;F[k]=F[k]?0:1;c.classList.toggle('on')}});
// Anbieter-Übersicht
function provView(){var rows=Object.keys(PROV).map(function(k){var p=PROV[k];return'<tr><td><b>'+esc(p.n)+'</b><br><span class="tag '+(p.conf=='o'?'g':'w')+'">'+(p.conf=='o'?'offiziell gelesen':'unbestätigt')+'</span></td><td>'+esc(p.acc)+'<br><span class="sub">'+esc(p.price)+'</span><br><span class="sub">Quelle: <a href="'+p.link+'" target="_blank" rel="noopener">'+esc(p.src)+'</a>, Stand '+STAND+'</span></td></tr>'}).join('');
 $('p-pay').innerHTML='<div class="card"><h3>Geht meine Tesla-Karte? Ja, über MultiPass</h3><div class="sub">Laut Tesla (Support-Seite, gelesen '+STAND+'): Tesla-Besitzer sind automatisch registriert. Aktivieren: Tesla-App → Zahlungen verwalten → Tesla MultiPass (Schlüsselkarte freischalten). Laden starten: Schlüsselkarte an der Säule antippen oder Ladeplatz in der Tesla-App wählen. Bezahlt wird mit deiner Standard-Zahlungsart im Tesla-Konto, der Preis ist der des Betreibers. Nicht möglich: Ladekarten anderer Anbieter damit bezahlen.</div><div class="honest">Welche Säulen mitmachen, ist nicht belegt. Dein Auto zeigt sie: Navigation → Einstellungen → „Ladestationen von Drittanbietern anzeigen“. Dort siehst du auch gleich, ob es für dich geht.</div><a class="btn s" style="display:block;text-align:center;line-height:48px;text-decoration:none" href="https://www.tesla.com/de_de/support/charging/ev-roaming/tesla-multipass" target="_blank" rel="noopener">Tesla-Seite zu MultiPass</a></div>'+
 '<div class="card"><h3>Anbieter im Überblick</h3><table>'+rows+'</table></div>'+
 '<div class="card"><h3>Ohne Konto bezahlen</h3><div class="sub">Neue Schnelllader ab 50 kW müssen seit 14.04.2025 Kartenzahlung bieten (EU-Regel AFIR). In den Karten steht „Karte am Leser“ oder „QR-Code“ nach den Angaben im Register. Das Register sagt nicht, ob die Säule wirklich gerade funktioniert.</div></div>'+
 '<div class="honest">Preise ändern sich oft. „Unbestätigt“ heißt: nur aus Ratgebern (elektronik-zeit.de, hh-autos.com, schmidtisblog.de), nicht beim Anbieter selbst abrufbar. Immer den Preis in App oder Auto vor dem Start prüfen.</div>'}
// Meine: Zugänge + Favoriten
function favFix(){var ch=0;Object.keys(FAV).forEach(function(k){if(SM[k])return;var a=k.split(','),best=.2,bs=null;ST.forEach(function(s){if(Math.abs(s[0]-a[0])>.01||Math.abs(s[1]-a[1])>.01)return;var d=hav(+a[0],+a[1],s[0],s[1]);if(d<best){best=d;bs=s}});if(bs){delete FAV[k];FAV[key(bs)]=1;ch=1}});if(ch)localStorage.setItem('lk_fav',JSON.stringify(FAV))}
function meView(){var h='<div class="card"><h3>Was habe ich schon?</h3><div class="sub">Einmal ankreuzen, dann zeigt jede Säule „Sofort möglich“, wenn es für dich geht. Nur auf diesem Gerät gespeichert.</div>'+ACC_DEF.map(function(a){return'<label class="chk"><input type="checkbox" data-a="'+a[0]+'"'+(ACC[a[0]]?' checked':'')+'>'+esc(a[1])+'</label>'}).join('')+'</div>';
 var ks=Object.keys(FAV).filter(function(k){return SM[k]});
 h+='<div class="card"><h3>Favoriten ('+ks.length+')</h3><div class="sub">Mit dem Stern bei einer Säule hinzufügen. Nur auf diesem Gerät.</div></div>'+ks.map(function(k){return card(SM[k],null)}).join('');
 h+='<div class="card"><h3>Nachlernen</h3><div class="sub">Nach der Fahrt den echten Ankunftsstand eintragen, die App passt ihren Verbrauchsfaktor an (nur auf diesem Gerät). Aktuell: '+KF().toFixed(2)+(LAST?'. Letzte Rechnung: Ankunft ca. '+Math.round(LAST.pred)+' % bei Start '+LAST.soc+' %.':'. Erst eine Strecke berechnen.')+'</div>'+(LAST?'<label>Echter Ankunftsstand (%)</label><input id="real" type="number" min="0" max="100"><button class="btn" id="learn">Faktor anpassen</button>':'')+'<button class="btn s" id="kreset" style="margin-top:8px;width:100%">Faktor zurücksetzen</button></div>';$('p-me').innerHTML=h;var lb=$('learn');if(lb)lb.onclick=function(){var rl=+$('real').value;if(isNaN(rl)||!$('real').value)return;var bat=BAT[$('bat').value];var pu=(LAST.soc-LAST.pred),ru=(LAST.soc-rl);if(LAST.stops>0){alert('Mit Ladestopps ist die Auswertung ungenau, trag den Stand nur für Fahrten ohne Stopp ein oder wiederhole je Etappe.');return}if(pu<5)return;var k=KF()*(1+.5*(ru/pu-1));k=Math.max(.7,Math.min(1.5,k));localStorage.setItem('lk_k',k.toFixed(3));meView()};var kr=$('kreset');if(kr)kr.onclick=function(){localStorage.removeItem('lk_k');meView()};$('p-me').querySelectorAll('input[data-a]').forEach(function(c){c.onchange=function(){ACC[c.dataset.a]=c.checked?1:0;saveAcc()}})}
function info(){$('p-info').innerHTML='<div class="card"><h3>Datenquellen</h3><table><tr><td>Standorte, Leistung, Zahlungsarten</td><td>Bundesnetzagentur Ladesäulenregister, Stand '+esc(META.stand)+', '+META.anzahl+' Ladeorte ≥50 kW mit CCS. Lizenz CC BY 4.0, „Bundesnetzagentur.de“.</td></tr><tr><td>Karte, Route</td><td>OpenStreetMap, Routing OSRM (öffentlicher Demo-Server), Orte Nominatim, Umgebung per Overpass.</td></tr><tr><td>Frei/besetzt</td><td><span class="tag w">nicht live</span> Tesla bietet keine öffentliche Schnittstelle. Offene Live-Daten gibt es über die Mobilithek, dort braucht man ein Konto mit Organisation und ein Zertifikat. Für eine Web-App ohne eigenen Server nicht machbar, deshalb hier nicht eingebaut. Live siehst du es im Tesla-Navi (Supercharger) und in Google Maps.</td></tr><tr><td>Preise</td><td>Mit Quelle und Stand in „Anbieter“.</td></tr></table></div><div class="card"><h3>Ladeplan</h3><div class="sub">Am Lader nie unter 10 %, am Ziel mindestens 15 %, laden bis höchstens 80 % (mehr nur, wenn es sonst nicht reicht), Stopps möglichst ab 100 kW. Autobahn-Abschnitte rechnen mit deinem gewählten Tempo, der Rest mit Straßentempo. Umweg = echte Mehr-Fahrzeit (Start → Lader → Ziel gegen direkt, OSRM); nur wenn der Server nicht antwortet, wird aus der Luftlinie geschätzt. Leistung = was ein Auto am CCS-Stecker bekommt.</div></div><div class="card"><h3>Logbuch</h3><div class="sub">'+LOG.map(function(l){return '<b>'+l[0]+'</b> '+esc(l[1])}).join('<br>')+'</div></div><div class="card"><div class="sub">LadeKieker v'+VER+' · unabhängig, nicht von Tesla.</div></div>'}
fetch('stationen.json').then(function(r){return r.json()}).then(function(j){ST=j.s;META=j.meta;ST.forEach(function(s){SM[key(s)]=s});favFix();provView();meView();info();drawAll();if(location.hash=='#test'){$('from').value='Berlin';$('to').value='Hamburg';$('go').click()}if(location.hash=='#test2'){$('from').value='München';$('to').value='Hamburg';$('go').click()}});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');

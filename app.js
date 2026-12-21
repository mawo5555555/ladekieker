var VER='0.1.2';
var $=function(i){return document.getElementById(i)};
var ST=[],META={},ROUTE=null,SEL=null;
var F={tesla:1,ionity:1,more:1,adhoc:0};
var PRICE={
 'Tesla':'ca. 0,34–0,42 €/kWh für dein Tesla (Preis steht in der Tesla-App)',
 'IONITY':'ad hoc ca. 0,69–0,80 €/kWh',
 'EnBW':'ad hoc ca. 0,79 €/kWh (mit Tarif deutlich weniger)',
 'Fastned':'ca. 0,69 €/kWh',
 'Aral pulse':'ca. 0,62 €/kWh (mit Konto), 0,79 € ohne'
};
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function cls(b){return b=='Tesla'?'tesla':b=='IONITY'?'ionity':'more'}
function col(b){return b=='Tesla'?'#ff5d5d':b=='IONITY'?'#b27bff':'#4aa8ff'}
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
function fok(s){var c=cls(s[2]);if(!F[c])return false;if(F.adhoc&&!(s[5]||s[6]||s[2]=='Tesla'))return false;return s[3]>=+$('mode').value}
function tags(s){var t='<span class="tag">'+s[3]+' kW</span><span class="tag">'+s[4]+' Punkte</span>';
 if(s[2]=='Tesla')t+='<span class="tag g">Tesla-App, ohne Anmeldung</span>';
 if(s[5])t+='<span class="tag g">Karte (NFC)</span>';
 if(s[6])t+='<span class="tag b">Online/QR</span>';
 if(s[7])t+='<span class="tag g">kostenlos</span>';
 if(!s[5]&&!s[6]&&s[2]!='Tesla')t+='<span class="tag w">Zahlung unklar</span>';
 return t}
function nav(s){var q=s[0]+','+s[1];return '<div class="row" style="margin-top:8px"><a class="btn s" style="text-align:center;line-height:48px;text-decoration:none" href="https://maps.apple.com/?daddr='+q+'&dirflg=d" target="_blank">Apple Karten</a><a class="btn s" style="text-align:center;line-height:48px;text-decoration:none" href="https://www.google.com/maps/dir/?api=1&destination='+q+'&travelmode=driving" target="_blank">Google Maps</a><button class="btn s" onclick="cp(\''+q+'\',this)">Koordinaten</button></div>'}
window.cp=function(t,b){if(navigator.clipboard)navigator.clipboard.writeText(t);b.textContent='kopiert ✓'};
function card(s,x){return '<div class="card"><div class="stat"><span class="big">'+(x&&x.km!=null?Math.round(x.km)+' km':'')+'</span><h3>'+esc(s[2])+' · '+esc(s[8])+'</h3></div><div class="sub">'+esc(s[9])+(x&&x.d!=null?' · '+(x.d<.8?'direkt an der Strecke':'ca. +'+Math.max(1,Math.round(x.d*2*1.4/ 0.8))+' min Umweg ('+x.d.toFixed(1)+' km abseits)'):'')+'</div><div>'+tags(s)+'</div><div class="sub">'+esc(PRICE[s[2]]||'Preis: an der Säule/per QR, hier nicht bekannt')+'</div><div class="sub">Belegung: nicht live (kein offener Live-Dienst, siehe Info)</div>'+(x&&x.rec?'<div class="tag g">Empfohlener Ladebereich</div>':'')+nav(s)+'</div>'}
function show(s){SEL=s;L.popup({maxWidth:300}).setLatLng([s[0],s[1]]).setContent('<b>'+esc(s[2])+'</b> '+esc(s[8])+'<br>'+s[3]+' kW · '+s[4]+' Punkte').openOn(map)}
// Route
function seg(p,a,b,c,d){}
function nearest(R,la,lo){var best=1e9,bi=0,k=Math.cos(la*Math.PI/180);for(var i=0;i<R.p.length;i+=1){var dy=(R.p[i][0]-la)*111.2,dx=(R.p[i][1]-lo)*111.2*k,d=dx*dx+dy*dy;if(d<best){best=d;bi=i}}return[Math.sqrt(best),bi]}
function geocode(q){if(/^-?\d+\.\d+,\s*-?\d+\.\d+$/.test(q)){var a=q.split(',');return Promise.resolve([+a[0],+a[1]])}
 return fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=de&q='+encodeURIComponent(q)).then(function(r){return r.json()}).then(function(j){if(!j.length)throw new Error('Ort nicht gefunden: '+q);return[+j[0].lat,+j[0].lon]})}
var GPS=null;$('from').value=localStorage.getItem('sl_f')||'';$('to').value=localStorage.getItem('sl_t')||'';
$('gps').onclick=function(){navigator.geolocation.getCurrentPosition(function(p){GPS=[p.coords.latitude,p.coords.longitude];$('from').value=GPS[0].toFixed(4)+','+GPS[1].toFixed(4)},function(){alert('Standort nicht erlaubt')})};
function getRoute(){var f=$('from').value.trim(),t=$('to').value.trim();
 if(!f||!t)return Promise.reject(new Error('Start und Ziel eingeben'));
 localStorage.setItem('sl_f',f);localStorage.setItem('sl_t',t);
 return Promise.all([geocode(f),geocode(t)]).then(function(c){return fetch('https://router.project-osrm.org/route/v1/driving/'+c[0][1]+','+c[0][0]+';'+c[1][1]+','+c[1][0]+'?overview=full&geometries=polyline').then(function(r){return r.json()})}).then(function(d){if(d.code!='Ok')throw new Error('Keine Route');var r=d.routes[0];return{poly:r.geometry,km:r.distance/1000,min:r.duration/60}})}
$('go').onclick=function(){var b=$('go');b.textContent='Rechne …';$('rlist').innerHTML='';
 getRoute().then(function(r){doRoute(r);b.textContent='Strecke berechnen'}).catch(function(e){b.textContent='Strecke berechnen';$('rsum').innerHTML='<div class="honest">'+esc(e.message)+'.</div>'})};
function doRoute(r){var p=dec(r.poly),cum=[0];for(var i=1;i<p.length;i++)cum.push(cum[i-1]+hav(p[i-1][0],p[i-1][1],p[i][0],p[i][1]));
 var R={p:p,cum:cum,km:cum[cum.length-1]};ROUTE=R;rteL.clearLayers();allL.clearLayers();
 L.polyline(p,{color:'#3ddc97',weight:5,opacity:.85}).addTo(rteL);map.fitBounds(L.polyline(p).getBounds(),{padding:[20,20]});
 var mnla=1e9,mxla=-1e9,mnlo=1e9,mxlo=-1e9;p.forEach(function(q){mnla=Math.min(mnla,q[0]);mxla=Math.max(mxla,q[0]);mnlo=Math.min(mnlo,q[1]);mxlo=Math.max(mxlo,q[1])});
 var W=3,res=[];for(var i=0;i<ST.length;i++){var s=ST[i];if(s[0]<mnla-.05||s[0]>mxla+.05||s[1]<mnlo-.08||s[1]>mxlo+.08||!fok(s))continue;var n=nearest(R,s[0],s[1]);if(n[0]<=W)res.push({s:s,d:n[0],km:cum[n[1]]})}
 var soc=+$('soc').value,rng=+$('rng').value,arr=soc-R.km/rng*100,need=arr<10;
 var lo=need?Math.max(0,(soc-45)/100*rng):-1,hi=need?(soc-12)/100*rng:-1;
 res.forEach(function(x){x.rec=need&&x.km>=lo&&x.km<=hi&&x.s[3]>=100});
 res.sort(function(a,b){return a.km-b.km});
 var h='<div class="card"><div class="stat"><span class="big">'+Math.round(R.km)+' km</span><span>ca. '+Math.floor(r.min/60)+' h '+Math.round(r.min%60)+' min</span></div>';
 h+=need?'<div class="tag w">Ankunft nur ca. '+Math.max(0,Math.round(arr))+' % → Ladestopp nötig</div>':'<div class="tag g">Ankunft ca. '+Math.round(arr)+' % – ohne Ladestopp machbar</div>';
 h+='<div class="sub">'+res.length+' Ladeorte bis 3 km an der Strecke mit deinen Filtern. Autobahn-Nähe = Abstand zur Route.</div></div>';
 var best=res.filter(function(x){return x.rec}).sort(function(a,b){return (b.s[2]=='Tesla')-(a.s[2]=='Tesla')||b.s[3]-a.s[3]}).slice(0,3);
 if(best.length)h+='<div class="sub" style="margin:10px 0 0;font-weight:700;color:var(--ac)">Beste Ladestopps (nach Akku-Stand passend)</div>'+best.map(function(x){return card(x.s,x)}).join('')+'<div class="sub" style="margin:10px 0 0;font-weight:700">Alle Ladeorte an der Strecke</div>';
 $('rsum').innerHTML=h;$('rform').style.display='none';$('chg').style.display='block';
 $('rlist').innerHTML=res.map(function(x){return card(x.s,x)}).join('')||'<div class="honest">Nichts gefunden – Filter lockern.</div>';
 res.forEach(function(x){mk(x.s,x.rec?9:6)});
 $('p-route').scrollTo({top:0})}
$('chg').onclick=function(){$('rform').style.display='block';$('chg').style.display='none'};
// Nähe
$('nearbtn').onclick=function(){var c=map.getCenter(),a=[];ST.forEach(function(s){if(fok(s)){var d=hav(c.lat,c.lng,s[0],s[1]);if(d<40)a.push({s:s,d:d})}});a.sort(function(x,y){return x.d-y.d});
 $('nlist').innerHTML=a.slice(0,25).map(function(x){return card(x.s,{km:x.d,d:null})}).join('')||'<div class="honest">Keine Treffer im Umkreis von 40 km.</div>'};
// Tabs
document.querySelectorAll('nav button').forEach(function(b){b.onclick=function(){document.querySelectorAll('nav button').forEach(function(x){x.classList.remove('on')});b.classList.add('on');document.querySelectorAll('.pane').forEach(function(p){p.classList.remove('on')});$('p-'+b.dataset.t).classList.add('on')}});
document.querySelectorAll('#flt .chip').forEach(function(c){c.onclick=function(){var k=c.dataset.f;F[k]=F[k]?0:1;c.classList.toggle('on')}});
// Texte
$('p-pay').innerHTML='<div class="card"><h3>So lädst du als Tesla-Fahrer</h3><table>'+
'<tr><th>Wo</th><th>Wie</th></tr>'+
'<tr><td><b>Tesla Supercharger</b></td><td>Stecker einstecken, Abrechnung über dein Tesla-Konto. Keine neue Anmeldung.</td></tr>'+
'<tr><td><b>Fremde Säulen, ohne Konto</b></td><td>Seit der EU-Regel AFIR (ab 14.04.2025) müssen neue Schnelllader ab 50 kW Kartenzahlung bieten. Bei „Karte (NFC)“ in der Liste einfach EC-/Kreditkarte vorhalten. „Online/QR“ = Bezahlseite per QR-Code, meist ohne Konto, aber Daten eingeben.</td></tr>'+
'<tr><td><b>Tesla-App an fremden Säulen</b></td><td><span class="tag w">nicht belegt</span> Ich habe keine verlässliche Quelle gefunden, dass die Tesla-App an Säulen anderer Anbieter bezahlt. Nicht darauf verlassen.</td></tr>'+
'<tr><td><b>Roaming-Karte (EnBW, Aral pulse, Maingau)</b></td><td>Für Fremdsäulen sinnvoll, Registrierung 5–10 min online, Preis in der App vor dem Start prüfen. An Tesla-Superchargern laut Ratgeber 2026 nur an wenigen Standorten, Tesla-App ist dort zuverlässiger.</td></tr></table></div>'+
'<div class="card"><h3>Richtpreise (€/kWh)</h3><table><tr><th>Anbieter</th><th>Preis</th></tr>'+Object.keys(PRICE).map(function(k){return'<tr><td>'+k+'</td><td>'+PRICE[k]+'</td></tr>'}).join('')+'</table><div class="honest">Stand 21.12.2026, aus Ratgebern und Preistabellen (elektronik-zeit.de, schmidtisblog.de, hh-autos.com). Quellen widersprechen sich teils (IONITY 0,69 oder 0,79–0,80 €). Immer den Preis in der App/Säule vor dem Start prüfen.</div></div>'+
'<div class="card"><h3>Tipp</h3><div class="sub">Im Winter mit Autobahn-Tempo reichen 90 % oft knapp. Karte (NFC) als Notfalloption ins Auto, Ladestopp lieber bei 100 kW+ planen.</div></div>';
function info(){$('p-info').innerHTML='<div class="card"><h3>Datenquellen</h3><table><tr><td>Standorte, Leistung, Zahlungsarten</td><td>Bundesnetzagentur Ladesäulenregister, Stand '+esc(META.stand)+', '+META.anzahl+' Ladeorte ≥50 kW mit CCS. Lizenz CC BY 4.0, „Bundesnetzagentur.de“.</td></tr><tr><td>Karte, Route</td><td>OpenStreetMap, Routing OSRM (öffentlicher Demo-Server), Orte Nominatim.</td></tr><tr><td>Belegung live</td><td><span class="tag w">fehlt in v0.1</span> Tesla bietet keine öffentliche Belegungs-Schnittstelle für Dritte. Offene Live-Daten gibt es über die Mobilithek (AFIR), dort ist eine kostenlose Anmeldung nötig.</td></tr><tr><td>Preise</td><td>Richtwerte mit Datum, keine Echtzeitpreise.</td></tr></table></div><div class="card"><h3>Umweg-Schätzung</h3><div class="sub">Luftlinie zur Route, hochgerechnet auf Fahrstrecke. Echte Abfahrten kennt v0.1 nicht.</div></div><div class="card"><div class="sub">Stromlotse v'+VER+' · unabhängig, nicht von Tesla.</div></div>'}
fetch('stationen.json').then(function(r){return r.json()}).then(function(j){ST=j.s;META=j.meta;info();drawAll();if(location.hash=='#test'){$('from').value='Berlin';$('to').value='Hamburg';$('go').click()}});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');

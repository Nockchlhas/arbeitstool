// Gemeinsam genutzt von index.html, sw.js und .github/scripts/wecken.js
(function(g){
const p2=n=>String(n).padStart(2,'0');
const isoD=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const addD=(s,n)=>{const d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return isoD(d)};
function ostern(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=b>>2,e=b%4,f=Math.floor((b+8)/25),h=(19*a+b-d-Math.floor((b-f+1)/3)+15)%30,i=c>>2,k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),q=h+l-7*m+114;return y+'-'+p2(Math.floor(q/31))+'-'+p2(q%31+1)}
// Gesetzliche Feiertage in Berlin: Name oder ''
function feiertag(s){const y=+s.slice(0,4),o=ostern(y),fest={'01-01':'Neujahr','03-08':'Frauentag','05-01':'Tag der Arbeit','10-03':'Tag der Deutschen Einheit','12-25':'1. Weihnachtstag','12-26':'2. Weihnachtstag'}[s.slice(5)];
 if(fest)return fest;if(s=='2028-06-17')return 'Jahrestag 17. Juni 1953';
 for(const [n,t] of [[-2,'Karfreitag'],[1,'Ostermontag'],[39,'Christi Himmelfahrt'],[50,'Pfingstmontag']])if(addD(o,n)==s)return t;return ''}
// Berliner Schulferien bis Sommer 2030 (Quelle: OpenHolidays). Sie sind Arbeitstage und werden nur angezeigt.
const FERIEN=`2026-12-23 2027-01-02 Weihnachtsferien
2027-02-01 2027-02-06 Winterferien
2027-03-22 2027-04-02 Osterferien
2027-05-18 2027-05-19 Pfingstferien
2027-07-01 2027-08-14 Sommerferien
2027-10-11 2027-10-23 Herbstferien
2027-12-22 2027-12-31 Weihnachtsferien
2028-01-31 2028-02-05 Winterferien
2028-04-10 2028-04-22 Osterferien
2028-06-01 2028-06-02 Pfingstferien
2028-07-01 2028-08-12 Sommerferien
2028-10-02 2028-10-14 Herbstferien
2028-12-22 2029-01-02 Weihnachtsferien
2029-01-29 2029-02-03 Winterferien
2029-03-26 2029-04-06 Osterferien
2029-05-22 2029-05-25 Pfingstferien
2029-07-01 2029-08-11 Sommerferien
2029-10-01 2029-10-12 Herbstferien
2029-12-21 2030-01-04 Weihnachtsferien
2030-02-04 2030-02-09 Winterferien
2030-04-15 2030-04-26 Osterferien
2030-06-07 2030-06-07 Pfingstferien
2030-07-04 2030-08-17 Sommerferien`.split('\n').map(z=>z.split(' '));
const ferien=s=>(FERIEN.find(f=>f[0]<=s&&s<=f[1])||[])[2]||'';
const frei=s=>feiertag(s)||({0:'Sonntag',6:'Samstag'}[new Date(s+'T12:00').getDay()]||'');
const arbeitstagAb=(s,r)=>{while(frei(s))s=addD(s,r);return s};
const istArbeitstag=s=>!frei(s);
function tageBisArbeitstag(s){let n=1;while(!istArbeitstag(addD(s,n)))n++;return n}
function uebersicht(items,heute){
 const o=items.filter(i=>!i.del&&!i.done).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
 const u=o.filter(i=>i.date<heute),h=o.filter(i=>i.date==heute),f=o.filter(i=>i.type=='frist').length;
 const bis=addD(heute,tageBisArbeitstag(heute)),w=o.filter(i=>i.date>heute&&i.date<bis);
 const kurz=s=>s.slice(8)+'.'+s.slice(5,7)+'.';
 if(!o.length)return{title:'Nichts zu tun',body:'Keine offenen Einträge.'};
 const rest='Insgesamt offen: '+o.length+(f?' (davon '+f+(f==1?' Frist)':' Fristen)'):'');
 if(!u.length&&!h.length&&!w.length)return{title:'Heute nichts zu tun',body:'Nächster Termin '+kurz(o[0].date)+': '+o[0].title+'\n'+rest};
 const l=[...u,...h,...w],z=l.slice(0,4).map(i=>(i.date<heute?'seit '+kurz(i.date):i.date==heute?'heute':'am '+kurz(i.date))+': '+i.title);
 if(l.length>4)z.push('und '+(l.length-4)+' weitere');
 return{title:[u.length&&u.length+' überfällig',h.length&&h.length+' heute fällig',w.length&&w.length+' vor dem nächsten Arbeitstag'].filter(Boolean).join(', '),body:z.concat(rest).join('\n')}}
// IndexedDB: Fotos und eine Kopie der Einträge, die der Service Worker lesen kann
let dbp;
function db(){return dbp||(dbp=new Promise((ok,no)=>{const r=indexedDB.open('arbeitstool',1);r.onupgradeneeded=()=>{r.result.createObjectStore('fotos');r.result.createObjectStore('kv')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}).catch(e=>{dbp=null;throw e}))}
async function tx(st,mode,fn){const d=await db();return new Promise((ok,no)=>{const t=d.transaction(st,mode),r=fn(t.objectStore(st));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>no(t.error)})}
const S={get:(st,k)=>tx(st,'readonly',s=>s.get(k)),put:(st,k,v)=>tx(st,'readwrite',s=>s.put(v,k)),del:(st,k)=>tx(st,'readwrite',s=>s.delete(k)),keys:st=>tx(st,'readonly',s=>s.getAllKeys())};
const X={isoD,addD,feiertag,ferien,frei,arbeitstagAb,istArbeitstag,tageBisArbeitstag,uebersicht,S};
if(typeof module!='undefined')module.exports=X;else g.AT=X;
})(typeof self!='undefined'?self:this);

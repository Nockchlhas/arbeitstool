// Gemeinsam genutzt von index.html, sw.js und .github/scripts/wecken.js
(function(g){
const p2=n=>String(n).padStart(2,'0');
const isoD=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const addD=(s,n)=>{const d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return isoD(d)};
function ostern(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=b>>2,e=b%4,f=Math.floor((b+8)/25),h=(19*a+b-d-Math.floor((b-f+1)/3)+15)%30,i=c>>2,k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),q=h+l-7*m+114;return y+'-'+p2(Math.floor(q/31))+'-'+p2(q%31+1)}
// Nur bundesweite Feiertage
function feiertag(s){const y=+s.slice(0,4),o=ostern(y);return ['01-01','05-01','10-03','12-25','12-26'].includes(s.slice(5))||[-2,1,39,50].some(n=>addD(o,n)==s)}
function istArbeitstag(s){const w=new Date(s+'T12:00').getDay();return w>0&&w<6&&!feiertag(s)}
function tageBisArbeitstag(s){let n=1;while(!istArbeitstag(addD(s,n)))n++;return n}
function uebersicht(items,heute){
 const o=items.filter(i=>!i.del&&!i.done).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
 const u=o.filter(i=>i.date<heute),h=o.filter(i=>i.date==heute),f=o.filter(i=>i.type=='frist').length;
 const kurz=s=>s.slice(8)+'.'+s.slice(5,7)+'.';
 if(!o.length)return{title:'Nichts zu tun',body:'Keine offenen Einträge.'};
 const rest='Insgesamt offen: '+o.length+(f?' (davon '+f+(f==1?' Frist)':' Fristen)'):'');
 if(!u.length&&!h.length)return{title:'Heute nichts zu tun',body:'Nächster Termin '+kurz(o[0].date)+': '+o[0].title+'\n'+rest};
 const l=[...u,...h],z=l.slice(0,4).map(i=>(i.date<heute?'seit '+kurz(i.date):'heute')+': '+i.title);
 if(l.length>4)z.push('und '+(l.length-4)+' weitere');
 return{title:[u.length&&u.length+' überfällig',h.length&&h.length+' heute fällig'].filter(Boolean).join(', '),body:z.concat(rest).join('\n')}}
// IndexedDB: Fotos und eine Kopie der Einträge, die der Service Worker lesen kann
let dbp;
function db(){return dbp||(dbp=new Promise((ok,no)=>{const r=indexedDB.open('arbeitstool',1);r.onupgradeneeded=()=>{r.result.createObjectStore('fotos');r.result.createObjectStore('kv')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}).catch(e=>{dbp=null;throw e}))}
async function tx(st,mode,fn){const d=await db();return new Promise((ok,no)=>{const t=d.transaction(st,mode),r=fn(t.objectStore(st));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>no(t.error)})}
const S={get:(st,k)=>tx(st,'readonly',s=>s.get(k)),put:(st,k,v)=>tx(st,'readwrite',s=>s.put(v,k)),del:(st,k)=>tx(st,'readwrite',s=>s.delete(k)),keys:st=>tx(st,'readonly',s=>s.getAllKeys())};
const X={isoD,istArbeitstag,tageBisArbeitstag,uebersicht,S};
if(typeof module!='undefined')module.exports=X;else g.AT=X;
})(typeof self!='undefined'?self:this);

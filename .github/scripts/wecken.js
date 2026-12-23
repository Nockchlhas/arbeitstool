// Schickt dem Handy ein leeres Wecksignal (Web Push ohne Inhalt). Es werden keine Einträge übertragen.
const crypto=require('crypto'),{istArbeitstag}=require('../../gemeinsam.js');
const b64=x=>Buffer.from(x).toString('base64url');
function auftrag(cfg,now=Date.now()){
 const u=new URL(cfg.endpoint);if(u.protocol!='https:')throw new Error('endpoint');
 const kopf=b64(JSON.stringify({typ:'JWT',alg:'ES256'}))+'.'+b64(JSON.stringify({aud:u.origin,exp:Math.floor(now/1000)+12*3600,sub:'https://nockchlhas.github.io/arbeitstool/'}));
 const sig=crypto.sign('sha256',Buffer.from(kopf),{key:crypto.createPrivateKey({key:cfg.key,format:'jwk'}),dsaEncoding:'ieee-p1363'});
 return{url:cfg.endpoint,headers:{TTL:'36000',Urgency:'high',Authorization:`vapid t=${kopf}.${b64(sig)}, k=${cfg.pub}`}};
}
// Uhrzeit aus der GitHub-Variable MELDEZEIT, erlaubt 6:00 bis 18:00 Uhr (Berlin). Ergebnis in Minuten.
function meldezeit(t){
 const m=String(t||'').trim().match(/^(\d{1,2})(?:[:.](\d{2}))?(?:\s*Uhr)?$/i),z=m&&+m[1]*60+ +(m[2]||0);
 if(m&&+(m[2]||0)<60&&z>=360&&z<=1080)return{min:z};
 return{min:435,hinweis:t?`MELDEZEIT "${t}" ist ungültig (erlaubt 6:00 bis 18:00). Es gilt 7:15 Uhr.`:''};
}
// Der Plan startet stündlich. Nur der letzte Start mit mindestens 25 Minuten Vorlauf wartet und sendet, so gleichen sich Verspätungen von GitHub aus.
// Ergebnis: Wartezeit in ms oder null (dieser Start ist nicht zuständig).
function warten(plan,min,now=new Date()){
 if(!plan)return 0;
 const teil=o=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Berlin',...o}).format(now);
 if(!istArbeitstag(teil({year:'numeric',month:'2-digit',day:'2-digit'})))return null;
 const std=(+teil({hour:'2-digit',hourCycle:'h23'})-now.getUTCHours()+24)%24,ziel=min-std*60,[pm,ph]=plan.split(' ').map(Number);
 if(Math.floor((ziel-25-pm)/60)!=ph)return null;
 return Math.max(0,ziel*60000-(now.getUTCHours()*3600+now.getUTCMinutes()*60+now.getUTCSeconds())*1000);
}
async function main(){
 if(!process.env.PUSH_CONFIG)return console.log('PUSH_CONFIG ist nicht hinterlegt, nichts zu senden.');
 const z=meldezeit(process.env.MELDEZEIT);if(z.hinweis)console.log('::warning::'+z.hinweis);
 console.log('Eingestellte Uhrzeit: '+Math.floor(z.min/60)+':'+String(z.min%60).padStart(2,'0'));
 const ms=warten(process.env.PLAN,z.min);if(ms===null)return console.log('Dieser Start ist nicht zuständig oder heute ist kein Arbeitstag.');
 let a;try{a=auftrag(JSON.parse(process.env.PUSH_CONFIG))}catch(e){throw new Error('PUSH_CONFIG ist ungültig. Code in der App neu kopieren.')}
 if(ms){console.log('Warte '+Math.round(ms/60000)+' Minuten.');await new Promise(f=>setTimeout(f,ms))}
 for(let n=1;;n++){
  let s=0;try{const r=await fetch(a.url,{method:'POST',headers:a.headers});s=r.status;if(r.ok)return console.log('Signal gesendet, Status '+s)}catch(e){}
  if(s==404||s==410)throw new Error('Anmeldung abgelaufen. In der App neu einrichten.');
  if((s>=400&&s<500&&s!=429)||n==4)throw new Error('Push-Dienst antwortet mit Status '+s);
  await new Promise(f=>setTimeout(f,n*10000));
 }
}
module.exports={auftrag,meldezeit,warten};
if(require.main===module)main().catch(e=>{console.error(e.message);process.exit(1)});

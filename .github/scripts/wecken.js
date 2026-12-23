// Schickt dem Handy ein leeres Wecksignal (Web Push ohne Inhalt). Es werden keine Einträge übertragen.
const crypto=require('crypto'),{istArbeitstag}=require('../../gemeinsam.js');
const b64=x=>Buffer.from(x).toString('base64url');
function auftrag(cfg,now=Date.now()){
 const u=new URL(cfg.endpoint);if(u.protocol!='https:')throw new Error('endpoint');
 const kopf=b64(JSON.stringify({typ:'JWT',alg:'ES256'}))+'.'+b64(JSON.stringify({aud:u.origin,exp:Math.floor(now/1000)+12*3600,sub:'https://nockchlhas.github.io/arbeitstool/'}));
 const sig=crypto.sign('sha256',Buffer.from(kopf),{key:crypto.createPrivateKey({key:cfg.key,format:'jwk'}),dsaEncoding:'ieee-p1363'});
 return{url:cfg.endpoint,headers:{TTL:'36000',Urgency:'high',Authorization:`vapid t=${kopf}.${b64(sig)}, k=${cfg.pub}`}};
}
// Zwei UTC-Zeiten im Plan (Sommer/Winter): nur die passende sendet, auch wenn GitHub verspätet startet.
function faellig(plan,now=new Date()){
 if(!plan)return true;
 const teil=o=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Berlin',...o});
 const std=(+teil({hour:'2-digit',hourCycle:'h23'}).format(now)-now.getUTCHours()+24)%24;
 return +plan.split(' ')[1]+std==7&&istArbeitstag(teil({year:'numeric',month:'2-digit',day:'2-digit'}).format(now));
}
async function main(){
 if(!process.env.PUSH_CONFIG)return console.log('PUSH_CONFIG ist nicht hinterlegt, nichts zu senden.');
 if(!faellig(process.env.PLAN))return console.log('Feiertag oder andere Jahreszeit, kein Signal.');
 let a;try{a=auftrag(JSON.parse(process.env.PUSH_CONFIG))}catch(e){throw new Error('PUSH_CONFIG ist ungültig. Code in der App neu kopieren.')}
 for(let n=1;;n++){
  let s=0;try{const r=await fetch(a.url,{method:'POST',headers:a.headers});s=r.status;if(r.ok)return console.log('Signal gesendet, Status '+s)}catch(e){}
  if(s==404||s==410)throw new Error('Anmeldung abgelaufen. In der App neu einrichten.');
  if((s>=400&&s<500&&s!=429)||n==4)throw new Error('Push-Dienst antwortet mit Status '+s);
  await new Promise(f=>setTimeout(f,n*10000));
 }
}
module.exports={auftrag,faellig};
if(require.main===module)main().catch(e=>{console.error(e.message);process.exit(1)});

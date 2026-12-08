// Geo Quizz : envoi des notifications push (invitation à un duel) via APNs (iPhone) et FCM (Android).
// Routes : POST /register {idToken, token, lang}  |  POST /duel {idToken, to, code, name, lang}
// Liaisons attendues : KV « PUSH » ; secrets APNS_KEY (contenu du .p8), APNS_KEY_ID, APNS_TEAM_ID, FCM_SA (contenu du fichier JSON du compte de service Firebase, pour Android) ; variables FIREBASE_API_KEY, BUNDLE_ID.
const CORS={"access-control-allow-origin":"*","access-control-allow-methods":"POST,OPTIONS","access-control-allow-headers":"content-type"};
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{"content-type":"application/json",...CORS}});
const TXT={
 fr:n=>["Geo Quizz",`${n} te défie en duel ! Ouvre l’app pour relever le défi.`],
 en:n=>["Geo Quizz",`${n} challenged you to a duel! Open the app to play.`],
 es:n=>["Geo Quizz",`¡${n} te desafía a un duelo! Abre la app para jugar.`],
 ar:n=>["Geo Quizz",`${n} يتحداك في مبارزة! افتح التطبيق للعب.`]
};
let jwtC=null;
const b64u=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const enc=s=>b64u(new TextEncoder().encode(s));
async function apnsJwt(env){
 const now=Math.floor(Date.now()/1e3);
 if(jwtC&&now-jwtC.t<2400)return jwtC.j;
 const pem=env.APNS_KEY.replace(/-----[^-]+-----/g,"").replace(/\s+/g,""),der=Uint8Array.from(atob(pem),c=>c.charCodeAt(0));
 const key=await crypto.subtle.importKey("pkcs8",der,{name:"ECDSA",namedCurve:"P-256"},false,["sign"]);
 const h=enc(JSON.stringify({alg:"ES256",kid:env.APNS_KEY_ID})),p=enc(JSON.stringify({iss:env.APNS_TEAM_ID,iat:now}));
 const sig=await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},key,new TextEncoder().encode(h+"."+p));
 const j=`${h}.${p}.${b64u(sig)}`;jwtC={t:now,j};return j;
}
// Android : jeton d'accès Google obtenu avec le compte de service (FCM HTTP v1), gardé en mémoire 50 min.
let fcmC=null;
async function fcmAuth(env){
 const now=Math.floor(Date.now()/1e3);
 if(fcmC&&now-fcmC.t<3000)return fcmC;
 const sa=JSON.parse(env.FCM_SA);
 const pem=String(sa.private_key).replace(/-----[^-]+-----/g,"").replace(/\s+/g,""),der=Uint8Array.from(atob(pem),c=>c.charCodeAt(0));
 const key=await crypto.subtle.importKey("pkcs8",der,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
 const h=enc(JSON.stringify({alg:"RS256",typ:"JWT"})),p=enc(JSON.stringify({iss:sa.client_email,scope:"https://www.googleapis.com/auth/firebase.messaging",aud:"https://oauth2.googleapis.com/token",iat:now,exp:now+3600}));
 const sig=await crypto.subtle.sign("RSASSA-PKCS1-v1_5",key,new TextEncoder().encode(h+"."+p));
 const r=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:"grant_type="+encodeURIComponent("urn:ietf:params:oauth:grant-type:jwt-bearer")+"&assertion="+h+"."+p+"."+b64u(sig)});
 if(!r.ok)throw new Error("fcm-auth "+r.status);
 const j=await r.json();fcmC={t:now,a:j.access_token,p:sa.project_id};return fcmC;
}
// Rend {ok,status,gone} ; gone = le jeton n'existe plus, à effacer.
async function fcmSend(env,token,title,body,code){
 const c=await fcmAuth(env);
 const res=await fetch(`https://fcm.googleapis.com/v1/projects/${c.p}/messages:send`,{method:"POST",headers:{authorization:"Bearer "+c.a,"content-type":"application/json"},body:JSON.stringify({message:{token,notification:{title,body},data:{c:String(code)},android:{priority:"HIGH",ttl:"900s",notification:{sound:"default"}}}})});
 let gone=res.status===404;
 if(!res.ok&&!gone){try{const j=await res.json();gone=JSON.stringify(j).includes("UNREGISTERED")}catch(e){}}
 return {ok:res.ok,status:res.status,gone};
}
// Vérifie le jeton de connexion Firebase du joueur et rend son identifiant.
async function who(env,idToken){
 if(!idToken||typeof idToken!=="string")return null;
 const r=await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${env.FIREBASE_API_KEY}`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({idToken})});
 if(!r.ok)return null;const j=await r.json();const u=j.users&&j.users[0];return u&&u.localId||null;
}
// Jeton iPhone (APNs) = hexadécimal ; jeton Android (FCM) = plus long, avec « : », « - » ou « _ », et sensible à la casse.
const okTok=t=>typeof t==="string"&&/^[0-9a-fA-F]{32,200}$/.test(t);
const okFcm=t=>typeof t==="string"&&!okTok(t)&&/^[A-Za-z0-9_:-]{100,400}$/.test(t);
const okUid=u=>typeof u==="string"&&/^[A-Za-z0-9_-]{6,64}$/.test(u);
export default{
 async fetch(req,env){
  if(req.method==="OPTIONS")return new Response(null,{headers:CORS});
  if(req.method!=="POST")return J({ok:false},405);
  const path=new URL(req.url).pathname;let b;try{b=await req.json()}catch(e){return J({ok:false},400)}
  const me=await who(env,b.idToken);if(!me)return J({ok:false,e:"auth"},401);
  const lang=TXT[b.lang]?b.lang:"fr";
  if(path==="/register"){
   const fcm=okFcm(b.token);
   if(!fcm&&!okTok(b.token))return J({ok:false,e:"token"},400);
   const t=fcm?b.token:b.token.toLowerCase(),old=await env.PUSH.get("t:"+t);
   if(old&&old!==me)await env.PUSH.delete("u:"+old);
   await env.PUSH.put("u:"+me,JSON.stringify(fcm?{t,l:lang,p:"f"}:{t,l:lang}));await env.PUSH.put("t:"+t,me);
   return J({ok:true});
  }
  if(path==="/duel"){
   if(!okUid(b.to)||b.to===me||typeof b.code!=="string"||b.code.length>12)return J({ok:false,e:"args"},400);
   const lim="s:"+me+":"+b.to;if(await env.PUSH.get(lim))return J({ok:true,skipped:"rate"});
   await env.PUSH.put(lim,"1",{expirationTtl:60});
   const rec=await env.PUSH.get("u:"+b.to);if(!rec)return J({ok:true,skipped:"notoken"});
   let r;try{r=JSON.parse(rec)}catch(e){return J({ok:true,skipped:"bad"})}
   const nm=String(b.name||"Un joueur").replace(/[\u0000-\u001f<>]/g,"").slice(0,24)||"Un joueur";
   const [title,body]=(TXT[r.l]||TXT.fr)(nm);
   if(r.p==="f"){
    if(!env.FCM_SA)return J({ok:false,e:"nofcm"});
    let f;try{f=await fcmSend(env,r.t,title,body,b.code)}catch(e){return J({ok:false,e:"fcm"})}
    if(f.gone){await env.PUSH.delete("u:"+b.to);await env.PUSH.delete("t:"+r.t)}
    return J({ok:f.ok,status:f.status});
   }
   const res=await fetch(`https://api.push.apple.com/3/device/${r.t}`,{method:"POST",headers:{authorization:"bearer "+await apnsJwt(env),"apns-topic":env.BUNDLE_ID,"apns-push-type":"alert","apns-priority":"10","apns-expiration":String(Math.floor(Date.now()/1e3)+900)},body:JSON.stringify({aps:{alert:{title,body},sound:"default"},c:b.code})});
   if(res.status===410||res.status===400){await env.PUSH.delete("u:"+b.to);await env.PUSH.delete("t:"+r.t)}
   return J({ok:res.ok,status:res.status});
  }
  return J({ok:false},404);
 }
};

const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json","cache-control":"no-store"}});
export class SessionRoom{
 constructor(ctx){this.ctx=ctx;this.sockets=new Map();}
 async fetch(req){
  const u=new URL(req.url);
  if(u.pathname==="/init"&&req.method==="POST"){const {token}=await req.json();if(typeof token!=="string"||token.length<32)return json({error:"invalid token"},400);await this.ctx.storage.put("token",token);await this.ctx.storage.put("approved",false);return json({ok:true});}
  if(u.pathname!=="/ws"||req.headers.get("Upgrade")!=="websocket")return json({error:"websocket required"},426);
  const role=u.searchParams.get("role"),token=u.searchParams.get("token");
  if(!["owner","viewer"].includes(role)||token!==await this.ctx.storage.get("token"))return json({error:"unauthorized"},401);
  const pair=new WebSocketPair(),[client,server]=Object.values(pair);server.accept();this.sockets.set(role,server);
  server.addEventListener("message",async e=>{let m;try{m=JSON.parse(e.data)}catch{return server.close(1003,"invalid JSON")}
   if(role==="owner"&&m.type==="consent"&&typeof m.accepted==="boolean"){await this.ctx.storage.put("approved",m.accepted);this.send("viewer",{type:"consent-status",approved:m.accepted});return;}
   if(!await this.ctx.storage.get("approved"))return;
   if(["offer","answer","ice-candidate","stop"].includes(m.type))this.send(role==="owner"?"viewer":"owner",m);
  });
  server.addEventListener("close",()=>{this.sockets.delete(role);if(role==="owner"){this.ctx.storage.put("approved",false);this.send("viewer",{type:"consent-status",approved:false});}});
  return new Response(null,{status:101,webSocket:client});
 }
 send(role,msg){const s=this.sockets.get(role);if(s&&s.readyState===WebSocket.OPEN)s.send(JSON.stringify(msg));}
}
export default{async fetch(req,env){const u=new URL(req.url);if(u.pathname==="/health")return json({ok:true});
 if(u.pathname==="/invite"&&req.method==="POST"){if(!env.ADMIN_TOKEN||req.headers.get("Authorization")!=="Bearer "+env.ADMIN_TOKEN)return json({error:"unauthorized"},401);const sessionId=crypto.randomUUID(),bytes=crypto.getRandomValues(new Uint8Array(32)),token=[...bytes].map(b=>b.toString(16).padStart(2,"0")).join("");const stub=env.SESSIONS.get(env.SESSIONS.idFromName(sessionId));const r=await stub.fetch("https://internal/init",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({token})});if(!r.ok)return json({error:"init failed"},500);return json({workerUrl:env.PUBLIC_WORKER_URL||u.origin,sessionId,token,ownerApprovalRequired:true});}
 const parts=u.pathname.split("/");if(parts.length===4&&parts[1]==="session"&&parts[3]==="ws"&&/^[a-f0-9-]+$/i.test(parts[2])){const forwarded=new URL(req.url);forwarded.pathname="/ws";return env.SESSIONS.get(env.SESSIONS.idFromName(parts[2])).fetch(new Request(forwarded,req));}
 return json({error:"not found"},404);
}};
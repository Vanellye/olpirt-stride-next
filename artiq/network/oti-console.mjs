import { TransientFabric, VirtualContactAdapter } from "./oti-fabric.mjs";
import { DelayTolerantQueue } from "./oti-dtn.mjs";
import { BroadcastIngest, VirtualBroadcastSource } from "./oti-broadcast.mjs";
import { ProviderControlPlane } from "./oti-provider.mjs";
const $=id=>document.getElementById(id);
function report(title, detail, warning=false){const e=document.createElement("div");e.className="result"+(warning?" warn":"");const b=document.createElement("b");b.textContent=title;const p=document.createElement("p");p.className="muted";p.textContent=detail;e.append(b,p);$("out").prepend(e);}
$("run").addEventListener("click",async()=>{
 $("run").disabled=true;$("out").replaceChildren();$("state").textContent="Running local simulation…";
 try{
  const now=Date.now(), fabric=new TransientFabric();
  fabric.register(new VirtualContactAdapter("demo-contacts",[
   {id:"stl-fixed-fiber-demo",expiresAt:now+5000,authorized:true,upstream:true,capacityBps:100000000,latencyMs:8,reliability:.999,medium:"simulated-fiber"},
   {id:"stl-opportunistic-peer-demo",expiresAt:now+1200,authorized:true,upstream:false,capacityBps:2000000,latencyMs:45,reliability:.94,medium:"simulated-peer"},
   {id:"unverified-feed-demo",expiresAt:now+5000,authorized:false,upstream:true,medium:"simulated"}
  ]));
  await fabric.refresh(now);const ranked=fabric.rank(now);report("OTI-FABRIC",ranked.filter(x=>x.eligible).length+" explicitly authorized upstream opportunity; "+ranked.length+" total time-bounded contacts. All are simulated.");
  const queue=new DelayTolerantQueue();const receipt=queue.enqueue({payload:"Ɣơ transient message: deliver when a route returns",destination:"stl-peer-demo",ttlMs:60000});
  const [leased]=queue.lease();queue.retry(leased.id);report("OTI-DTN","Queued "+receipt.bytes+" bytes; SHA-256 "+receipt.digest.slice(0,20)+"…; custody retry preserved the message.");
  const ingest=new BroadcastIngest();ingest.register(new VirtualBroadcastSource({frames:[{sequence:1,payload:"public weather bulletin sample",contentType:"text/plain"}]}));
  let count=0;await ingest.receive("virtual-broadcast",frame=>{count++;report("OTI-BROADCAST","Received sample frame "+frame.sequence+"; source signature verified: "+frame.provenance.signatureVerified+". No RF receiver involved.");});
  const provider=new ProviderControlPlane();provider.addPlan({id:"stl-community",name:"St. Louis community pilot",downBps:25000000,upBps:5000000,monthlyBytes:10000000000});
  provider.provisionSubscriber({id:"pilot-subscriber",planId:"stl-community",status:"pending",authorized:false});
  report("OTI-PROVIDER","Service plan and pending subscriber provisioned. Live packet forwarding remains disabled.",true);
  $("state").textContent="PASS · local simulation only";
  report("DEMO COMPLETE","Transient scheduling, delay-tolerant queue, authorized-source normalization and subscriber authorization gates executed locally.");
 }catch(error){$("state").textContent="FAIL · "+error.message;report("ERROR",error.message,true);}
 finally{$("run").disabled=false;}
});

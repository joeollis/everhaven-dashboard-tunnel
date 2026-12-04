'use strict';
// Everhaven Ops. Each check is a real request to the hidden server through LayerV;
// nothing here fakes an open or closed result.
const $=s=>document.querySelector(s);
const check=$('#verify-session');
const CHECK_EVERY_MS=60000;
let checking=false;

function setPill(ok){const pill=$('#live-pill'),text=$('#live-pill-text');if(!pill||!text)return;pill.dataset.state=ok?'ok':'down';text.textContent=ok?`Live: the hidden server answered you at ${new Date().toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}`:'No confirmed reply from the hidden server';}

async function checkAccess(){
 if(checking)throw new Error('A check is already in progress.');
 checking=true;check.disabled=true;
 const result=$('#session-result');
 let confirmed=false,httpStatus=null,outcome='network_error';
 try{
  const response=await fetch('healthz?check='+Date.now(),{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)});
  httpStatus=response.status;confirmed=response.ok&&(await response.text()).trim()==='everhaven-private-origin';
  outcome=confirmed?'confirmed':response.ok?'unexpected_response':'http_error';
 }catch{}
 finally{checking=false;check.disabled=false;}
 $('#door')?.setAttribute('data-state',confirmed?'open':'closed');
 $('#door-end').hidden=confirmed;
 result.textContent=confirmed?'The hidden server answered you. We check again every minute.':'No confirmed reply from the hidden server. Your visit may have ended, or the connection dropped. Try Check now or get fresh access.';
 setPill(confirmed);
 return {confirmed,outcome,http_status:httpStatus,checked_at:new Date().toISOString(),visit_ended:confirmed?false:null};
}
check.addEventListener('click',()=>{void checkAccess().catch(()=>{});});

const loadedAt=Date.now();
function elapsed(){const s=Math.floor((Date.now()-loadedAt)/1000);$('#visit-elapsed').textContent=`Inside for ${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;}
elapsed();setInterval(elapsed,1000);

const context=document.modelContext||navigator.modelContext;
if(context?.registerTool){const lifecycle=new AbortController();try{Promise.resolve(context.registerTool({name:'check_protected_access',description:'Make a fresh request to the hidden server and update the visible result. A failed check cannot distinguish an ended visit from a connection problem.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true},execute:async input=>{if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length)throw new Error('Use an empty object.');return await checkAccess();}},{signal:lifecycle.signal})).catch(()=>{});}catch{}window.addEventListener('pagehide',()=>lifecycle.abort(),{once:true});}

// Keep checking after a failure so a temporary connection problem can recover.
void checkAccess().catch(()=>{});
setInterval(()=>{if(!checking)void checkAccess().catch(()=>{});},CHECK_EVERY_MS);

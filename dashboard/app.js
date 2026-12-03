'use strict';
// Harbor House report. Every check is a real request to the hidden server through LayerV;
// nothing here fakes an open or closed result.
const $=s=>document.querySelector(s);
const check=$('#verify-session');
const CHECK_EVERY_MS=60000;
let checking=false,everAnswered=false,ended=false,timer=null;
const accessChecks=[];

function render(){
 const list=$('#access-checks');list.replaceChildren();
 for(const entry of accessChecks){const item=document.createElement('li');const time=document.createElement('time');time.dateTime=entry.checked_at;time.textContent=new Date(entry.checked_at).toLocaleTimeString();const label=document.createElement('span');label.textContent=entry.confirmed?'Hidden server answered you':entry.outcome==='http_error'?`No answer for you (HTTP ${entry.http_status})`:'No answer for you';item.append(time,label);list.append(item);}
}
function setPill(ok){const pill=$('#live-pill'),text=$('#live-pill-text');if(!pill||!text)return;pill.dataset.state=ok?'ok':'down';text.textContent=ok?`Live: the hidden server answered you at ${new Date().toLocaleTimeString()}`:'The hidden server stopped answering you';}
function showEnd(){
 if(ended)return;ended=true;clearInterval(timer);
 $('#door')?.setAttribute('data-state','closed');
 $('#door-title').textContent='The door closed.';
 const end=$('#door-end');if(end)end.hidden=false;
}

async function checkAccess(){
 if(checking)throw new Error('A check is already in progress.');
 checking=true;check.disabled=true;
 const result=$('#session-result');result.textContent='Asking the hidden server, through LayerV…';
 let confirmed=false,outcome='network_error',httpStatus=null;
 try{
  const response=await fetch('healthz?check='+Date.now(),{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)});
  httpStatus=response.status;const text=await response.text();
  confirmed=response.ok&&text.trim()==='everhaven-private-origin';
  outcome=confirmed?'origin_answered':response.ok?'unexpected_response':'http_error';
 }catch{}
 finally{checking=false;check.disabled=false;}
 if(confirmed){everAnswered=true;result.textContent='Open for you. The hidden server just answered.';$('#door')?.setAttribute('data-state','open');}
 else if(everAnswered){result.textContent='No answer. Your visit has ended.';showEnd();}
 else{result.textContent='No answer from the hidden server. Your visit may have ended, or the connection dropped.';$('#door')?.setAttribute('data-state','closed');}
 setPill(confirmed);
 const record={confirmed,outcome,http_status:httpStatus,checked_at:new Date().toISOString(),visit_ended:ended,message:result.textContent};
 accessChecks.push(record);if(accessChecks.length>6)accessChecks.shift();render();
 return record;
}
check.addEventListener('click',()=>{void checkAccess().catch(()=>{});});

const loadedAt=Date.now();
function elapsed(){const seconds=Math.floor((Date.now()-loadedAt)/1000);$('#visit-elapsed').textContent=`You’ve been inside for ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;}
elapsed();setInterval(elapsed,1000);

const reportStatus=$('#report-status');
async function protectedText(path){const response=await fetch(path+'?check='+Date.now(),{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)});if(!response.ok)throw new Error('Report unavailable. Your visit may have ended.');return await response.text();}
async function readReport(){const data=JSON.parse(await protectedText('report.json'));if(data.dataset_id!=='harbor-house-q2-2026-demo'||data.fictional!==true)throw new Error('Unexpected report response.');return data;}
async function downloadReport(path,expected,type,filename,button){
 button.disabled=true;reportStatus.textContent='Preparing your download through the hidden connection…';
 try{const text=await protectedText(path);if(!text.startsWith(expected))throw new Error('Unexpected document response.');const url=URL.createObjectURL(new Blob([text],{type}));const link=document.createElement('a');link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);reportStatus.textContent='Downloaded from the hidden server. All figures are made up.';}
 catch{reportStatus.textContent='Download unavailable. Your visit may have ended; come back in through LayerV.';}
 finally{button.disabled=false;}
}
$('#download-csv').addEventListener('click',event=>{void downloadReport('report.csv','Section,','text/csv;charset=utf-8','harbor-house-fictional-report.csv',event.currentTarget);});
$('#download-report').addEventListener('click',event=>{void downloadReport('report.md','# Harbor House','text/markdown;charset=utf-8','harbor-house-fictional-report.md',event.currentTarget);});

const context=document.modelContext||navigator.modelContext;
if(context?.registerTool){const lifecycle=new AbortController();const validate=input=>{if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length)throw new Error('Use an empty object.');};for(const tool of [
 {name:'check_protected_access',description:'Make a fresh request to the hidden server and update the visible result. A failure after an earlier success means the visit ended.',execute:async input=>{validate(input);return await checkAccess();}},
 {name:'read_investment_report',description:'Fetch the fictional Harbor House report as JSON through the admitted route. Requires a current visit.',execute:async input=>{validate(input);return await readReport();}}
])try{Promise.resolve(context.registerTool({...tool,inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true}},{signal:lifecycle.signal})).catch(()=>{});}catch{}window.addEventListener('pagehide',()=>lifecycle.abort(),{once:true});}

// Check on arrival, then once a minute until the door closes.
void checkAccess().catch(()=>{});
timer=setInterval(()=>{if(!checking&&!ended)void checkAccess().catch(()=>{});},CHECK_EVERY_MS);

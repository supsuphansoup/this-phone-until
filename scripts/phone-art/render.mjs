import http from 'node:http';import fs from 'node:fs';import {spawn} from 'node:child_process';
const dir=process.argv[2],want=process.argv.slice(3);
const srv=http.createServer((q,r)=>{const p=dir+decodeURIComponent(q.url.split('?')[0]);if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':p.endsWith('.js')?'text/javascript':'text/html'});r.end(fs.readFileSync(p))}).listen(3999,'127.0.0.1');
const pr=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--mute-audio','--remote-debugging-port=9334',`--user-data-dir=${dir}/profile`,'--no-first-run','--ignore-gpu-blocklist','about:blank'],{stdio:'ignore'});
const sleep=t=>new Promise(r=>setTimeout(r,t));let v;for(let i=0;i<40&&!v;i++){await sleep(250);v=await fetch('http://127.0.0.1:9334/json/version').then(r=>r.json()).catch(()=>0)}
try{const t=await fetch('http://127.0.0.1:9334/json/new?about:blank',{method:'PUT'}).then(r=>r.json());const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const m=new Map();ws.onmessage=e=>{const d=JSON.parse(e.data);m.get(d.id)?.(d);if(d.method==='Runtime.exceptionThrown')console.log(d.params.exceptionDetails.exception?.description)};
const send=(method,params={})=>new Promise(r=>{m.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async e=>(await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true})).result;
await send('Runtime.enable');await send('Page.navigate',{url:'http://127.0.0.1:3999/scene.html'});for(let i=0;i<40;i++){await sleep(250);if((await ev('window.ready')).result?.value)break}
const names=want.length?want:(await ev('window.names')).result.value;fs.mkdirSync(dir+'/out',{recursive:true});
for(const n of names){const r=await ev(`shoot('${n}')`);if(!r.result?.value){console.log(n,JSON.stringify(r).slice(0,300));continue}const b=Buffer.from(r.result.value.split(',')[1],'base64');fs.writeFileSync(`${dir}/out/${n}.png`,b);}
fs.writeFileSync(dir+'/out/matrix.json',JSON.stringify((await ev('window.M')).result?.value??null));console.log(names.length)
}finally{pr.kill();srv.close();srv.closeAllConnections()}

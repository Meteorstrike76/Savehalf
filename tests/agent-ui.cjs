const {JSDOM,VirtualConsole}=require('jsdom'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const waitFor=require('./wait-for.cjs');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'dist/index.html'),'utf8'),script=html.match(/src="\/([^" ]+\.js)"/)[1];let agentCalls=0;
const dom=new JSDOM(html,{url:'https://savehalf.vercel.app',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:new VirtualConsole(),beforeParse(w){Object.assign(w,{Headers,Request,Response,AbortSignal,TextDecoder});w.fetch=async(input)=>{const u=new URL(String(input));if(u.pathname.endsWith('/deal-agent')){agentCalls++;return new Response(JSON.stringify({fallback:true,message:'The AI assistant is switched off. Search and filters are still available.'}),{headers:{'Content-Type':'application/json'}});}return new Response('[]',{headers:{'Content-Type':'application/json','Content-Range':'0-0/0'}});};}});
new dom.window.MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes)if(node.tagName==='LINK')queueMicrotask(()=>node.dispatchEvent(new dom.window.Event('load')));}).observe(dom.window.document.head,{childList:true});
dom.window.eval(require('./production-bundle.cjs')(root,script));const doc=dom.window.document,pause=ms=>new Promise(r=>setTimeout(r,ms||150));const button=t=>[...doc.querySelectorAll('button')].find(e=>e.textContent===t);
(async()=>{
 await waitFor(()=>button('Ask SaveHalf'),'assistant launcher');assert.equal(agentCalls,0);button('Ask SaveHalf').click();
 await waitFor(()=>doc.getElementById('deal-question')&&doc.activeElement===doc.getElementById('deal-question'),'assistant input focus');
 const input=doc.getElementById('deal-question');const set=v=>{Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,'value').set.call(input,v);input.dispatchEvent(new dom.window.Event('input',{bubbles:true}));};
 set('coffee');await waitFor(()=>button('Ask assistant')&&!button('Ask assistant').disabled,'enabled assistant submission');assert(doc.activeElement===input,'typing retains assistant input focus');
 doc.querySelector('.assistant-consent input').click();await pause();button('Ask assistant').click();
 await waitFor(()=>agentCalls===1&&doc.querySelector('.deal-assistant')?.textContent.includes('switched off'),'disabled provider fallback');assert.equal(agentCalls,1);
 button('Turn off AI on this device').click();await waitFor(()=>!doc.querySelector('.deal-assistant'),'assistant opt-out');
 assert.equal(dom.window.localStorage.getItem('savehalf-ai-disabled'),'true');assert(button('Enable AI'));console.log('PASS: zero initial agent calls, stable input, consent, disabled fallback and opt-out');dom.window.close();
})().catch(e=>{console.error(e);dom.window.close();process.exitCode=1;});

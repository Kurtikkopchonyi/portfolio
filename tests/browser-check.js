"use strict";
// Optional local browser check. Start serve.js first and set EDGE_PATH if needed.
const {spawn} = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const assert = require("node:assert/strict");
const delay = ms => new Promise(resolve=>setTimeout(resolve,ms));
async function main() {
  const exe = process.env.EDGE_PATH || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),"portfolio-browser-"));
  const browser = spawn(exe,["--headless","--disable-gpu","--no-first-run","--remote-debugging-port=0","--user-data-dir="+dir,"about:blank"],{windowsHide:true,stdio:"ignore"});
  let socket;
  try {
    const portFile = path.join(dir,"DevToolsActivePort");
    for (let i=0;i<100 && !fs.existsSync(portFile);i++) await delay(100);
    if (!fs.existsSync(portFile)) throw new Error("Edge не запустился");
    const port = fs.readFileSync(portFile,"utf8").split("\n")[0];
    const target = await (await fetch("http://127.0.0.1:"+port+"/json/new?about:blank",{method:"PUT"})).json();
    socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
    let seq=0; const pending=new Map(), errors=[];
    socket.onmessage = e=>{
      const msg=JSON.parse(e.data);
      if (msg.id && pending.has(msg.id)) {
        const {resolve,reject}=pending.get(msg.id);pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result);
      }
      if (msg.method === "Runtime.exceptionThrown") errors.push(msg.params.exceptionDetails.text);
    };
    function command(method,params={}) {
      return new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});
    }
    async function evaluate(expression) {
      const r=await command("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
      return r.result.value;
    }
    await command("Runtime.enable"); await command("Page.enable");
    for (const width of [390,768,1024,1280]) {
      await command("Emulation.setDeviceMetricsOverride",{width,height:850,deviceScaleFactor:1,mobile:width===390});
      for (const route of ["/","/demos/booking.html?mode=barber","/demos/booking.html?mode=table","/demos/mokka.html"]) {
        const url="http://127.0.0.1:4173"+route;
        await command("Page.navigate",{url});
        for (let i=0;i<80;i++) {
          await delay(100);
          if (await evaluate("location.href === "+JSON.stringify(url)+" && document.readyState === 'complete'")) break;
        }
        await evaluate("Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode().catch(()=>{});})).then(()=>true)");
        const info=await evaluate("({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,images:[...document.images].filter(i=>!i.complete||!i.naturalWidth).length})");
        if (info.scroll > info.width) console.log(info,await evaluate("[...document.querySelectorAll('*')].filter(e=>e.scrollWidth>e.clientWidth+2).slice(0,16).map(e=>[e.tagName,e.className,e.clientWidth,e.scrollWidth])"));
        assert(info.scroll <= info.width,route+" overflow at "+width);
        assert.equal(info.images,0,route+" broken images");
        if (route === "/") {
          assert.equal(await evaluate("document.querySelectorAll('.project-card').length"),3);
          await evaluate("document.getElementById('theme').click()");
        }
        if (route.includes("mokka")) {
          await evaluate("cart=[];renderCart()");
          await evaluate("document.querySelector('.product-actions button').click()");
          assert.match(await evaluate("document.getElementById('total').textContent"),/800/);
        }
        console.log(width+"px "+route+" OK");
      }
    }
    assert.deepEqual(errors,[]);
  } finally {
    socket?.close(); browser.kill();
    await delay(500);
    // Only remove the temporary profile created by this test.
    if (path.dirname(dir) === os.tmpdir() && path.basename(dir).startsWith("portfolio-browser-"))
      try { fs.rmSync(dir,{recursive:true,force:true,maxRetries:3,retryDelay:200}); } catch {}
  }
}
main().catch(e=>{console.error(e);process.exitCode=1;});

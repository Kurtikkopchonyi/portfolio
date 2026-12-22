"use strict";
// Run with Node.js 20+ and environment variables from .env.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const {reply} = require("./engine");
const file = path.join(__dirname,"bookings.json");
let db = {sessions:{},records:[], seen:[]};
if (fs.existsSync(file)) db = JSON.parse(fs.readFileSync(file,"utf8"));
db.seen ||= [];
db.pending ||= {};
function save() {
  fs.writeFileSync(file + ".tmp",JSON.stringify(db),{mode:0o600});
  fs.renameSync(file + ".tmp",file);
}
function equal(a,b) {
  const x = Buffer.from(a || ""), y = Buffer.from(b || "");
  return x.length === y.length && crypto.timingSafeEqual(x,y);
}
async function sendTelegram(chat,text) {
  const res = await fetch("https://api.telegram.org/bot" + process.env.TELEGRAM_BOT_TOKEN + "/sendMessage",{
    method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:chat,text})
  });
  if (!res.ok) throw new Error("Telegram API error " + res.status);
}
async function sendWhatsApp(to,text) {
  const res = await fetch("https://graph.facebook.com/" + (process.env.WHATSAPP_API_VERSION || "v23.0") + "/" + process.env.WHATSAPP_PHONE_ID + "/messages",{
    method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer " + process.env.WHATSAPP_ACCESS_TOKEN},
    body:JSON.stringify({messaging_product:"whatsapp",to,type:"text",text:{body:text}})
  });
  if (!res.ok) throw new Error("WhatsApp API error " + res.status);
}
// Serialize updates so simultaneous requests cannot reserve the same slot.
let queue = Promise.resolve();
function enqueue(task) {
  const next = queue.then(task); queue = next.catch(()=>{}); return next;
}
async function processMessage(mode,user,input,id,send) {
  if (db.seen.includes(id)) return;
  if (!db.pending[id]) {
    db.pending[id] = reply(db,mode,String(user),input);
    save();
  }
  await send(user,db.pending[id]);
  delete db.pending[id];
  db.seen.push(id); db.seen = db.seen.slice(-5000); save();
}
const server = http.createServer(async (req,res)=>{
  const url = new URL(req.url,"http://localhost");
  const finish = (code,body="")=>{res.writeHead(code,{"Content-Type":"text/plain; charset=utf-8"});res.end(body);};
  if (url.pathname === "/webhook/whatsapp" && req.method === "GET") {
    if (process.env.WHATSAPP_VERIFY_TOKEN && url.searchParams.get("hub.mode") === "subscribe" &&
      equal(url.searchParams.get("hub.verify_token"),process.env.WHATSAPP_VERIFY_TOKEN)) return finish(200,url.searchParams.get("hub.challenge") || "");
    return finish(403);
  }
  if (req.method !== "POST" || !["/webhook/telegram","/webhook/whatsapp"].includes(url.pathname)) return finish(404);
  try {
    const chunks = []; let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 1000000) return finish(413);
      chunks.push(chunk);
    }
    const raw = Buffer.concat(chunks);
    const telegram = url.pathname.endsWith("telegram");
    if (telegram) {
      if (!process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_WEBHOOK_SECRET ||
        !equal(req.headers["x-telegram-bot-api-secret-token"],process.env.TELEGRAM_WEBHOOK_SECRET)) return finish(403);
    } else {
      if (!process.env.WHATSAPP_APP_SECRET || !process.env.WHATSAPP_ACCESS_TOKEN || !process.env.WHATSAPP_PHONE_ID) return finish(403);
      const signature = "sha256=" + crypto.createHmac("sha256",process.env.WHATSAPP_APP_SECRET).update(raw).digest("hex");
      if (!equal(req.headers["x-hub-signature-256"],signature)) return finish(403);
    }
    const body = JSON.parse(raw.toString());
    await enqueue(async ()=>{
      if (telegram) {
        const m = body.message;
        if (m?.chat?.type === "private" && typeof m.text === "string" && body.update_id != null)
          await processMessage("barber",m.chat.id,m.text,"tg:" + body.update_id,sendTelegram);
      } else {
        for (const entry of body.entry || []) for (const change of entry.changes || []) {
          const value = change.value;
          if (String(value?.metadata?.phone_number_id) !== String(process.env.WHATSAPP_PHONE_ID)) continue;
          for (const m of value.messages || []) if (m.type === "text" && m.id && m.from)
            await processMessage("table",m.from,m.text.body,"wa:" + m.id,sendWhatsApp);
        }
      }
    });
    finish(200,"OK");
  } catch (error) {
    console.error("Webhook processing failed:",error.message);
    finish(500,"Ошибка обработки");
  }
});
server.listen(Number(process.env.PORT || 3000),"127.0.0.1",()=>console.log("Webhook server listening on localhost"));

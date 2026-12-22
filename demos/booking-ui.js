"use strict";
const mode = new URLSearchParams(location.search).get("mode") === "table" ? "table" : "barber";
const title = mode === "barber" ? "Barber Booking" : "Cafe Table";
const byId = id => document.getElementById(id);
byId("title").textContent = title;
byId("chat-title").textContent = title + (mode === "barber" ? " · Telegram" : " · WhatsApp");
byId("description").textContent = mode === "barber" ? "Запись к мастеру, перенос и отмена визита." : "Бронирование столика с проверкой доступности.";
const key = "booking-demo-v1";
let db;
try { db = JSON.parse(localStorage.getItem(key)) || {}; } catch { db = {}; }
const user = "demo";
let busy = false;
function bubble(text, sender) {
  const el = document.createElement("div"); el.className = "bubble " + sender;
  el.textContent = text; byId("messages").append(el);
  byId("messages").scrollTop = byId("messages").scrollHeight;
}
function choices() {
  const box = byId("choices"); box.replaceChildren();
  const last = byId("messages").lastElementChild?.textContent || "";
  const nums = [...last.matchAll(/^(\d+)\. /gm)];
  for (const match of nums) {
    const button = document.createElement("button"); button.type = "button"; button.textContent = match[1];
    button.addEventListener("click",()=>send(match[1])); box.append(button);
  }
}
function answer(input) {
  const response = Booking.reply(db,mode,user,input);
  try { localStorage.setItem(key,JSON.stringify(db)); } catch {}
  bubble(response,"bot"); choices();
}
function send(input) {
  if (busy || !input.trim()) return;
  busy = true; bubble(input,"user"); byId("choices").replaceChildren();
  const typing = document.createElement("div"); typing.className = "typing"; typing.textContent = "Печатает…";
  byId("messages").append(typing);
  const delay = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 350;
  setTimeout(()=>{ typing.remove(); answer(input); busy = false; },delay);
}
byId("chat-form").addEventListener("submit",e=>{
  e.preventDefault(); const input = byId("message"); send(input.value); input.value = ""; input.focus();
});
byId("reset").addEventListener("click",()=>{
  if (busy) return;
  if (db.sessions) delete db.sessions[mode + ":" + user];
  byId("messages").replaceChildren(); answer("/start");
});
answer("/start");

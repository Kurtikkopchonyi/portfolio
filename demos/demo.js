"use strict";
const habits = new URLSearchParams(location.search).get("project") === "habits";
const key = habits ? "portfolio-habits-v1" : "portfolio-tasks-v1";
const el = id => document.getElementById(id);
let items = [];
try { const saved=JSON.parse(localStorage.getItem(key)||"[]"); if(Array.isArray(saved)) items=saved; } catch {}
let filter = "Все";
function save() { try { localStorage.setItem(key,JSON.stringify(items)); } catch {} render(); }
function node(tag,text,cls) { const n=document.createElement(tag); if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n; }
function action(text,fn,cls) { const b=node("button",text,cls);b.type="button";b.addEventListener("click",fn);return b; }
function dayKey(d) { return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
function week() {
  const start=new Date();start.setHours(12,0,0,0);start.setDate(start.getDate()-(start.getDay()+6)%7);
  return Array.from({length:7},(_,i)=>{const d=new Date(start);d.setDate(start.getDate()+i);return d;});
}
function render() {
  const list=el("items");list.replaceChildren();
  for(const item of items) {
    if(!habits && ((filter==="Активные"&&item.done)||(filter==="Готовые"&&!item.done))) continue;
    const row=node("div",undefined,"demo-row"+(!habits&&item.done?" done":"")+(habits?" habit-row":""));
    const name=node("span",item.name,"item-name");
    if(habits) {
      const top=node("div",undefined,"demo-row");top.style.border="0";top.style.padding="0";
      top.append(name,action("Удалить",()=>{items=items.filter(i=>i.id!==item.id);save();},"text-button"));row.append(top);
      const days=node("div",undefined,"days");
      for(const date of week()) {
        const k=dayKey(date), marked=!!item.days?.[k];
        const b=action(date.toLocaleDateString("ru-RU",{weekday:"short",day:"numeric"}),()=>{
          item.days=item.days||{};item.days[k]=!marked;save();
        },"day");
        b.setAttribute("aria-pressed",String(marked));b.setAttribute("aria-label",item.name+", "+date.toLocaleDateString("ru-RU"));days.append(b);
      }
      row.append(days);
    } else {
      const check=node("input");check.type="checkbox";check.checked=!!item.done;check.setAttribute("aria-label","Выполнено: "+item.name);
      check.addEventListener("change",()=>{item.done=check.checked;save();});
      row.append(check,name,action("Удалить",()=>{items=items.filter(i=>i.id!==item.id);save();},"text-button"));
    }
    list.append(row);
  }
  el("progress").textContent = habits ? "Привычек: "+items.length : "Выполнено "+items.filter(i=>i.done).length+" из "+items.length;
  if(!list.children.length) list.append(node("p","Пока ничего нет.","muted"));
  if(!habits) for(const b of el("filters").children) b.setAttribute("aria-pressed",String(b.textContent===filter));
}
el("title").textContent=habits?"Трекер привычек":"Планировщик задач";
el("description").textContent=habits?"Добавьте привычку и отмечайте дни текущей недели.":"Добавляйте задачи и отмечайте выполненные.";
el("new-item").placeholder=habits?"Название привычки":"Название задачи";
if(!habits) {
  el("filters").hidden=false;
  for(const label of ["Все","Активные","Готовые"]) el("filters").append(action(label,()=>{filter=label;render();}));
}
el("add-form").addEventListener("submit",e=>{
  e.preventDefault();const name=el("new-item").value.trim();if(!name)return;
  items.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2),name,done:false,days:{}});
  el("new-item").value="";save();el("new-item").focus();
});
render();

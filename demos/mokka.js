"use strict";
const products = [
  {id:"latte",name:"Латте",category:"Кофе",price:800,image:"coffee-photo.jpg",desc:"Эспрессо, молоко"},
  {id:"americano",name:"Американо",category:"Кофе",price:900,image:"coffee-photo.jpg",desc:"Эспрессо, горячая вода"},
  {id:"cake",name:"Шоколадный пончик",category:"Десерты",price:1100,image:"dessert-photo.jpg",desc:"Дрожжевое тесто, шоколадная глазурь"},
  {id:"toast",name:"Утренний тост",category:"Завтраки",price:1400,image:"breakfast-photo.jpg",desc:"Хлеб, яйцо, зелень"},
  {id:"tea",name:"Чай с лимоном",category:"Чай",price:650,image:"tea-photo.jpg",desc:"Чёрный чай, лимон"}
];
const $ = id => document.getElementById(id);
const money = n => n.toLocaleString("ru-RU") + " ₸";
function load(key,fallback) {
  try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; }
}
function save(key,value) { try { localStorage.setItem(key,JSON.stringify(value)); } catch {} }
let cart = load("mokka-cart",[]);
let history = load("mokka-history",[]);
let category = "Все";
function node(tag,text,cls) {
  const el = document.createElement(tag); if (text != null) el.textContent = text;
  if (cls) el.className = cls; return el;
}
function button(text,action) {
  const el = node("button",text); el.type = "button"; el.addEventListener("click",action); return el;
}
function price(item) { return products.find(p=>p.id === item.id).price + (item.size === "Большой" ? 250 : 0); }
function change(id,size,delta) {
  let item = cart.find(x=>x.id === id && x.size === size);
  if (!item && delta > 0) { item = {id,size,qty:0}; cart.push(item); }
  if (item) item.qty += delta;
  cart = cart.filter(x=>x.qty > 0); save("mokka-cart",cart); renderCart();
}
function renderMenu() {
  $("filters").replaceChildren(); $("products").replaceChildren();
  for (const c of ["Все","Кофе","Чай","Десерты","Завтраки"]) {
    const b = button(c,()=>{category=c;renderMenu();});
    b.setAttribute("aria-pressed",String(c === category)); $("filters").append(b);
  }
  for (const p of products.filter(p=>category === "Все" || p.category === category)) {
    const card = node("article",null,"product");
    const img = node("img"); img.src = p.image; img.alt = "Иллюстрация меню: " + p.name; img.loading = "lazy";
    const body = node("div",null,"product-body"); body.append(node("h3",p.name),node("p",p.desc));
    let size = null;
    if (["Кофе","Чай"].includes(p.category)) {
      size = node("select"); size.setAttribute("aria-label","Размер " + p.name);
      for (const s of ["Обычный","Большой"]) { const opt=node("option",s); opt.value=s; size.append(opt); }
      body.append(size);
    }
    const actions = node("div",null,"product-actions");
    actions.append(node("strong",money(p.price)),button("Добавить",()=>change(p.id,size?.value || "Обычный",1)));
    body.append(actions); card.append(img,body); $("products").append(card);
  }
}
function renderCart() {
  $("cart-items").replaceChildren();
  const count = cart.reduce((n,x)=>n+x.qty,0);
  const total = cart.reduce((n,x)=>n+price(x)*x.qty,0);
  $("count").textContent = count;
  if (!count) $("cart-items").append(node("p","Корзина пока пуста."));
  for (const item of cart) {
    const row = node("div",null,"cart-row"), qty = node("div",null,"qty");
    const p = products.find(x=>x.id === item.id);
    qty.append(button("−",()=>change(item.id,item.size,-1)),node("span",item.qty),button("+",()=>change(item.id,item.size,1)));
    row.append(node("span",p.name + " · " + item.size + " · " + money(price(item)*item.qty)),qty,
      button("Удалить",()=>change(item.id,item.size,-item.qty)));
    $("cart-items").append(row);
  }
  $("total").textContent = "Итого: " + money(total);
  $("estimate").textContent = count ? "Приготовление около " + (15 + Math.min(count,10)*2) + " мин." : "";
  $("checkout").querySelector("button").disabled = !count;
}
function renderHistory() {
  $("history").replaceChildren();
  if (!history.length) $("history").append(node("p","Здесь появятся оформленные учебные заказы."));
  for (const order of history) $("history").append(node("p","#"+order.id+" · "+order.date+" · "+money(order.total)+" · "+order.method+(order.items ? " · "+order.items.join(", ") : "")));
}
$("cart-open").onclick = ()=>{ $("result").textContent=""; $("cart").showModal(); };
$("cart-close").onclick = ()=>$("cart").close();
$("delivery").onchange = ()=>{
  const delivery = $("delivery").value === "delivery";
  $("address-label").hidden = !delivery; $("address").required = delivery;
};
$("checkout").onsubmit = e=>{
  e.preventDefault(); if (!cart.length) return;
  const phone = $("phone");
  if (!/^\+?[\d ()-]{7,20}$/.test(phone.value.trim())) {
    phone.setCustomValidity("Проверьте номер телефона."); phone.reportValidity(); return;
  }
  const total = cart.reduce((n,x)=>n+price(x)*x.qty,0);
  const order = {id:Date.now().toString().slice(-8),date:new Date().toLocaleDateString("ru-RU"),total,
    method:$("delivery").value === "pickup" ? "Самовывоз" : "Доставка",
    items:cart.map(x=>products.find(p=>p.id === x.id).name + " × " + x.qty)};
  history = [order,...history].slice(0,10); save("mokka-history",history);
  cart = []; save("mokka-cart",cart); renderCart(); renderHistory();
  $("result").textContent = "Учебный заказ #"+order.id+" оформлен. Сумма "+money(total)+".";
  $("checkout").reset(); $("address-label").hidden = true; $("address").required = false;
};
$("phone").oninput = ()=>$("phone").setCustomValidity("");
renderMenu(); renderCart(); renderHistory();

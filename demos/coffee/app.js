"use strict";
const cart = CartStore.createCart(MENU);
const byId = id => document.getElementById(id);
const money = value => value.toLocaleString("ru-RU") + " ₸";
const make = (tag, className, text) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
};
const button = (text, className, action, label) => {
  const element = make("button", className, text);
  element.type = "button";
  if (label) element.setAttribute("aria-label", label);
  element.addEventListener("click", action);
  return element;
};
function announce(text) { byId("status").textContent = text; }
function change(id, quantity) {
  cart.set(id, quantity);
  renderCart();
}
function renderMenu() {
  const menu = byId("menu");
  for (const [title, products] of [["Напитки", MENU.slice(0, 3)], ["Закуски", MENU.slice(3)]]) {
    const section = make("section", "category");
    section.append(make("h3", "", title));
    for (const product of products) {
      const row = make("div", "product");
      const info = make("div");
      info.append(make("div", "product-name", product.name),
        make("div", "product-meta", product.unit + " · " + money(product.price) + " · около " + product.minutes + " мин."));
      const add = button("Добавить", "secondary", () => {
        const current = cart.snapshot().items.find(i => i.product.id === product.id)?.quantity || 0;
        if (current >= 20) { announce("Максимум 20 штук одного товара."); return; }
        cart.add(product.id);
        renderCart();
        announce(product.name + " добавлен в корзину. Количество " + (cart.snapshot().items.find(i => i.product.id === product.id)?.quantity || 0));
      }, "Добавить: " + product.name);
      row.append(info, add);
      section.append(row);
    }
    menu.append(section);
  }
}
function renderCart() {
  const state = cart.snapshot();
  const container = byId("cart-items");
  const active = document.activeElement;
  const focusKey = active?.dataset?.focusKey;
  container.replaceChildren();
  byId("empty").hidden = state.count > 0;
  byId("cart-count").textContent = state.count + " шт.";
  byId("total").textContent = money(state.total);
  byId("time").textContent = state.minutes ? "около " + state.minutes + " мин." : "—";
  byId("checkout").disabled = !state.count;
  for (const { product, quantity } of state.items) {
    const row = make("div", "cart-row");
    const top = make("div", "cart-row-top");
    top.append(make("span", "", product.name), make("span", "", money(product.price * quantity)));
    const controls = make("div", "controls");
    const minus = button("−", "step", () => change(product.id, quantity - 1), "Уменьшить: " + product.name);
    const plus = button("+", "step", () => change(product.id, quantity + 1), "Увеличить: " + product.name);
    const remove = button("Удалить", "remove", () => {
      cart.remove(product.id); renderCart(); announce(product.name + " удалён");
      byId("checkout").disabled && document.querySelector(".product button")?.focus();
    }, "Удалить: " + product.name);
    minus.dataset.focusKey = product.id + "-minus";
    plus.dataset.focusKey = product.id + "-plus";
    remove.dataset.focusKey = product.id + "-remove";
    plus.disabled = quantity >= 20;
    controls.append(minus, make("span", "", String(quantity)), plus, remove);
    row.append(top, controls);
    container.append(row);
  }
  if (focusKey) {
    const next = [...container.querySelectorAll("button")].find(el => el.dataset.focusKey === focusKey);
    if (next && !next.disabled) next.focus();
    else if (!state.count) document.querySelector(".product button")?.focus();
  }
}
byId("checkout").addEventListener("click", () => {
  const state = cart.snapshot();
  if (!state.count) return;
  const items = byId("receipt-items");
  items.replaceChildren();
  for (const { product, quantity } of state.items) {
    const row = make("div", "receipt-row");
    row.append(make("span", "", product.name + " × " + quantity), make("strong", "", money(product.price * quantity)));
    items.append(row);
  }
  byId("receipt-total").textContent = "Итого: " + money(state.total);
  byId("receipt-time").textContent = "Примерное время: " + state.minutes + " мин.";
  byId("receipt-payment").textContent = typeof PAYMENT_DETAILS !== "undefined" && PAYMENT_DETAILS.trim()
    ? PAYMENT_DETAILS : "Уточните у сотрудника кофейни.";
  byId("receipt").hidden = false;
  cart.clear();
  renderCart();
  byId("receipt").focus();
  byId("receipt").scrollIntoView({ block: "nearest" });
});
byId("new-order").addEventListener("click", () => {
  byId("receipt").hidden = true;
  document.querySelector(".product button")?.focus();
});
byId("chat-form").addEventListener("submit", event => {
  event.preventDefault();
  const input = byId("message");
  const text = input.value.trim();
  if (!text) return;
  const chat = byId("chat");
  chat.append(make("div", "bubble mine", text));
  const order = parseOrder(text);
  let response;
  if (order.error) response = "Уточните количество каждого товара от 1 до 20.";
  else if (order.items.length) {
    for (const { product, count } of order.items) cart.add(product.id, count);
    renderCart();
    response = "Добавил распознанные позиции в корзину. Проверьте количество перед оформлением.";
  } else response = replyToMessage(text);
  chat.append(make("div", "bubble", response));
  input.value = "";
});
renderMenu();
renderCart();

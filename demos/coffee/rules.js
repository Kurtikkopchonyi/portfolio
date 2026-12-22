const MENU = [
  { id: "americano", name: "Американо", unit: "0,3 л", price: 900, minutes: 5, pattern: "американо|americano" },
  { id: "latte", name: "Латте", unit: "0,3 л", price: 800, minutes: 7, pattern: "латте|latte" },
  { id: "cappuccino", name: "Капучино", unit: "0,3 л", price: 650, minutes: 6, pattern: "капучино|cappuccino" },
  { id: "bun", name: "Булочка с маком", unit: "1 шт.", price: 400, minutes: 2, pattern: "булочк[а-яё]*\\s+с\\s+мак[а-яё]*|булочк[а-яё]*" },
  { id: "pie", name: "Пирожок", unit: "1 шт.", price: 600, minutes: 5, pattern: "пирож[а-яё]*" },
  { id: "hotdog", name: "Хот-дог", unit: "1 шт.", price: 600, minutes: 8, pattern: "хот[ -]?дог[а-яё]*|hot[ -]?dog" }
];
function menuText() {
  return "Меню кофейни\n\nНапитки\n" +
    MENU.slice(0, 3).map(p => "• " + p.name + " — " + p.unit + " — " + p.price + " ₸").join("\n") +
    "\n\nЗакуски\n" + MENU.slice(3).map(p => "• " + p.name + " — " + p.unit + " — " + p.price + " ₸").join("\n") +
    "\n\nНапишите, например, «2 латте и булочка с маком».";
}
function welcomeText() {
  return "Здравствуйте! Добро пожаловать в нашу кофейню. Что будете заказывать?\n\n" + menuText();
}
function paymentText() {
  const details = typeof module !== "undefined" && module.exports
    ? require("./payment-config.js").PAYMENT_DETAILS
    : (typeof PAYMENT_DETAILS !== "undefined" ? PAYMENT_DETAILS : "");
  return details.trim()
    ? "Реквизиты для оплаты\n" + details.trim() + "\nПеред оплатой дождитесь подтверждения заказа сотрудником."
    : "Реквизиты пока не настроены. Их сообщит сотрудник кофейни.";
}
const quantities = {один:1,одна:1,одно:1,одну:1,два:2,две:2,двух:2,три:3,трех:3,"трёх":3,четыре:4,пять:5,шесть:6};
function parseOrder(message) {
  const text = message.toLowerCase().replace(/ё/g, "е");
  if (/реквизит|оплат|номер для перевода/u.test(text)) return { items: [] };
  if (/[?]|(?:^|\s)(не|сколько|стоит|цена|цены|посоветуйте|рекомендуете|лучше|есть)(?:\s|$)/u.test(text)) return { items: [] };
  const matcher = new RegExp("(?<![\\p{L}\\p{N}])(" + MENU.map(p => "(?:" + p.pattern + ")").join("|") + ")(?![\\p{L}\\p{N}])", "giu");
  const items = new Map();
  let previousEnd = 0;
  for (const match of text.matchAll(matcher)) {
    const product = MENU.find(p => new RegExp("^(?:" + p.pattern + ")$", "iu").test(match[0]));
    if (!product) continue;
    const prefix = text.slice(previousEnd, match.index);
    const countMatch = prefix.match(/(?:^|[^\p{L}\p{N}])(\d+|один|одна|одно|одну|два|две|двух|три|трех|четыре|пять|шесть)\s*(?:шт\.?\s*)?$/u);
    const count = countMatch ? (quantities[countMatch[1]] || Number(countMatch[1])) : 1;
    if (!Number.isSafeInteger(count) || count < 1 || count > 20) return { error: true };
    items.set(product.id, (items.get(product.id) || 0) + count);
    previousEnd = match.index + match[0].length;
  }
  return { items: [...items].map(([id, count]) => ({ product: MENU.find(p => p.id === id), count })) };
}
function replyToMessage(message, firstMessage = false) {
  const text = message.trim().toLowerCase();
  if (/реквизит|оплат|номер для перевода/u.test(text)) {
    return (firstMessage ? welcomeText() + "\n\n" : "") + paymentText();
  }
  if (/^(привет|здравствуйте|здравствуй|добрый день|добрый вечер|доброе утро|hello)[!.,\s]*$/u.test(text)) {
    return firstMessage ? welcomeText() : "Чем могу помочь? Напишите заказ или отправьте «меню».";
  }
  if (text === "меню") return firstMessage ? welcomeText() : menuText();
  if (/посовет|рекоменд|что лучше/u.test(text)) {
    return (firstMessage ? welcomeText() + "\n\n" : "") + "Если хочется мягкого молочного вкуса, попробуйте латте за 800 ₸. Для более насыщенного вкуса подойдёт американо за 900 ₸. Что выберете?";
  }
  const order = parseOrder(text);
  let answer;
  if (order.error) answer = "Уточните количество каждого блюда от 1 до 20, пожалуйста.";
  else if (order.items.length) {
    const total = order.items.reduce((sum, item) => sum + item.product.price * item.count, 0);
    const minutes = Math.max(...order.items.map(item => item.product.minutes));
    answer = "Ваш заказ по сообщению\n" +
      order.items.map(({product, count}) => "• " + product.name + " × " + count + " — " + product.price * count + " ₸ (около " + product.minutes + " мин.)").join("\n") +
      "\nИтого — " + total + " ₸.\nОриентировочное время приготовления — около " + minutes + " мин., если готовить одновременно.\nЭто предварительный расчёт. Наличие и заказ подтвердит сотрудник кофейни.\n\n" + paymentText();
  } else if (/[?]|(?:^|\s)(сколько|стоит|цена|цены)(?:\s|$)/u.test(text)) {
    return menuText();
  } else answer = "Не удалось распознать заказ. Напишите название и количество, например «2 латте», или отправьте «меню».";
  return firstMessage ? welcomeText() + "\n\n" + answer : answer;
}
if (typeof module !== "undefined") module.exports = { MENU, menuText, welcomeText, parseOrder, replyToMessage };

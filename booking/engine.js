(function(root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Booking = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function() {
  const services = ["Стрижка", "Борода", "Стрижка и борода", "Детская стрижка"];
  const masters = ["Артём", "Данияр", "Михаил"];
  const zones = ["Зал", "Веранда", "У окна"];
  const hours = ["10:00","11:00","12:00","13:00","14:00","15:00","16:00","17:00","18:00"];
  const menu = (items) => items.map((x,i) => (i+1) + ". " + x).join("\n");
  function dates(now = new Date()) {
    return Array.from({length:7}, (_,i) => {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate()+i+1);
      return [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-");
    });
  }
  function available(db, draft, mode, time) {
    const same = db.records.filter(r => r.mode === mode && r.date === draft.date && r.time === time && r.id !== draft.moveId);
    if (mode === "barber") return !same.some(r => r.master === draft.master);
    const capacity = draft.zone === "У окна" ? 2 : 3;
    return same.filter(r => r.zone === draft.zone).length < capacity;
  }
  function reply(db, mode, user, input, now = new Date()) {
    db.sessions ||= {};
    db.records ||= [];
    const key = mode + ":" + user;
    const s = db.sessions[key] ||= {step:"menu", greeted:false, draft:{}};
    const text = String(input || "").trim();
    const noun = mode === "barber" ? "запись" : "бронь";
    const main = "1. Новая " + noun + "\n2. Моя " + noun + "\n3. Перенести\n4. Отменить " + noun;
    const describe = r => [mode === "barber" ? r.service + ", мастер " + r.master : r.zone + ", гостей: " + r.guests,
      r.date + " в " + r.time, r.name, r.phone].join("\n");
    const own = () => db.records.filter(r => r.mode === mode && r.user === user);
    if (!s.greeted || /^(\/start|меню|старт)$/i.test(text)) {
      const greeting = !s.greeted ? (mode === "barber" ? "Здравствуйте! Запись в парикмахерскую.\n" : "Здравствуйте! Бронирование столиков кафе.\n") : "";
      s.greeted = true; s.step = "menu"; s.draft = {};
      return greeting + main;
    }
    if (s.step === "menu") {
      if (text === "2" || text === "3" || text === "4") {
        const records = own();
        if (!records.length) return "У вас пока нет записей или броней.\n" + main;
        s.step = "record"; s.action = text; s.ids = records.map(r=>r.id);
        return menu(records.map(describe)) + "\nВыберите номер записи.";
      }
      if (text !== "1") return main;
      s.draft = {}; s.step = mode === "barber" ? "service" : "guests";
      return mode === "barber" ? "Выберите услугу\n" + menu(services) : "Сколько гостей? Выберите число от 1 до 6.";
    }
    if (s.step === "record") {
      const r = own().find(x => x.id === s.ids[Number(text)-1]);
      if (!r) return "Выберите номер из списка.";
      s.step = "menu";
      if (s.action === "2") return describe(r) + "\n" + main;
      if (s.action === "4") {
        db.records = db.records.filter(x=>x.id !== r.id);
        return (mode === "barber" ? "Запись отменена." : "Бронь отменена.") + "\n" + main;
      }
      s.draft = {...r, moveId:r.id}; s.step = "date"; s.dates = dates(now);
      return "Выберите новую дату\n" + menu(s.dates);
    }
    const d = s.draft;
    if (s.step === "service" && services[Number(text)-1]) {
      d.service = services[Number(text)-1]; s.step = "master"; return "Выберите мастера\n" + menu(masters);
    }
    if (s.step === "master" && masters[Number(text)-1]) {
      d.master = masters[Number(text)-1]; s.step = "date"; s.dates = dates(now); return "Выберите дату\n" + menu(s.dates);
    }
    if (s.step === "guests" && /^[1-6]$/.test(text)) {
      d.guests = Number(text); s.step = "zone"; return "Выберите зону\n" + menu(zones);
    }
    if (s.step === "zone" && zones[Number(text)-1]) {
      d.zone = zones[Number(text)-1]; s.step = "date"; s.dates = dates(now); return "Выберите дату\n" + menu(s.dates);
    }
    if (s.step === "date" && s.dates[Number(text)-1]) {
      d.date = s.dates[Number(text)-1]; s.times = hours.filter(t=>available(db,d,mode,t));
      if (!s.times.length) return "На эту дату свободного времени нет. Выберите другую дату.\n" + menu(s.dates);
      s.step = "time"; return "Свободное время\n" + menu(s.times);
    }
    if (s.step === "time" && s.times[Number(text)-1]) {
      d.time = s.times[Number(text)-1];
      if (d.moveId) { s.step = "confirm"; return "Новая дата " + d.date + " " + d.time + ".\n1. Подтвердить\n2. Отменить"; }
      s.step = "name"; return "Как вас зовут?";
    }
    if (s.step === "name" && text.length >= 2 && text.length <= 80) {
      d.name = text; s.step = "phone"; return "Введите номер телефона.";
    }
    if (s.step === "phone" && /^\+?[\d ()-]{7,20}$/.test(text)) {
      d.phone = text; s.step = "confirm"; return describe(d) + "\n1. Подтвердить\n2. Отменить";
    }
    if (s.step === "confirm") {
      if (text === "2") { s.step = "menu"; s.draft = {}; return "Действие отменено.\n" + main; }
      if (text === "1") {
        if (!available(db,d,mode,d.time)) {
          s.step = "date"; s.dates = dates(now);
          return "Это время уже занято. Выберите дату\n" + menu(s.dates);
        }
        const id = d.moveId || (globalThis.crypto?.randomUUID?.() || Date.now() + "-" + Math.random().toString(36).slice(2));
        const record = {...d, id, mode, user}; delete record.moveId;
        db.records = db.records.filter(r=>r.id !== id); db.records.push(record);
        s.step = "menu"; s.draft = {}; return (mode === "barber" ? "Запись подтверждена." : "Бронь подтверждена.") + "\n" + describe(record) + "\n" + main;
      }
    }
    return "Проверьте ввод и выберите предложенный вариант. Для выхода напишите «меню».";
  }
  return {reply, dates, available};
});

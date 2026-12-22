"use strict";
const $ = id => document.getElementById(id);
const storageKey = "portfolio-profile-v1";
let profile = { ...SITE_DEFAULTS };
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
  const oldDefaultAbout = "Изучаю веб-разработку и создаю небольшие приложения, чтобы закреплять знания на практике. Мне интересны понятные интерфейсы и удобные решения.";
  const previousDefaultAbout = "Занимаюсь созданием веб-сайтов, WhatsApp- и Telegram-ботов. Продолжаю изучать веб-разработку и создавать понятные и удобные интерфейсы.";
  for (const key of ["name","about","github","email","telegram"]) {
    if (key === "about" && [oldDefaultAbout, previousDefaultAbout].includes(saved[key])) continue;
    if (typeof saved[key] === "string") profile[key] = saved[key];
  }
} catch {}
function store(key, value) { try { localStorage.setItem(key,value); } catch {} }
function element(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}
function validGithub(value) {
  if (!value) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "github.com" && url.pathname.length > 1 && !url.username && !url.password ? url.href : "";
  } catch { return ""; }
}
function telegramName(value) {
  const name = String(value || "").trim().replace(/^@/, "");
  return /^[a-zA-Z0-9_]{5,32}$/.test(name) ? name : "";
}
async function copyTelegram(name) {
  const text = "@" + name;
  const status = $("copy-status");
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
    else throw new Error("Clipboard unavailable");
  } catch {
    const field = document.createElement("textarea");
    field.value = text;
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.append(field);
    field.select();
    let copied = false;
    try { copied = document.execCommand("copy"); } catch {}
    finally { field.remove(); }
    if (!copied) { status.textContent = "Не удалось скопировать. Ник — " + text; return; }
  }
  status.textContent = "Скопировано: " + text;
}
function projectUrl(value) {
  if (typeof value !== "string") return "";
  if (/^[a-zA-Z0-9_./-]+(?:\?[a-zA-Z0-9_=&-]+)?$/.test(value) && !value.includes("..") && !value.startsWith("/")) return value;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : "";
  } catch { return ""; }
}
const previews = {
  barber: '<rect width="360" height="220" fill="#dce4ff"/><rect x="35" y="16" width="290" height="188" rx="12" fill="#fff"/><rect x="35" y="16" width="290" height="38" rx="12" fill="#304fcb"/><text x="53" y="40" font-size="13" fill="#fff">Barber Booking</text><rect x="51" y="68" width="188" height="32" rx="8" fill="#edf0f9"/><text x="62" y="88" font-size="11" fill="#25365f">Выберите мастера</text><g fill="#dce4ff"><rect x="51" y="116" width="65" height="28" rx="6"/><rect x="124" y="116" width="65" height="28" rx="6"/></g><text x="61" y="134" font-size="11" fill="#25365f">10:00</text><text x="134" y="134" font-size="11" fill="#25365f">11:00</text>',
  table: '<rect width="360" height="220" fill="#dce9de"/><rect x="35" y="16" width="290" height="188" rx="12" fill="#fff"/><rect x="35" y="16" width="290" height="38" rx="12" fill="#42664e"/><text x="53" y="40" font-size="13" fill="#fff">Cafe Table</text><rect x="54" y="69" width="210" height="35" rx="8" fill="#e7f0e8"/><text x="65" y="90" font-size="11" fill="#28452e">На сколько гостей столик?</text><rect x="112" y="119" width="190" height="32" rx="8" fill="#c9dfca"/><text x="125" y="139" font-size="11" fill="#28452e">4 гостя</text>',
  mokka: '<rect width="360" height="220" fill="#e6d8c8"/><rect x="25" y="15" width="310" height="190" rx="10" fill="#faf7f1"/><text x="40" y="39" font-family="Georgia" font-size="17" fill="#704b36">Mokka</text><path d="M40 49H320" stroke="#ded3c6"/><text x="40" y="74" font-family="Georgia" font-size="17" fill="#30251e">Меню кафе</text><g fill="#e6d8c8"><rect x="40" y="87" width="84" height="65" rx="6"/><rect x="137" y="87" width="84" height="65" rx="6"/><rect x="234" y="87" width="84" height="65" rx="6"/></g><g fill="#704b36"><circle cx="82" cy="120" r="19"/><circle cx="179" cy="120" r="19"/><circle cx="276" cy="120" r="19"/></g>',
  coffee: '<rect x="0" y="0" width="360" height="220" fill="#dce4ff"/><rect x="27" y="22" width="306" height="190" rx="7" fill="#fff" stroke="#bac9f0"/><path d="M27 47H333" stroke="#d5dcec"/><text x="40" y="39" font-size="10" font-weight="700" fill="#25365f">Кофейня</text><rect x="40" y="59" width="136" height="12" rx="3" fill="#304fcb"/><rect x="40" y="83" width="170" height="26" rx="4" fill="#edf0f9"/><rect x="40" y="115" width="170" height="26" rx="4" fill="#edf0f9"/><rect x="40" y="147" width="170" height="26" rx="4" fill="#edf0f9"/><rect x="222" y="83" width="97" height="90" rx="5" fill="#dce4ff"/><path d="M52 96H130M52 128H142M52 160H116" stroke="#8797c0" stroke-width="4" stroke-linecap="round"/><text x="232" y="102" font-size="10" fill="#25365f">Корзина</text><rect x="232" y="143" width="75" height="15" rx="3" fill="#304fcb"/>',
  habits: '<rect width="360" height="220" fill="#e7eaf4"/><rect x="27" y="22" width="306" height="190" rx="7" fill="#fff" stroke="#bac9f0"/><path d="M27 47H333" stroke="#d5dcec"/><text x="40" y="39" font-size="10" font-weight="700" fill="#25365f">Привычки</text><rect x="40" y="60" width="125" height="10" rx="3" fill="#304fcb"/><path d="M40 96H101M40 128H92M40 160H106" stroke="#8797c0" stroke-width="5" stroke-linecap="round"/><g fill="#e3e9f8"><rect x="123" y="84" width="196" height="24" rx="4"/><rect x="123" y="116" width="196" height="24" rx="4"/><rect x="123" y="148" width="196" height="24" rx="4"/></g><g fill="#304fcb"><circle cx="137" cy="96" r="7"/><circle cx="163" cy="96" r="7"/><circle cx="189" cy="96" r="7"/><circle cx="137" cy="128" r="7"/><circle cx="163" cy="128" r="7"/><circle cx="137" cy="160" r="7"/></g>',
  tasks: '<rect width="360" height="220" fill="#dce4ff"/><rect x="27" y="22" width="306" height="190" rx="7" fill="#fff" stroke="#bac9f0"/><path d="M27 47H333" stroke="#d5dcec"/><text x="40" y="39" font-size="10" font-weight="700" fill="#25365f">Планировщик</text><rect x="40" y="60" width="112" height="10" rx="3" fill="#304fcb"/><g fill="#edf0f9"><rect x="40" y="84" width="279" height="26" rx="4"/><rect x="40" y="116" width="279" height="26" rx="4"/><rect x="40" y="148" width="279" height="26" rx="4"/></g><g stroke="#8797c0" stroke-width="2" fill="#fff"><rect x="49" y="91" width="12" height="12" rx="2"/><rect x="49" y="123" width="12" height="12" rx="2"/><rect x="49" y="155" width="12" height="12" rx="2"/></g><path d="M73 97H207M73 129H183M73 161H221" stroke="#8797c0" stroke-width="4" stroke-linecap="round"/>'
};
function render() {
  $("brand-name").textContent = profile.name.trim() || "Портфолио";
  $("hero-name").textContent = profile.name.trim() || "Начинающий разработчик";
  $("about-text").textContent = profile.about;
  const grid = $("project-grid");
  grid.replaceChildren();
  $("project-count").textContent = profile.projects.length + " проекта";
  for (const project of profile.projects) {
    const card = element("article","project-card");
    const preview = element("div","preview");
    preview.setAttribute("aria-hidden","true");
    preview.innerHTML = '<svg viewBox="0 0 360 220" xmlns="http://www.w3.org/2000/svg">' + (previews[project.preview] || previews.tasks) + '</svg>';
    const body = element("div","card-body");
    const tech = element("div","tech");
    for (const t of project.tech) tech.append(element("span","",t));
    const link = element("a","project-link","Посмотреть проект");
    const target = projectUrl(project.url);
    if (target) link.href = target;
    else link.hidden = true;
    link.setAttribute("aria-label","Посмотреть проект «" + project.title + "»");
    body.append(element("span","tag","Учебный проект"),element("h3","",project.title),element("p","",project.description),tech,link);
    card.append(preview,body); grid.append(card);
  }
  const contacts = $("contact-links");
  contacts.replaceChildren();
  const github = validGithub(profile.github);
  if (github) { const a = element("a","button secondary","GitHub"); a.href=github; a.target="_blank"; a.rel="noopener noreferrer"; contacts.append(a); }
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)) {
    const a = element("a","button primary","Написать на email"); a.href="mailto:"+encodeURIComponent(profile.email).replace(/%40/g,"@"); contacts.append(a);
  }
  const telegram = telegramName(profile.telegram);
  if (telegram) {
    const a = element("a","button secondary","Telegram: @" + telegram);
    a.href = "https://t.me/" + telegram; a.target = "_blank"; a.rel = "noopener noreferrer";
    const copy = element("button","button secondary","Скопировать ник");
    copy.type = "button";
    copy.addEventListener("click",()=>copyTelegram(telegram));
    contacts.append(a, copy);
  }
  $("contact-empty").hidden = contacts.children.length > 0;
}
let theme = "light";
try { theme = localStorage.getItem("portfolio-theme") === "dark" ? "dark" : "light"; } catch {}
function applyTheme() {
  document.documentElement.dataset.theme = theme;
  $("theme").setAttribute("aria-label",theme === "dark" ? "Включить светлую тему" : "Включить тёмную тему");
  $("theme").innerHTML = theme === "dark"
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M20 15.2A8.5 8.5 0 0 1 8.8 4a8.5 8.5 0 1 0 11.2 11.2Z"/></svg>';
}
$("theme").addEventListener("click",()=>{theme=theme==="dark"?"light":"dark";store("portfolio-theme",theme);applyTheme();});
const dialog = $("editor-dialog"), form = $("profile-form");
function openEditor() {
  for (const key of ["name","about","github","email","telegram"]) form.elements[key].value=profile[key] || "";
  $("form-message").textContent=""; dialog.showModal();
}
$("edit").addEventListener("click",openEditor);
$("edit-contact").addEventListener("click",openEditor);
$("close-dialog").addEventListener("click",()=>dialog.close());
function readForm() {
  const values = Object.fromEntries(["name","about","github","email","telegram"].map(k=>[k,form.elements[k].value.trim()]));
  if (values.github && !validGithub(values.github)) { $("form-message").textContent="Укажите ссылку вида https://github.com/имя."; return null; }
  if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) { $("form-message").textContent="Проверьте email."; return null; }
  if (values.telegram && !telegramName(values.telegram)) { $("form-message").textContent="Укажите корректный ник Telegram."; return null; }
  return values;
}
form.addEventListener("submit",e=>{
  e.preventDefault(); const values=readForm(); if (!values) return;
  profile={...profile,...values};store(storageKey,JSON.stringify(values));render();dialog.close();
});
$("export").addEventListener("click",()=>{
  const values=readForm();if(!values)return;
  const data={...profile,...values};
  const blob=new Blob(["const SITE_DEFAULTS = "+JSON.stringify(data,null,2)+";\n"],{type:"text/javascript"});
  const url=URL.createObjectURL(blob),a=element("a");a.href=url;a.download="site-data.js";a.click();URL.revokeObjectURL(url);
  $("form-message").textContent="Файл скачан. Замените им site-data.js в папке сайта.";
});
applyTheme();render();

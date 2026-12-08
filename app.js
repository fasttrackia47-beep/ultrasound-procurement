import { icon, button, positionTags, stepTag, resultPanel } from "./ui.js";
import { catalog } from "./catalog.js";

const title = "Система ультразвуковой визуализации универсальная, с питанием от сети";
const code = "26.60.12.132-00000036";
const key = "ultrasound-catalog-v2";
const required = catalog.filter(q => q.required);
const byId = new Map(catalog.map(q => [q.id, q]));
const app = document.querySelector("#app");
const fresh = () => ({ answers: {}, enabled: {}, skipped: [], current: 1, page: "question", status: "draft", saved: false });
let state = fresh(), storageOK = true;
try {
  const draft = JSON.parse(localStorage.getItem(key));
  if (draft && draft.answers && Array.isArray(draft.skipped) && byId.has(draft.current)) state = draft;
} catch { storageOK = false; }

function persist() {
  try { localStorage.setItem(key, JSON.stringify(state)); storageOK = true; }
  catch { storageOK = false; }
}
state.enabled ??= {};
const answers = id => state.answers[id] || [];
function eligible(q) {
  if (q.parent && !answers(q.parent).includes("Да")) return false;
  if (q.id === 33) return answers(32).includes("Да");
  if (q.id === 21) return [0,1].includes(byId.get(1).options.indexOf(answers(1)[0]));
  return true;
}
function choices(q) {
  const design = byId.get(1).options.indexOf(answers(1)[0]);
  return q.options.filter(v => {
    if (!v.includes("(для ")) return true;
    return v.includes("стационарного") ? design === 0 : design === 1 || design === 2;
  });
}
function route() {
  return required.flatMap(q => [q, ...catalog.filter(c => c.parent === q.id && eligible(c))]);
}
function updateAnswer(q, values) {
  state.answers[q.id] = values;
  state.skipped = state.skipped.filter(id => id !== q.id);
  for (const field of catalog) {
    if (!eligible(field)) {
      delete state.answers[field.id];
      delete state.enabled[field.id];
      state.skipped = state.skipped.filter(id => id !== field.id);
    } else if (state.answers[field.id]) {
      state.answers[field.id] = answers(field.id).filter(v => choices(field).includes(v));
    }
  }
  state.saved = false;
}
function header() {
  return (
    button("list", icon("back") + " К списку закупок", "backlink") +
    '<header class="header"><div><h1>' +
    title +
    "</h1>" + positionTags(storageOK ? "Черновик сохранён" : "Черновик в этой вкладке", state.page === "review" ? null : code) + "</div>" +
    button(
      "menu",
      icon("more"),
      "iconbtn more",
      'aria-label="Действия с закупкой" aria-expanded="false" aria-controls="record-menu"',
    ) +
    '<div class="menu" id="record-menu" hidden>' +
    button("edit", "Редактировать") +
    button("archive", "Отправить в архив") +
    button("delete", "Удалить", "delete") +
    "</div></header>"
  );
}
function summaryRow(label, value, target, required = false, editable = false) {
  const filled = value !== null && value !== "";
  const tag = editable ? "button" : "div";
  return (
    "<" +
    tag +
    ' class="row ' +
    (editable ? "edit" : "") +
    (required && !filled ? " required-missing" : "") +
    '" ' +
    (editable ? 'type="button" data-edit="' + target + '"' : "") +
    '><span class="status ' +
    (filled ? "" : "empty") +
    '">' +
    icon(filled ? "filled" : required ? "warning" : "empty") +
    '</span><span class="rowtext"><span class="label">' +
    label +
    (required ? " *" : "") +
    '</span><span class="value">' +
    (filled ? value : "Не указано") +
    "</span></span>" +
    (editable ? '<span class="chev">' + icon("chevron") + "</span>" : "") +
    "</" +
    tag +
    ">"
  );
}
function fullLabel(q) {
  return q.parent ? q.label + " · " + byId.get(q.parent).label : q.label;
}
function isOptionalFlag(q) {
  return !q.required && q.options.length === 1 && q.options[0] === "Да";
}
function options(q, selected, name) {
  const flag = isOptionalFlag(q);
  const flagLabel = q.label === "Режим сканирования 4D" ? "Требуется режим 4D" : "Включить в описание";
  return choices(q).map(v => {
    const index = q.options.indexOf(v);
    return `<label class="option"><input type="${q.multiple || flag ? "checkbox" : "radio"}" name="${name}" value="${index}" ${selected.includes(v) ? "checked" : ""}><span>${flag ? flagLabel : v}</span></label>`;
  }).join("");
}
function rows(fields, editable) {
  return fields.map(q => summaryRow(fullLabel(q), answers(q.id).join(", "), q.id, q.required, editable)).join("");
}
function description() {
  const fields = catalog.filter(q => eligible(q) && (answers(q.id).length || state.skipped.includes(q.id)));
  return fields.length ? rows(fields, false) : '<p class="empty-summary">Здесь появятся ваши ответы о комплектации аппарата. Перед сохранением вы сможете изменить ответы и заполнить пропущенные характеристики</p>';
}
function question() {
  const steps = route(), q = byId.get(state.current), index = steps.findIndex(field => field.id === q.id);
  const title = q.id === 1 ? "Какое конструктивное исполнение указать?" : q.required ? "Нужен ли " + q.label.toLowerCase() + "?" : q.label;
  const note = q.parent ? byId.get(q.parent).label : q.required ? "Обязательная характеристика" : "";
  return `<section class="panel question"><div class="content"><div class="question-title"><h2 id="view-heading" tabindex="-1">${title}</h2>${stepTag(index+1,steps.length)}</div><p class="sub">${note}</p>
    <div class="options" aria-labelledby="view-heading" role="${q.multiple || isOptionalFlag(q) ? "group" : "radiogroup"}">${options(q, answers(q.id), "answer")}</div>
    <p class="error" id="answer-hint" hidden role="alert">Выберите ответ или нажмите «Пропустить»</p></div>
    <div class="actions">${button("back",icon("back"),"iconbtn",'aria-label="Назад"')}${button("continue", (index === steps.length-1 ? "Проверить описание" : "Продолжить")+" "+icon("next"),"primary")}${button("skip","Пропустить","textbtn")}</div></section>
    <aside class="panel sidebar live-description"><h2>Описание позиции</h2><div class="summary">${description()}</div></aside>`;
}
function optionalRow(q) {
  const on = Boolean(answers(q.id).length || state.enabled[q.id]);
  return `<div class="optional-item"><label class="optional-switch">${q.label}
    <input type="checkbox" role="switch" data-toggle="${q.id}" aria-controls="choices-${q.id}" ${on ? "checked" : ""}></label>
    <div class="optional-choices" id="choices-${q.id}" data-optional="${q.id}" ${on ? "" : "hidden"}>${options(q,answers(q.id),"optional-"+q.id)}</div></div>`;
}
function refreshReview() {
  const opened = new Set(Array.from(app.querySelectorAll("details[open]"), d => d.dataset.group));
  const focus = document.activeElement;
  const selector = focus?.dataset.toggle ? '[data-toggle="'+focus.dataset.toggle+'"]' :
    focus?.name?.startsWith("optional-") ? 'input[name="'+focus.name+'"][value="'+focus.value+'"]' : null;
  render();
  for (const d of app.querySelectorAll("details")) d.open = opened.has(d.dataset.group);
  if (selector) app.querySelector(selector)?.focus({preventScroll:true});
}
function review() {
  const optional = catalog.filter(q => !q.required && eligible(q));
  const groups = new Map();
  for (const q of optional) {
    const label = q.parent ? byId.get(q.parent).label : "Общие характеристики";
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(q);
  }
  const missing = required.filter(q => !answers(q.id).length).map(q => [q.id,q.label]);
  return `<div class="review-column"><section class="panel content"><h2 id="view-heading" tabindex="-1">Обязательные характеристики</h2><div class="summary">${rows(required,true)}</div></section>
    <section class="optional panel"><h2>Необязательные характеристики из КТРУ</h2>${Array.from(groups, ([label,fields]) => `<details class="catalog-group" data-group="${fields[0].id}"><summary>${label} <small>${fields.filter(q=>answers(q.id).length).length}/${fields.length}</small></summary>${fields.map(optionalRow).join("")}</details>`).join("")}</section></div>
    ${resultPanel(missing, required.length, optional.filter(q => answers(q.id).length).length, state.saved, optional.length)}`;
}
function list() {
  return `<section class="list"><h1 id="view-heading" tabindex="-1">Закупки</h1><article class="record">${state.status === "draft"
    ? '<div><h2>Аппарат УЗИ</h2><p class="sub">КТРУ '+code+'</p></div>'+button("resume",state.saved ? "Открыть описание" : "Продолжить заполнение")
    : '<p>'+ (state.status === "archived" ? "Закупка в архиве" : "Закупка удалена")+'</p>'+button("reset","Начать новую закупку")}</article></section>`;
}
function render() {
  app.innerHTML = state.page === "list" ? list() : header() + '<div class="grid '+(state.page === "review" ? "review" : "")+'">'+(state.page === "review" ? review() : question())+'</div>';
}
const radioAdvanceDelay = 750;
let radioAdvanceTimer;

function navigate(page, current = state.current) {
  clearTimeout(radioAdvanceTimer);
  state.page = page; state.current = current; persist(); render();
  document.querySelector("#view-heading")?.focus({preventScroll:true});
  window.scrollTo(0,0);
}
function advance() {
  const steps = route(), next = steps[steps.findIndex(q=>q.id===state.current)+1];
  navigate(next ? "question" : "review", next?.id);
}
const edit = document.querySelector("#edit-dialog"), form = document.querySelector("#edit-form");
let editing;
form.querySelector(".edit-close").innerHTML = icon("close");
form.querySelector(".edit-close").onclick = () => edit.close();
function openEditor(id) {
  editing = byId.get(id);
  document.querySelector("#edit-title").textContent=fullLabel(editing);
  document.querySelector("#edit-options").innerHTML=options(editing,answers(id),"edit-answer");
  form.querySelector('[type=submit]').disabled=editing.required && !answers(id).length;
  form.querySelector(".clear-answer")?.remove();
  if (!editing.required) form.querySelector('[type=submit]').insertAdjacentHTML("afterend",button("clear","Не указывать","textbtn clear-answer"));
  edit.showModal();
}
form.onchange = () => { form.querySelector('[type=submit]').disabled=false; };
function saveEdit(values) {
  const expanded=Array.from(app.querySelectorAll("details[open]"),d=>d.querySelector("summary").firstChild.textContent);
  updateAnswer(editing,values);persist();edit.close();render();
  for(const d of app.querySelectorAll("details")) d.open=expanded.includes(d.querySelector("summary").firstChild.textContent);
  app.querySelector('[data-edit="'+editing.id+'"]')?.focus({preventScroll:true});
}
form.onclick = e => { if(e.target.closest('[data-action=clear]')) saveEdit([]); };
form.onsubmit = e => { e.preventDefault();saveEdit(Array.from(form.querySelectorAll("input:checked"),i=>editing.options[Number(i.value)])); };
app.onchange = e => {
  const toggle=e.target.closest("[data-toggle]"), optional=e.target.closest("[data-optional]");
  if(toggle || optional){
    const q=byId.get(Number(toggle ? toggle.dataset.toggle : optional.dataset.optional));
    if(toggle){
      state.enabled[q.id]=toggle.checked;
      if(!toggle.checked) updateAnswer(q,[]);
    } else updateAnswer(q,Array.from(optional.querySelectorAll("input:checked"),i=>q.options[Number(i.value)]));
    persist(); refreshReview(); return;
  }
  if (e.target.name === "answer" && e.target.type === "checkbox") saveQuestionSelection();
};
function saveQuestionSelection() {
  const q = byId.get(state.current);
  const selected = app.querySelectorAll('[name="answer"]:checked');
  updateAnswer(q, Array.from(selected, input => q.options[Number(input.value)]));
  persist();
  app.querySelector(".live-description .summary").innerHTML = description();
  app.querySelector("#answer-hint").hidden = true;
}

app.onclick = e => {
  const radio=e.target.closest('input[type=radio][name=answer]');
  if (radio) {
    saveQuestionSelection();
    clearTimeout(radioAdvanceTimer);
    radioAdvanceTimer = setTimeout(advance, radioAdvanceDelay);
    return;
  }
  const target=e.target.closest("[data-edit]");if(target){openEditor(Number(target.dataset.edit));return;}
  const action=e.target.closest("[data-action]")?.dataset.action;
  if (action) clearTimeout(radioAdvanceTimer);
  const menu=app.querySelector("#record-menu"),trigger=app.querySelector('[data-action=menu]');
  if(menu){menu.hidden=action==="menu" ? !menu.hidden : true;trigger.setAttribute("aria-expanded",String(!menu.hidden));}
  switch(action){
    case "skip": updateAnswer(byId.get(state.current),[]);state.skipped.push(state.current);advance();break;
    case "continue":
      if (answers(state.current).length || isOptionalFlag(byId.get(state.current))) {
        advance();
      } else {
        const hint = app.querySelector("#answer-hint");
        hint.hidden = false;
        const firstOption = app.querySelector('[name="answer"]');
        firstOption.setAttribute("aria-describedby", hint.id);
        firstOption.focus();
        hint.scrollIntoView({ block: "nearest" });
      }
      break;
    case "back": {const steps=route(),prev=steps[steps.findIndex(q=>q.id===state.current)-1];navigate(prev?"question":"list",prev?.id);break;}
    case "edit": navigate("review");break;
    case "save": if(required.some(q=>!answers(q.id).length))break;
      if(state.saved)navigate("list");else{state.saved=true;persist();render();document.querySelector("[data-action=save]").focus();}break;
    case "resume": navigate(state.saved || state.inReview ? "review" : "question");break;
    case "list": state.inReview=state.page==="review";navigate("list");break;
    case "archive": state.status="archived";navigate("list");break;
    case "delete": document.querySelector("#dialog").showModal();break;
    case "reset": state=fresh();navigate("question",1);break;
  }
};
document.querySelector("#dialog").onclose=e=>{if(e.target.returnValue==="delete"){state=fresh();state.status="deleted";navigate("list");}e.target.returnValue="";};
document.addEventListener("keydown",e=>{if(e.key==="Escape"){const menu=app.querySelector("#record-menu");if(menu&&!menu.hidden){menu.hidden=true;const trigger=app.querySelector('[data-action=menu]');trigger.setAttribute("aria-expanded","false");trigger.focus();}}});
render();

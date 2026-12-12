import { icon, fieldStatus, button, positionTags, stepTag, resultPanel } from "./ui.js";
import { catalog } from "./catalog.js";

const title = "Система ультразвуковой визуализации универсальная, с питанием от сети";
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
if (state.page === "review") state.inReview = true;
state.page = "list";
const answers = id => state.answers[id] || [];
function eligible(q, read = answers) {
  if (q.parent && !read(q.parent).includes("Да")) return false;
  if (q.id === 33) return read(32).includes("Да");
  if (q.id === 21) return [0,1].includes(byId.get(1).options.indexOf(read(1)[0]));
  return true;
}
function choices(q, read = answers) {
  const design = byId.get(1).options.indexOf(read(1)[0]);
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
    <div class="actions">${button("back",icon("back"),"iconbtn",'aria-label="Назад"')}${button("skip","Пропустить","textbtn")}${button("continue", (index === steps.length-1 ? "Проверить заполнение" : "Продолжить")+" "+icon("next"),"primary")}</div></section>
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
const testKey = "ultrasound-inline-progressive-v1";
const emptyTest = () => ({ answers: {}, omitted: {}, skipped: {}, saved:false });
const draftPrefix = testKey + ":";
const draftIdPattern = /^[a-f0-9-]{36}$/;
const routeId = location.hash.slice("#uz-test/".length);
let draftId = draftIdPattern.test(routeId) ? routeId : "";
let showTest = location.hash === "#uz-test" || Boolean(draftId);
function draftKey(id) { return id ? draftPrefix + id : testKey; }
function readDraft(id) {
  try {
    const stored = JSON.parse(localStorage.getItem(draftKey(id)));
    if (stored?.answers && stored.omitted) return {...emptyTest(), ...stored};
  } catch {}
  return emptyTest();
}
function draftIds() {
  try {
    return Object.keys(localStorage).filter(key => key.startsWith(draftPrefix))
      .map(key => key.slice(draftPrefix.length)).filter(id => draftIdPattern.test(id));
  } catch { return []; }
}
if (showTest && !draftId) {
  try {
    if ([window, window.top].some(frame => frame.performance.getEntriesByType("navigation")[0]?.type === "reload")) localStorage.removeItem(testKey);
  } catch {}
}
let testDraft = readDraft(draftId);
const testAnswers = id => testDraft.answers[id] || [];
const testCount = () => required.filter(q => testAnswers(q.id).length).length;
function storeTest() {
  try { localStorage.setItem(draftKey(draftId), JSON.stringify(testDraft)); }
  catch { document.querySelector("#announce").textContent = "Ответы доступны только в этой вкладке"; }
}
function inlineField(q, open) {
  const current = open && !handled(q);
  const flag = isOptionalFlag(q);
  const selected = testAnswers(q.id);
  const skipped = testDraft.skipped[q.id];
  const value = skipped ? "Пропущено" : testDraft.omitted[q.id] ? "Не требуется" : selected.join(", ");
  const values = flag ? ["Включить в описание","Не требуется"] : choices(q,testAnswers);
  const inputs = values.map((v,i) => {
    const checked = flag ? (i === 0 ? selected.length > 0 : testDraft.omitted[q.id]) : selected.includes(v);
    return `<label class="option"><input type="${q.multiple ? "checkbox" : "radio"}" name="inline-${q.id}" value="${i}" ${checked ? "checked" : ""}><span>${v}</span></label>`;
  }).join("");
  const omit = !q.required && !flag ? `<label class="option"><input type="${q.multiple ? "checkbox" : "radio"}" name="inline-${q.id}" value="omit" ${testDraft.omitted[q.id] ? "checked" : ""}><span>Не требуется</span></label>` : "";
  const completed = answered(q);
  const mark = fieldStatus(skipped ? "skipped" : completed ? "filled" : "pending");
  return `<details class="inline-field" data-field="${q.id}" ${open ? "open" : ""}><summary ${current ? 'aria-disabled="true" tabindex="-1"' : ""}>${mark}<span class="label">${fullLabel(q)}</span><span class="value${testDraft.omitted[q.id] && !skipped ? " omitted-value" : ""}">${value}</span>${current ? "" : icon("chevron")}</summary><div class="inline-choices"><div class="options">${inputs}${omit}</div>${testReview ? "" : button("inline-skip","Пропустить","secondary")}${q.multiple ? button("inline-done","Продолжить","primary",selected.length || testDraft.omitted[q.id] ? "" : "disabled") : ""}</div></details>`;
}
let compactTestHeader = false;
function sectionProgress(fields, label) {
  const done = fields.filter(answered).length;
  return `<div class="progress-heading"><h3>${label}</h3><span class="sub">Заполнено ${done} из ${fields.length}</span></div><div class="inline-progress" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="${fields.length}" aria-valuenow="${done}" style="--fraction:${fields.length ? done / fields.length : 0}"><span></span></div>`;
}
let testReview = false;
let showAllCharacteristics = false;
function answered(q) {
  return testAnswers(q.id).length > 0 || testDraft.omitted[q.id];
}
function handled(q) {
  return answered(q) || testDraft.skipped[q.id];
}
function fieldCard(title, allFields, fields, next) {
  if (!fields.length) return "";
  return `<section class="panel content inline-characteristics"><header>${sectionProgress(allFields, title)}</header><div class="inline-fields">${fields.map(q => inlineField(q,q === next)).join("")}</div></section>`;
}
function reviewGroup(id, title, fields) {
  if (!fields.length) return "";
  return `<details class="panel content review-group" data-group="${id}"><summary>${title}${icon("chevron")}</summary><div class="inline-fields">${fields.map(q => inlineField(q,false)).join("")}</div></details>`;
}
function fillTestToNinety() {
  const target = Math.round(required.length * 0.9);
  for (const q of required) {
    if (testCount() >= target) break;
    if (handled(q)) continue;
    const options = choices(q,testAnswers);
    const value = q.id > 2 && options.includes("Нет") ? "Нет" : options[0];
    if (value) testDraft.answers[q.id] = [value];
  }
  storeTest();
  render();
  const field = app.querySelector(".inline-field[open]");
  revealInline(field,false);
  field?.querySelector("input")?.focus({preventScroll:true});
}
function missingHeading(count) {
  return count ? `Есть пропуски в обязательных характеристиках: ${count}` : "Все обязательные характеристики заполнены";
}
function inlineScreen() {
  const available = catalog.filter(q => eligible(q,testAnswers));
  const optional = available.filter(q => !q.required);
  const ordered = [...required,...optional];
  const next = showAllCharacteristics ? null : ordered.find(q => !handled(q));
  const visible = next ? ordered.slice(0, ordered.indexOf(next)+1) : ordered;
  let body;
  const missing = required.filter(q => !testAnswers(q.id).length);
  const footer = button("inline-review","Проверить заполнение","primary button-large");
  if (testReview) {
    body = missing.length ? `<section class="panel content inline-characteristics review-missing"><header><h3 aria-live="polite">${missingHeading(missing.length)}</h3><p class="sub">Ответьте на вопросы ниже и повторите проверку. Если ответов пока нет, можно вернуться к списку закупок и продолжить позже.</p></header><div class="inline-fields">${missing.map(q => inlineField(q,true)).join("")}</div></section>` : "";
    body += reviewGroup("required","Обязательные характеристики",required.filter(q => testAnswers(q.id).length))
      + reviewGroup("optional","Опциональные характеристики",optional.filter(q => testAnswers(q.id).length));
  } else {
    body = fieldCard("Обязательные характеристики",required,visible.filter(q => q.required),next)
      + fieldCard("Опциональные характеристики",optional,visible.filter(q => !q.required),next);
  }
  const backLink = testReview
    ? button("all-characteristics",icon("back")+" Ко всем характеристикам","backlink")
    : button("list",icon("back")+" К списку закупок","backlink");
  return `<div class="inline-screen${compactTestHeader ? " compact-header" : ""}${testReview ? " inline-review" : ""}"><div class="inline-toolbar">${backLink}${testReview ? "" : button("inline-fill","Заполнить 90% обязательных","textbtn")} </div><section class="panel content"><h2 id="view-heading" tabindex="-1">${title}</h2><p class="sub"><span class="tag step-tag">КТРУ ${code}</span></p></section><div class="inline-scroll"><div class="inline-scroll-content">${body}${testReview || required.every(handled) ? footer : ""}</div></div></div>`;
}
function leaveTest() {
  setTestOpen(false);
  render();
  app.querySelector("#view-heading")?.focus({preventScroll:true});
  window.scrollTo(0,0);
}
function setTestOpen(open) {
  showAllCharacteristics = false;
  compactTestHeader = false;
  testReview = open && testDraft.saved && catalog.filter(q=>eligible(q,testAnswers)).every(handled);
  showTest = open;
  const hash = open ? "#uz-test" + (draftId ? "/" + draftId : "") : "";
  if (parent !== window) parent.postMessage({type:"test-route", hash}, location.origin);
  history.replaceState(null, "", location.pathname + location.search + hash);
}
const inlinePending = new WeakMap();
function scheduleInline(field, skip = false) {
  const prior = inlinePending.get(field);
  if (prior) {
    clearTimeout(prior.timer);
  }
  if (skip) {
    const trigger = field.querySelector('[data-action="inline-skip"]');
    trigger.disabled = true;
    trigger.setAttribute("aria-busy","true");
    trigger.textContent = "Пропускаем…";
    saveInlineAnswer(field, true);
    changeInline(field);
    return;
  }
  saveInlineAnswer(field);
  if (testReview) {
    const remaining = required.length - testCount();
    const heading = app.querySelector(".review-missing h3");
    if (heading) {
      heading.textContent = missingHeading(remaining);
      if (!remaining) {
        const header = heading.closest("header");
        header.querySelector(".sub").textContent = "Проверьте заполнение ещё раз.";
      }
    }
    const value = field.querySelector(".value");
    value.textContent = testDraft.omitted[field.dataset.field] ? "Не требуется" : testAnswers(field.dataset.field).join(", ");
    return;
  }
  const pending = {};
  inlinePending.set(field, pending);
  pending.timer = setTimeout(async () => {
    if (!field.isConnected) return;
    changeInline(field);
  }, radioAdvanceDelay);
}
function saveInlineAnswer(field, skip = false) {
  const omit = field.querySelector('[value="omit"]:checked');
  const q=byId.get(Number(field.dataset.field));
  const values = choices(q,testAnswers);
  const checked = Array.from(field.querySelectorAll('input:checked:not([value="omit"])'));
  delete testDraft.skipped[q.id];
  if (skip) {
    delete testDraft.answers[q.id];
    delete testDraft.omitted[q.id];
    testDraft.skipped[q.id] = true;
  } else if (omit) {
    testDraft.answers[q.id] = [];
    testDraft.omitted[q.id] = true;
  } else if(isOptionalFlag(q) && checked.length) {
    testDraft.omitted[q.id] = checked[0].value === "1";
    testDraft.answers[q.id] = testDraft.omitted[q.id] ? [] : ["Да"];
  } else {
    delete testDraft.omitted[q.id];
    testDraft.answers[q.id] = checked.map(el=>values[Number(el.value)]);
  }
  for(const item of catalog) {
    if(!eligible(item,testAnswers)) {
      delete testDraft.answers[item.id]; delete testDraft.omitted[item.id]; delete testDraft.skipped[item.id];
    } else if(testDraft.answers[item.id]) {
      testDraft.answers[item.id]=testAnswers(item.id).filter(v=>choices(item,testAnswers).includes(v));
    }
  }
  testDraft.saved = false;
  storeTest();
}
app.addEventListener("scroll", event => {
  const list = event.target;
  if (!list.matches?.(".inline-scroll")) return;
  compactTestHeader = list.scrollTop > 0;
  list.closest(".inline-screen").classList.toggle("compact-header", compactTestHeader);
}, true);
function revealInline(field, smooth = true, reviewButton = null) {
  if (!field?.isConnected) return;
  const list = field.closest(".inline-scroll");
  const box = field.getBoundingClientRect();
  const viewport = list.getBoundingClientRect();
  const card = field.closest(".inline-characteristics");
  const bottomGap = parseFloat(getComputedStyle(card).paddingBottom);
  const top = viewport.top + card.querySelector("header").offsetHeight;
  const bottom = viewport.bottom - bottomGap;
  let delta;
  if (reviewButton) {
    // Reveal the new action only as far as the optional section heading allows.
    const actionOverflow = reviewButton.getBoundingClientRect().bottom - viewport.bottom;
    const spaceAbove = card.getBoundingClientRect().top - viewport.top;
    delta = Math.min(Math.max(0, actionOverflow), spaceAbove);
  } else {
    delta = box.height > bottom - top || box.bottom > bottom
      ? box.bottom - bottom : Math.min(0, box.top - top);
  }
  if (Math.abs(delta) > 1) list.scrollBy({top:delta, behavior:smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant"});
}
const validationDialog = document.querySelector("#validation-dialog");
validationDialog.addEventListener("cancel", event => event.preventDefault());
const successDialog = document.querySelector("#validation-success");
successDialog.addEventListener("cancel", event => event.preventDefault());
successDialog.addEventListener("close", leaveTest);
function validateDescription() {
  if (validationDialog.open) return;
  const valid = testCount() === required.length;
  const heading = validationDialog.querySelector("h2");
  const message = validationDialog.querySelector("p");
  heading.textContent = "Проверяем внесённые данные";
  message.textContent = "Сверяем ответы по обязательным характеристикам";
  validationDialog.showModal();
  setTimeout(() => {
    heading.textContent = "Считаем запятые";
    message.textContent = "А также ищем другие ошибки в пунктуации и орфографии";
  }, 1500);
  setTimeout(() => {
    validationDialog.close();
    if (valid) {
      testDraft.saved = true;
      storeTest();
      successDialog.showModal();
    } else {
      testReview = true;
      compactTestHeader = false;
      render();
      app.querySelector("#view-heading").focus({preventScroll:true});
    }
  }, 3000);
}
function changeInline(field) {
  const q = byId.get(Number(field.dataset.field));
  const oldHeight = field.getBoundingClientRect().height;
  const choicesTop = field.querySelector("summary").offsetHeight;
  const scrollTop = field.closest(".inline-scroll").scrollTop;
  const previous = new Map(Array.from(app.querySelectorAll(".inline-field"), el => [el.dataset.field, el]));
  const restoreFocus = field.contains(document.activeElement);
  const focused = document.activeElement;
  const hadReviewButton = Boolean(app.querySelector('[data-action="inline-review"]'));
  const previousBars = [...app.querySelectorAll(".inline-progress")];
  render();
  app.querySelectorAll(".inline-progress").forEach((fresh, i) => {
    const bar = previousBars[i];
    if (!bar) return;
    for (const attr of ["aria-valuenow", "aria-valuemax", "style"]) {
      bar.setAttribute(attr, fresh.getAttribute(attr));
    }
    fresh.replaceWith(bar);
  });
  const next = app.querySelector(".inline-field[open] summary");
  const nextId = next?.closest("details")?.dataset.field;
  for (const fresh of app.querySelectorAll(".inline-field")) {
    const old = previous.get(fresh.dataset.field);
    if (!old || old === field || old.textContent !== fresh.textContent) continue;
    if (fresh.open) old.open = true;
    fresh.replaceWith(old);
  }
  const closed = app.querySelector(`[data-field="${q.id}"]`);
  const entering = nextId ? app.querySelector(`[data-field="${nextId}"]`) : null;
  const list = app.querySelector(".inline-scroll");
  const isNew = entering?.isConnected && !previous.has(entering.dataset.field);
  const newReviewButton = hadReviewButton ? null : list.querySelector('[data-action="inline-review"]');
  // Measure the final layout before either row begins to animate.
  list.scrollTop = scrollTop;
  if (entering && (isNew || restoreFocus)) revealInline(entering, false, newReviewButton);
  if (!showAllCharacteristics && !entering && app.querySelector('[data-action="inline-review"]')) list.scrollTop = list.scrollHeight;
  const destination = list.scrollTop;
  if (closed && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const duration = 300;
    const finalHeight = closed.getBoundingClientRect().height;
    // Keep the outgoing choices visible while their space contracts.
    const outgoing = field.querySelector(".inline-choices").cloneNode(true);
    outgoing.inert = true;
    // Keep the animated copy out of the live radio group so it cannot clear the saved selection.
    outgoing.querySelectorAll('input[type="radio"]').forEach(input => input.removeAttribute("name"));
    outgoing.style.top = choicesTop + "px";
    closed.querySelector("summary").append(outgoing);
    outgoing.classList.add("leaving-choices");
    outgoing.animate([{opacity:1},{opacity:0}], {duration:200, fill:"forwards"});
    closed.querySelector(".value").animate([{opacity:0},{opacity:1}], {delay:160,duration:140,fill:"backwards"});
    const collapse = closed.animate([{height:oldHeight+"px"},{height:finalHeight+"px"}], {duration,easing:"ease-out"});
    collapse.finished.finally(() => outgoing.remove());
    if (isNew) {
      entering.animate([{height:"0px",opacity:0},{height:entering.offsetHeight+"px",opacity:1}],
        {duration,easing:"ease-out"});
    }
    list.scrollTop = scrollTop;
    // Drive both row heights and the viewport with the same easing curve.
    const start = scrollTop;
    const distance = destination - start;
    if (distance || isNew) {
      let cancelled = false;
      const stop = () => { cancelled = true; };
      const listeners = new AbortController();
      for (const event of ["wheel","pointerdown","keydown"]) {
        list.addEventListener(event, stop, {passive:true,signal:listeners.signal});
      }
      function follow() {
        const progress = collapse.effect.getComputedTiming().progress;
        if (!cancelled && list.isConnected && progress !== null) {
          list.scrollTop = start + distance * progress;
          requestAnimationFrame(follow);
        } else {
          if (!cancelled && list.isConnected) {
            list.scrollTop = destination;
            if (isNew) revealInline(entering, true, newReviewButton);
          }
          listeners.abort();
        }
      }
      requestAnimationFrame(follow);
    }
  }
  if (restoreFocus) {
    const target = next?.isConnected ? next : app.querySelector(`.inline-field[data-field="${next?.closest("details")?.dataset.field}"] summary`);
    (target || closed?.querySelector("summary"))?.focus({preventScroll:true});

  } else if (focused?.isConnected) focused.focus({preventScroll:true});
}
const purchaseColumns = {name:"Объект закупки", code:"Код КТРУ", quantity:"Количество", filled:"Обязательные", status:"Статус"};
const purchaseStatuses = {draft:"Черновик", active:"В работе", complete:"Завершено"};
let purchaseSort = {key:null, descending:false};

function purchaseRecord(draft) {
  const filled = required.filter(q => draft.answers[q.id]?.length).length;
  const started = filled || Object.values(draft.answers).some(values => values.length) ||
    Object.values(draft.skipped || {}).some(Boolean) || Object.values(draft.omitted || {}).some(Boolean);
  const stage = draft.saved && filled === required.length ? "complete" : started ? "active" : "draft";
  return {name:title, code, quantity:1, filled, stage, status:purchaseStatuses[stage]};
}
function purchaseRow(record) {
  const {name,code,quantity,filled,status,stage,total = required.length} = record;
  return `<div role="row" class="purchase-row">
    <div role="cell">${name}</div>
    <div role="cell" data-label="Код КТРУ">${code}</div><div role="cell" data-label="Количество">${quantity} шт.</div>
    <div role="cell" data-label="Обязательные">${filled} из ${total}</div>
    <div role="cell" data-label="Статус"><span class="purchase-badge ${stage}">${status}</span></div></div>`;
}
const exampleNames = [
  "Монитор пациента", "Электрокардиограф", "Кровать функциональная", "Инфузионный насос",
  "Стол операционный", "Светильник медицинский", "Кресло для взятия крови", "Дефибриллятор",
  "Каталка для перевозки пациентов", "Аппарат искусственной вентиляции лёгких", "Шкаф медицинский",
  "Холодильник для хранения лекарств", "Ростомер", "Весы медицинские", "Стетоскоп",
  "Пульсоксиметр", "Термометр электронный", "Ингалятор компрессорный", "Отоскоп",
  "Облучатель-рециркулятор", "Микроскоп лабораторный", "Центрифуга лабораторная",
  "Стерилизатор паровой", "Обогреватель для новорождённых"
];
const departments = ["", "терапевтическое отделение", "приёмное отделение", "дневной стационар", "консультативное отделение", "диагностический корпус"];
const examplePurchases = Array.from({length:123}, (_, index) => {
  const subject = exampleNames[index % exampleNames.length];
  const department = departments[Math.floor(index / exampleNames.length)];
  const name = department ? subject + " · " + department : subject;
  const stage = ["active", "complete", "draft"][index % 3];
  const total = 4 + index % 8;
  const filled = stage === "complete" ? total : stage === "active" ? total - 2 : 0;
  return {name, code:"—", quantity:1 + index % 7, filled, total, stage, status:purchaseStatuses[stage]};
});
let purchasePage = 1;
let purchasePageSize = 10;
function pagination(count, pages, start) {
  function pageButton(page, label, content, attributes = "") {
    return `<button type="button" data-action="purchase-page" data-page="${page}" aria-label="${label}" ${attributes}>${content}</button>`;
  }
  const numbers = [];
  for (let page = 1; page <= pages; page++) {
    if (page <= 2 || page === pages || Math.abs(page - purchasePage) <= 1) {
      numbers.push(pageButton(page, "Страница " + page, page, page === purchasePage ? 'aria-current="page"' : ""));
    } else if (numbers.at(-1) !== "…") numbers.push("…");
  }
  return `<footer class="purchase-pagination"><div class="pager-left"><span>Показывать по</span>
      <button type="button" class="size-trigger" popovertarget="page-sizes" data-action="show-sizes" aria-label="Сколько строк показывать" aria-haspopup="listbox" aria-expanded="false" aria-controls="page-sizes">${purchasePageSize}<svg aria-hidden="true" viewBox="0 0 16 16"><path d="m4 6 4 4 4-4"/></svg></button>
      <div id="page-sizes" popover role="listbox" aria-label="Строк на странице">${[10,20,50].map(n => `<button type="button" role="option" aria-selected="${n === purchasePageSize}" data-action="set-size" data-size="${n}">${n}${n === purchasePageSize ? '<span aria-hidden="true">✓</span>' : ''}</button>`).join("")}</div>
    <span role="status">${start + 1}–${Math.min(start + purchasePageSize, count)} из ${count}</span></div>
    <nav aria-label="Страницы закупок">${pageButton(purchasePage-1,"Предыдущая страница","‹",purchasePage===1?"disabled":"")}
    ${numbers.join("")}${pageButton(purchasePage+1,"Следующая страница","›",purchasePage===pages?"disabled":"")}</nav></footer>`;
}
function list() {
  const records = ["", ...draftIds()].map(id => purchaseRecord(readDraft(id)));
  if (state.status === "draft") records.unshift(purchaseRecord(state));
  records.push(...examplePurchases.slice(0, Math.max(0, 123 - records.length)));
  const pages = Math.ceil(records.length / purchasePageSize);
  purchasePage = Math.min(purchasePage, pages);
  const start = (purchasePage - 1) * purchasePageSize;
  const {key,descending} = purchaseSort;
  if (key) records.sort((a,b) => {
    const diff = typeof a[key] === "number" ? a[key] - b[key] : a[key].localeCompare(b[key], "ru", {numeric:true});
    return descending ? -diff : diff;
  });
  const headers = Object.entries(purchaseColumns).map(([field,label]) => {
    const active = field === key;
    const direction = descending ? "descending" : "ascending";
    return `<div role="columnheader" ${active ? 'aria-sort="'+direction+'"' : ''}>
      <button type="button" data-action="sort-purchases" data-sort="${field}" aria-label="Сортировать по столбцу «${label}»">${label}<span aria-hidden="true">${active ? (descending ? "↓" : "↑") : "↕"}</span></button></div>`;
  }).join("");
  return `<section class="purchase-list"><header class="purchase-heading">
    <h1 id="view-heading" tabindex="-1">Закупки</h1>
    ${button("create-draft",icon("plus")+" Создать закупку","primary")}</header>
    <div class="purchase-table"><div role="table" aria-label="Список закупок">
      <div role="row" class="purchase-columns">${headers}</div>
      ${records.slice(start,start+purchasePageSize).map(purchaseRow).join("")}</div>
      ${pagination(records.length, pages, start)}
    </div></section>`;
}
function openPositionPicker() {
  app.innerHTML = `<div class="inline-screen"><div class="inline-toolbar">${button("list",icon("back")+" К списку закупок","backlink")}</div>
    <section class="panel content position-picker"><h2 id="view-heading" tabindex="-1">Выберите позицию КТРУ</h2>
      <input type="search" aria-label="Поиск по названию или коду КТРУ" placeholder="Поиск по названию или коду КТРУ">
      <div class="position-results" hidden><button type="button" class="position-option"><strong>КТРУ ${code}</strong><span title="${title}">${title}</span></button>
      <p class="sub" role="status" hidden>По вашему запросу ничего не найдено</p></div>
      <button type="button" class="primary position-confirm" data-action="confirm-position" hidden>Подтвердить выбор</button>
    </section></div>`;
  const input = app.querySelector('input[type="search"]');
  const results = app.querySelector(".position-results");
  const option = results.querySelector("button");
  const empty = results.querySelector("p");
  const confirm = app.querySelector(".position-confirm");
  const searchable = ("КТРУ " + code + " " + title + " УЗИ").toLowerCase().replaceAll(" "," ");
  function search() {
    results.hidden = false;
    confirm.hidden = true;
    const words = input.value.toLowerCase().trim().split(/\s+/);
    option.hidden = !words.every(word => searchable.includes(word));
    empty.hidden = !option.hidden;
  }
  input.oninput = search;
  input.onfocus = () => {
    if (!confirm.hidden) {
      input.select();
      return;
    }
    search();
  };
  input.onkeydown = event => {
    if (["ArrowDown","Enter"].includes(event.key) && !results.hidden && !option.hidden) {
      event.preventDefault();
      option.focus();
    }
  };
  option.onclick = () => {
    input.value = "КТРУ " + code + " · " + title;
    input.title = input.value;
    results.hidden = true;
    confirm.hidden = false;
    confirm.focus();
  };
  input.addEventListener("input", () => input.removeAttribute("title"));
  app.querySelector("#view-heading").focus({preventScroll:true});
}
function render() {
  app.innerHTML = showTest ? inlineScreen() : state.page === "list" ? list() : header() + '<div class="grid '+(state.page === "review" ? "review" : "")+'">'+(state.page === "review" ? review() : question())+'</div>';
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
  if (showTest) {
    if (e.target.matches('.inline-field input[type="checkbox"]')) {
      const field = e.target.closest("details");
      const pending = inlinePending.get(field);
      if (pending) {
        clearTimeout(pending.timer);

        inlinePending.delete(field);
      }
      if (e.target.checked) {
        const exclusive = e.target.value === "omit" ? 'input:not([value="omit"])' : 'input[value="omit"]';
        for (const input of field.querySelectorAll(exclusive)) input.checked = false;
      }
      saveInlineAnswer(field);
      field.querySelector('[data-action="inline-done"]').disabled = !field.querySelector("input:checked");
    }
    return;
  }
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
  const summary = e.target.closest("details > summary");
  if (summary?.matches('[aria-disabled="true"]')) { e.preventDefault(); return; }
  if (summary && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    e.preventDefault();
    const field = summary.parentElement;
    const start = field.getBoundingClientRect().height;
    const opening = field.dataset.toggling ? field.dataset.toggling === "closed" : !field.open;
    for (const animation of field.getAnimations()) animation.cancel();
    field.open = opening;
    const end = field.getBoundingClientRect().height;
    field.open = true;
    field.dataset.toggling = opening ? "open" : "closed";
    const timing = {duration:280,easing:"cubic-bezier(.4,0,.2,1)"};
    const content = summary.nextElementSibling;
    if (content) {
      content.getAnimations().forEach(animation => animation.cancel());
      content.animate(opening ? [{opacity:0},{opacity:1}] : [{opacity:1},{opacity:0}], timing);
    }
    const value = summary.querySelector(".value");
    const motion = field.animate([{height:start+"px"},{height:end+"px"}], timing);
    motion.onfinish = () => {
      field.open = opening;
      delete field.dataset.toggling;
      if (!opening && value?.textContent) value.animate([{opacity:0},{opacity:1}], {duration:140,easing:"ease-out"});
    };
    return;
  }

  if (showTest && e.target.matches('.inline-field input[type="radio"]')) {
    scheduleInline(e.target.closest("details"));
    return;
  }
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
    case "all-characteristics":
      testReview = false;
      showAllCharacteristics = true;
      compactTestHeader = false;
      render();
      app.querySelector("#view-heading").focus({preventScroll:true});
      break;
    case "inline-fill": fillTestToNinety(); break;
    case "inline-review": validateDescription(); break;
    case "show-sizes": {
      const trigger = e.target.closest("button");
      const menu = document.getElementById("page-sizes");
      e.preventDefault();
      if (menu.matches(":popover-open")) { menu.hidePopover(); break; }
      const positionMenu = () => {
        const rect = trigger.getBoundingClientRect();
        menu.style.left = rect.left + "px";
        menu.style.bottom = (innerHeight - rect.top + 8) + "px";
      };
      positionMenu();
      const listeners = new AbortController();
      menu.showPopover({source:trigger});
      trigger.setAttribute("aria-expanded", true);
      menu.querySelector('[aria-selected=true]').focus({preventScroll:true});
      window.addEventListener("resize", positionMenu, {signal:listeners.signal});
      window.addEventListener("scroll", positionMenu, {signal:listeners.signal,capture:true});
      menu.addEventListener("beforetoggle", () => {
        listeners.abort();
        trigger.setAttribute("aria-expanded", false);
      }, {once:true});
      menu.onkeydown = event => {
        if (!["ArrowDown","ArrowUp"].includes(event.key)) return;
        event.preventDefault();
        const options = [...menu.children];
        options[Math.max(0,Math.min(options.length-1,options.indexOf(document.activeElement)+(event.key === "ArrowDown" ? 1 : -1)))].focus();
      };
      break;
    }
    case "set-size":
      document.getElementById("page-sizes").hidePopover();
      purchasePageSize = Number(e.target.closest("[data-size]").dataset.size);
      purchasePage = 1;
      render();
      app.querySelector(".size-trigger").focus({preventScroll:true});
      break;
    case "purchase-page":
      purchasePage = Number(e.target.closest("[data-page]").dataset.page);
      render();
      app.querySelector('.purchase-pagination [aria-current="page"]').focus({preventScroll:true});
      break;
    case "sort-purchases": {
      purchasePage = 1;
      const key = e.target.closest("[data-sort]").dataset.sort;
      purchaseSort = {key, descending:purchaseSort.key === key && !purchaseSort.descending};
      render();
      app.querySelector('[data-sort="'+key+'"]').focus({preventScroll:true});
      break;
    }
    case "create-draft": openPositionPicker(); break;
    case "confirm-position":
    case "inline-open": {
      const picker = app.querySelector(".position-picker");
      const previousHeight = picker?.offsetHeight;
      draftId = action === "confirm-position" ? crypto.randomUUID() : e.target.closest("[data-draft]").dataset.draft;
      testDraft = readDraft(draftId);
      if (action === "confirm-position") storeTest();
      setTestOpen(true); render(); app.querySelector("#view-heading").focus({preventScroll:true}); revealInline(app.querySelector(".inline-field[open]"), false);
      if (previousHeight && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const card = app.querySelector(".inline-screen > section");
        card.animate([{height:previousHeight+"px"},{height:card.offsetHeight+"px"}], {duration:280,easing:"ease-in-out"});
      }
      break;
    }
    case "inline-skip": scheduleInline(e.target.closest("details"), true);break;
    case "inline-done": e.target.closest("button").disabled = true; scheduleInline(e.target.closest("details"));break;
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
    case "list": if(showTest){
      leaveTest();
      break;
    } state.inReview=state.page==="review";navigate("list");break;
    case "archive": state.status="archived";navigate("list");break;
    case "delete": document.querySelector("#dialog").showModal();break;
    case "reset": state=fresh();navigate("question",1);break;
  }
};
document.querySelector("#dialog").onclose=e=>{if(e.target.returnValue==="delete"){state=fresh();state.status="deleted";navigate("list");}e.target.returnValue="";};
document.addEventListener("keydown",e=>{if(e.key==="Escape"){const menu=app.querySelector("#record-menu");if(menu&&!menu.hidden){menu.hidden=true;const trigger=app.querySelector('[data-action=menu]');trigger.setAttribute("aria-expanded","false");trigger.focus();}}});
render();

"use strict";

const title =
  "Система ультразвуковой визуализации универсальная, с питанием от сети";
const code = "26.60.12.132-00000036";
const designs = [
  "Стационарный, без отделения колесной базы",
  "Лаптоп, с отделением колесной базы",
  "Планшет, с отделением колесной базы",
];
const calculations = [
  "Во время исследований",
  "Из памяти кинопетли",
  "Из сохраненных файлов",
];
const frequencies = [2, 4, 6, 8, 10, 12];
const screens = [
  "design",
  "sensor",
  "frequency",
  "calculations",
  "review",
  "parameters",
  "list",
];
const key = "ultrasound-procurement-v1";
const initial = () => ({
  design: designs[1],
  sensor: "Да",
  frequency: 4,
  calculations: [0, 1],
  diagonal: null,
  ports: null,
  screen: "frequency",
  resume: "frequency",
  editing: false,
  saved: false,
  status: "draft",
});
const app = document.querySelector("#app");
let state = initial(),
  storageOK = true;
try {
  const local = JSON.parse(localStorage.getItem(key));
  // Older drafts store the same catalog label with ordinary spaces.
  const savedDesign = String(local?.design ?? "").replaceAll("\u00a0", " ");
  const design = designs.find(
    (value) => value.replaceAll("\u00a0", " ") === savedDesign,
  );
  if (
    local &&
    screens.includes(local.screen) &&
    ["draft", "archived", "deleted"].includes(local.status) &&
    (design || local.design == null || local.design === "") &&
    (["Да", "Нет", ""].includes(local.sensor) || local.sensor == null) &&
    Array.isArray(local.calculations)
  ) {
    state = { ...state, ...local, design: design || null, sensor: local.sensor || null };
    state.frequency =
      frequencies.includes(state.frequency) && state.sensor === "Да"
        ? state.frequency
        : null;
    state.calculations = calculations
      .map((_, i) => i)
      .filter((i) => state.calculations.includes(i));
    if (state.status !== "draft") state.screen = "list";
  }
} catch {
  storageOK = false;
}

const paths = {
  back: "M19 12H5m7-7-7 7 7 7",
  next: "M5 12h14m-7-7 7 7-7 7",
  chevron: "m9 5 7 7-7 7",
  left: "m15 5-7 7 7 7",
  check: "m4 12 5 5L20 6",
  minus: "M6 12h12",
  plus: "M12 4v16M4 12h16",
  more: "M5 12h.1m6.9 0h.1m6.9 0h.1",
  help: "M15 9a3 3 0 0 0-5.8-1c-.2.5-.2 1-.2 1m6 0c0 2-3 2-3 4m0 3h.01",
  sidebar: "M3 4h18v16H3zM9 4v16",
  share: "M8 9H5v12h14V9h-3M12 15V2m-4 4 4-4 4 4",
  tabs: "M8 8h13v13H8zM4 16H2V2h14v2",
};
function icon(name) {
  const circle = name === "help" ? '<circle cx="12" cy="12" r="10"/>' : "";
  return (
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' +
    (name === "more" ? 4 : 1.8) +
    '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    circle +
    '<path d="' +
    paths[name] +
    '"/></svg>'
  );
}
document.querySelector("#browser-left").innerHTML =
  icon("sidebar") + icon("left") + icon("chevron");
document.querySelector("#browser-right").innerHTML =
  icon("share") + icon("plus") + icon("tabs");

function persist() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    storageOK = true;
  } catch {
    storageOK = false;
  }
}
function go(screen, editing = false) {
  if (screen === "frequency" && state.sensor === "Нет") screen = "calculations";
  if (screen !== "list") state.resume = screen;
  state.screen = screen;
  state.editing = editing;
  persist();
  render();
  document.querySelector("#view-heading")?.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
function button(action, label, cls = "", aria = "") {
  return (
    '<button type="button" class="' +
    cls +
    '" data-action="' +
    action +
    '" ' +
    aria +
    ">" +
    label +
    "</button>"
  );
}
const back = () =>
  button("back", icon("back"), "iconbtn", 'aria-label="Назад"');
const next = (label) =>
  button("continue", label + " " + icon("next"), "primary");
const footer = (controls) => '<div class="actions">' + controls + "</div>";
function header() {
  return (
    button("list", icon("back") + " К списку закупок", "backlink") +
    '<header class="header"><div><h1>' +
    title +
    '</h1><div class="tags"><span class="tag saved"><span class="dot"></span>' +
    (storageOK ? "Черновик сохранён" : "Черновик в этой вкладке") +
    '</span><span class="tag">КТРУ: ' +
    code +
    "</span></div></div>" +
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
    '" ' +
    (editable ? 'type="button" data-edit="' + target + '"' : "") +
    '><span class="status ' +
    (filled ? "" : "empty") +
    '">' +
    icon(filled ? "check" : "minus") +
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
function summary(editable = false) {
  const row = (label, value, target, required = false) =>
    summaryRow(label, value, target, required, editable);
  const items = [
    row("Конструктивное исполнение", state.design, "design", true),
    row("Линейный датчик №1", state.sensor, "sensor", true),
  ];
  if (state.sensor === "Да")
    items.push(
      row(
        "Минимальная частота сканирования",
        state.frequency ? "Не более " + state.frequency + " МГц" : null,
        "frequency",
      ),
    );
  if (!["design", "sensor", "frequency"].includes(state.screen))
    items.push(
      row(
        "Варианты проведения расчётов",
        state.calculations
          .map((i, k) => (k ? calculations[i].toLowerCase() : calculations[i]))
          .join(", "),
        "calculations",
      ),
    );
  items.push(
    row(
      "Диагональ экрана",
      state.diagonal ? "Не менее " + Number(state.diagonal) + " дюймов" : null,
      "parameters",
    ),
  );
  if (state.ports)
    items.push(
      row(
        "Количество портов для датчиков",
        "Не менее " + Number(state.ports) + " шт",
        "parameters",
      ),
    );
  return (
    '<div class="summary">' +
    items.join("") +
    '</div>'
  );
}
function sidebar() {
  return (
    '<aside class="panel sidebar"><div class="help"><h2>Описание позиции</h2>' +
    button(
      "help",
      icon("help"),
      "helpbtn",
      'aria-label="Как формируется описание" aria-expanded="false" aria-controls="help-text"',
    ) +
    '<span class="tooltip" id="help-text" hidden>Описание заполняется по мере ответов</span></div><div id="summary">' +
    summary() +
    "</div></aside>"
  );
}
const questions = {
  design: [
    "Какое конструктивное исполнение указать?",
    "Обязательная характеристика",
    designs,
  ],
  sensor: [
    "Нужен ли линейный датчик №1?",
    "Обязательная характеристика",
    ["Да", "Нет"],
  ],
  frequency: [
    "Какую минимальную частоту сканирования указать?",
    "Для линейного датчика №1",
    frequencies.map((x) => "Не более " + x + " МГц"),
  ],
  calculations: [
    "Когда нужно выполнять расчёты?",
    "Можно выбрать несколько вариантов",
    calculations,
  ],
};
function heading(text, sub = "") {
  return (
    '<h2 id="view-heading" tabindex="-1">' +
    text +
    "</h2>" +
    (sub ? '<p class="sub">' + sub + "</p>" : "")
  );
}
function questionRoute() {
  return ["design", "sensor", ...(state.sensor === "Да" ? ["frequency"] : []), "calculations"];
}
function question() {
  const step = state.screen,
    [name, hint, options] = questions[step],
    multi = step === "calculations";
  const route = questionRoute();
  const progress = `Вопрос ${route.indexOf(step) + 1} из ${route.length}`;
  const opts = options.map((v, i) => {
    const checked = multi
      ? state.calculations.includes(i)
      : step === "frequency"
        ? frequencies[i] === state.frequency
        : state[step] === v;
    return (
      '<label class="option"><input name="answer" type="' +
      (multi ? "checkbox" : "radio") +
      '" value="' +
      i +
      '" ' +
      (checked ? "checked" : "") +
      "><span>" +
      v +
      "</span></label>"
    );
  });
  const skip =
    multi || step === "frequency"
      ? button("skip", "Пропустить", "textbtn")
      : "";
  return (
    '<section class="panel question"><div class="content">' +
    heading(name, progress + " · " + hint) +
    '<div class="options" role="' +
    (multi ? "group" : "radiogroup") +
    '" aria-labelledby="view-heading">' +
    opts.join("") +
    "</div></div>" +
    footer(back() + next(multi ? "Проверить описание" : "Продолжить") + skip) +
    "</section>"
  );
}
function allowed() {
  return state.design === designs[0]
    ? [
        [15, 17, 19, 21],
        [1, 2, 3, 4],
      ]
    : [
        [10, 12, 15],
        [1, 2, 3],
      ];
}
function field(name, label, values, example) {
  const tipId = name + "-hint";
  return `<div class="field">
    <div class="field-label"><label for="${name}">${label}</label>
      <button type="button" class="helpbtn field-help" aria-label="Подсказка: ${label}" aria-controls="${tipId}" aria-expanded="false">${icon("help")}</button>
      <span class="tooltip" role="tooltip" id="${tipId}" hidden>Допустимые значения: ${values.join(", ")}</span>
    </div>
    <input id="${name}" name="${name}" type="text" inputmode="numeric" autocomplete="off" placeholder="Например, ${example}" value="${state[name] ? Number(state[name]) : ""}" aria-describedby="${tipId} ${name}-error">
    <span class="error" id="${name}-error"></span>
  </div>`;
}
function fieldHelp(trigger, open) {
  document.getElementById(trigger.getAttribute("aria-controls")).hidden = !open;
  trigger.setAttribute("aria-expanded", String(open));
}
for (const event of ["pointerover", "focusin", "click"]) {
  app.addEventListener(event, (e) => {
    const trigger = e.target.closest(".field-help");
    if (trigger) fieldHelp(trigger, true);
  });
}
for (const event of ["pointerout", "focusout"]) {
  app.addEventListener(event, (e) => {
    const label = e.target.closest(".field-label");
    if (label && !label.contains(e.relatedTarget) &&
        !(event === "pointerout" && label.contains(document.activeElement))) {
      fieldHelp(label.querySelector(".field-help"), false);
    }
  });
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    app.querySelectorAll(".field-help").forEach((trigger) => fieldHelp(trigger, false));
  }
});
document.addEventListener("pointerdown", (e) => {
  for (const trigger of app.querySelectorAll(".field-help")) {
    if (!trigger.parentElement.contains(e.target)) fieldHelp(trigger, false);
  }
});
function form() {
  const [diags, ports] = allowed();
  return (
    '<form class="panel question" id="parameters" novalidate><div class="content">' +
    heading("Какие параметры добавить?", "Заполните одно или оба поля") +
    '<div class="fields">' +
    field("diagonal", "Минимальная диагональ экрана, дюймы", diags, 15) +
    field(
      "ports",
      "Минимальное количество портов для датчиков, шт",
      ports,
      2,
    ) +
    '</div><p id="form-error" class="error" aria-live="polite"></p></div>' +
    footer(
      back() +
        '<button type="submit" class="primary">Добавить в описание ' +
        icon("next") +
        "</button>",
    ) +
    "</form>"
  );
}
function missingRequired() {
  return [
    ["design", "Конструктивное исполнение"],
    ["sensor", "Линейный датчик №1"],
  ].filter(([key]) => !state[key]);
}
function review() {
  const missing = missingRequired();
  const optionalCount = Number(state.sensor === "Да" && !state.frequency) +
    Number(!state.calculations.length) + Number(!state.diagonal);
  const links = missing.map(([key, label]) =>
    `<button class="missing-link" type="button" data-edit="${key}">Не заполнено: ${label}</button>`
  ).join("");
  return (
    '<section class="panel question"><div class="content">' +
    heading("Проверьте описание позиции", "Выберите характеристику, чтобы изменить ответ") +
    summary(true) + button("parameters", "Добавить параметры", "add") +
    "</div>" + footer(back()) + "</section>" +
    '<aside class="panel sidebar result"><h2>Итог проверки</h2>' +
    `<p>Обязательные: ${2 - missing.length} из 2</p>` +
    `<p>Необязательные: ${optionalCount ? optionalCount + " не указано" : "все указаны"}</p>` +
    links + '<p class="sub">Значения из карточки КТРУ</p>' +
    button("save", state.saved && !missing.length ? "К списку закупок" : "Сохранить описание",
      "primary", missing.length ? "disabled" : "") +
    (state.saved && !missing.length ? '<p class="success" role="status">Описание сохранено в черновике закупки</p>' : "") +
    "</aside>"
  );
}
function list() {
  const content =
    state.status === "draft"
      ? '<article class="record"><div><h2>Аппарат УЗИ</h2><p class="sub">КТРУ ' +
        code +
        '</p></div><span class="tag">Черновик</span>' +
        button("resume", "Продолжить заполнение " + icon("next")) +
        "</article>"
      : '<div class="record"><div><p>Закупка «Аппарат УЗИ» ' +
        (state.status === "archived" ? "в архиве" : "удалена") +
        "</p>" +
        button("reset", "Начать пример заново") +
        "</div></div>";
  return (
    '<section class="list"><h1 id="view-heading" tabindex="-1">Закупки</h1>' +
    content +
    "</section>"
  );
}
function render() {
  const step = state.screen;
  app.innerHTML =
    step === "list"
      ? list()
      : header() +
        '<div class="grid ' +
        (step === "review" ? "review" : "") +
        '">' +
        (step === "review"
          ? review()
          : (step === "parameters" ? form() : question()) + sidebar()) +
        "</div>";
}
function advance() {
  if (state.editing) return go("review");
  const route = [...questionRoute(), "review"];
  go(route[route.indexOf(state.screen) + 1] || "review");
}
function previous() {
  if (state.editing || state.screen === "parameters") return go("review");
  const route = [...questionRoute(), "review"];
  go(route[route.indexOf(state.screen) - 1] || "list");
}
function closePopups(restore = false) {
  for (const [id, action] of [
    ["record-menu", "menu"],
    ["help-text", "help"],
  ]) {
    const pop = document.getElementById(id);
    if (!pop || pop.hidden) continue;
    pop.hidden = true;
    const trigger = app.querySelector('[data-action="' + action + '"]');
    trigger.setAttribute("aria-expanded", "false");
    if (restore) trigger.focus();
  }
}
function togglePopup(id, trigger) {
  const open = document.getElementById(id).hidden;
  closePopups();
  document.getElementById(id).hidden = !open;
  trigger.setAttribute("aria-expanded", String(open));
}
function choose(index) {
  const step = state.screen;
  state.saved = false;
  if (step === "frequency") state.frequency = frequencies[index];
  if (step === "sensor") {
    state.sensor = questions.sensor[2][index];
    if (state.sensor === "Нет") state.frequency = null;
  }
  if (step === "design") {
    state.design = designs[index];
    const [diags, ports] = allowed();
    if (!diags.includes(state.diagonal)) state.diagonal = null;
    if (!ports.includes(state.ports)) state.ports = null;
  }
  advance();
}
app.addEventListener("change", (e) => {
  if (!e.target.matches("input[type=checkbox][name=answer]")) return;
  state.calculations = Array.from(
    app.querySelectorAll("input[name=answer]:checked"),
    (el) => Number(el.value),
  );
  state.saved = false;
  persist();
  document.getElementById("summary").innerHTML = summary();
});
app.addEventListener("click", (e) => {
  const radio = e.target.closest("input[type=radio]");
  if (radio) {
    choose(Number(radio.value));
    return;
  }
  const edit = e.target.closest("[data-edit]");
  if (edit) {
    go(edit.dataset.edit, true);
    return;
  }
  const el = e.target.closest("[data-action]"),
    action = el?.dataset.action;
  if (action === "menu") return togglePopup("record-menu", el);
  if (action === "help") return togglePopup("help-text", el);
  closePopups();
  switch (action) {
    case "continue":
      advance();
      break;
    case "back":
      previous();
      break;
    case "skip":
      if (state.screen === "frequency") state.frequency = null;
      if (state.screen === "calculations") state.calculations = [];
      state.saved = false;
      advance();
      break;
    case "list":
      go("list");
      break;
    case "resume":
      go(state.resume === "list" ? "frequency" : state.resume);
      break;
    case "parameters":
      go("parameters", true);
      break;
    case "save":
      if (missingRequired().length) break;
      if (state.saved) go("list");
      else {
        state.saved = true;
        persist();
        render();
        document.querySelector("[data-action=save]").focus();
      }
      break;
    case "edit":
      go("review");
      break;
    case "archive":
      state.status = "archived";
      go("list");
      break;
    case "delete":
      document.getElementById("dialog").showModal();
      break;
    case "reset":
      state = initial();
      go("frequency");
      break;
  }
});
app.addEventListener("submit", (e) => {
  if (e.target.id !== "parameters") return;
  e.preventDefault();
  const names = ["diagonal", "ports"],
    choices = allowed(),
    result = {};
  let firstInvalid = null;
  names.forEach((name, i) => {
    const el = document.getElementById(name),
      raw = el.value.trim();
    const valid = raw === "" || choices[i].map(String).includes(raw);
    el.setAttribute("aria-invalid", String(!valid));
    document.getElementById(name + "-error").textContent = valid
      ? ""
      : "Введите одно из значений: " + choices[i].join(", ");
    if (!valid && !firstInvalid) firstInvalid = el;
    result[name] = raw === "" ? null : Number(raw);
  });
  const bothEmpty = names.every(
    (n) => document.getElementById(n).value.trim() === "",
  );
  document.getElementById("form-error").textContent = bothEmpty
    ? "Чтобы добавить параметры, заполните хотя бы одно поле"
    : "";
  if (firstInvalid || bothEmpty) {
    (firstInvalid || document.getElementById("diagonal")).focus();
    return;
  }
  Object.assign(state, result, { saved: false });
  go("review");
});
document.getElementById("dialog").addEventListener("close", (e) => {
  if (e.target.returnValue === "delete") {
    state.status = "deleted";
    go("list");
  }
  e.target.returnValue = "";
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closePopups(true);
});
render();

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
  "list",
];
const key = "ultrasound-procurement-v1";
const initial = () => ({
  design: designs[1],
  sensor: "Да",
  sensor2: "Нет",
  sensor3: "Нет",
  enabled: { calculations: true, diagonal: true, ports: false },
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
  if (local?.screen === "parameters") local.screen = "review";
  if (local?.resume === "parameters") local.resume = "review";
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
    for (const key of ["sensor2", "sensor3"]) {
      state[key] = ["Да", "Нет"].includes(local[key]) ? local[key] : null;
    }
    state.enabled = {
      calculations: !!state.calculations.length || !!local.enabled?.calculations,
      diagonal: state.diagonal != null || (local.enabled?.diagonal ?? true),
      ports: state.ports != null || !!local.enabled?.ports,
    };
    if (state.status !== "draft") state.screen = "list";
  }
} catch {
  storageOK = false;
}

const paths = {
  close: "m6 6 12 12M18 6 6 18",
  back: "M19 12H5m7-7-7 7 7 7",
  next: "M5 12h14m-7-7 7 7-7 7",
  chevron: "m9 5 7 7-7 7",
  left: "m15 5-7 7 7 7",
  check: "m4 12 5 5L20 6",
  warning: "M12 5v8m0 5h.01",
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
    "</span>" + (state.screen === "review" ? "" : '<span class="tag">КТРУ: ' + code + "</span>") + "</div></div>" +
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
    icon(filled ? "check" : required ? "warning" : "minus") +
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
const requiredFields = [
  ["design", "Конструктивное исполнение"], ["sensor", "Линейный датчик №1"],
  ["sensor2", "Линейный датчик №2"], ["sensor3", "Линейный датчик №3"],
];
function summary(editable = false) {
  if (editable) return '<div class="summary">' + requiredFields.map(([key, label]) =>
    summaryRow(label, state[key], key, true, true)).join("") + "</div>";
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
  if (!editable && state.diagonal)
    items.push(row("Диагональ экрана", "Не менее " + state.diagonal + " дюйм.", ""));
  if (!editable && state.ports)
    items.push(row("Количество портов для датчиков", "Не менее " + state.ports + " шт", ""));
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
  sensor2: ["Линейный датчик №2", "", ["Да", "Нет"]],
  sensor3: ["Линейный датчик №3", "", ["Да", "Нет"]],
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
    [name, hint] = questions[step],
    multi = step === "calculations";
  const route = questionRoute();
  const progress = `Вопрос ${route.indexOf(step) + 1} из ${route.length}`;
  const opts = answerOptions(step);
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
function answerOptions(step) {
  const options = questions[step][2];
  const multi = step === "calculations";
  return options.map((v, i) => {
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
function optionalCharacteristics() {
  const [diagonals, ports] = allowed();
  const specs = [
    ["calculations", "Варианты проведения расчётов", calculations.map((label, value) => ({label, value}))],
    ["diagonal", "Диагональ экрана", diagonals.map(value => ({value, label: `Не менее ${value} ${value === 21 ? "дюйм" : "дюймов"}`}))],
    ["ports", "Количество портов для датчиков", ports.map(value => ({value, label: `Не менее ${value} шт`}))],
  ];
  const rows = specs.map(([key, label, options]) => {
    const multi = key === "calculations";
    const choices = options.map(({value, label}) => {
      const checked = multi ? state.calculations.includes(value) : state[key] === value;
      return `<label class="option"><input type="${multi ? "checkbox" : "radio"}" name="${key}" value="${value}" ${checked ? "checked" : ""}><span>${label}</span></label>`;
    }).join("");
    return `<div class="optional-item"><label class="optional-switch"><span id="label-${key}">${label}</span>
      <input type="checkbox" role="switch" data-toggle="${key}" aria-controls="choices-${key}" ${state.enabled[key] ? "checked" : ""}></label>
      <div class="optional-choices" id="choices-${key}" role="${multi ? "group" : "radiogroup"}" aria-labelledby="label-${key}" ${state.enabled[key] ? "" : "hidden"}>${choices}</div></div>`;
  }).join("");
  return '<section class="optional panel"><h2>Необязательные характеристики из КТРУ</h2>' + rows + '</section>';
}
function missingRequired() {
  return requiredFields.filter(([key]) => !state[key]);
}
function reviewResult() {
  const missing = missingRequired();
  const total = requiredFields.length, filled = total - missing.length;
  const optionalCount = [state.calculations.length > 0, state.diagonal != null, state.ports != null].filter(Boolean).length;
  const links = missing.map(([key, label]) =>
    `<button class="missing-link" type="button" data-edit="${key}">${label}${icon("chevron")}</button>`
  ).join("");
  return `<aside class="panel sidebar result" aria-label="Итог проверки">
    <div class="check-progress"><p>Обязательные характеристики</p><strong>${filled} из ${total}</strong>
    <progress aria-label="Обязательные характеристики" value="${filled}" max="${total}" class="${missing.length ? "" : "complete"}"></progress></div>
    <div>${links || "Всё обязательное указано"}</div><p class="sub">Необязательные: указано ${optionalCount} из 3</p>
    <div class="save-group">${missing.length ? '<p class="sub" id="save-hint">Заполните обязательные характеристики</p>' : ""}
    ${button("save", state.saved && !missing.length ? "К списку закупок" : "Сохранить описание", "primary", missing.length ? 'disabled aria-describedby="save-hint"' : "")}</div>
    ${state.saved && !missing.length ? '<p class="success" role="status">Описание сохранено в черновике закупки</p>' : ""}
    <div class="catalog-meta">КТРУ ${code}<br>Значения из справочника</div></aside>`;
}
function review() {
  return '<div class="review-heading">' + heading("Проверьте описание позиции") + '</div>' +
    '<div class="review-column"><section class="panel content"><h2>Обязательные характеристики</h2>' +
    summary(true) + "</section>" + optionalCharacteristics() + back() + "</div>" + reviewResult();
}
const editDialog = document.querySelector("#edit-dialog");
const editForm = document.querySelector("#edit-form");
const editOptions = document.querySelector("#edit-options");
const closeEditor = editForm.querySelector(".edit-close");
closeEditor.innerHTML = icon("close");
closeEditor.addEventListener("click", () => editDialog.close());
let editTrigger;

function openEditor(trigger) {
  editTrigger = trigger;
  const step = trigger.dataset.edit;
  editForm.dataset.step = step;
  document.querySelector("#edit-title").textContent =
    app.querySelector('.row[data-edit="' + step + '"] .label').textContent.replace(/\s*\*$/, "");
  editOptions.setAttribute("role", step === "calculations" ? "group" : "radiogroup");
  editOptions.innerHTML = answerOptions(step).join("");
  if (step === "frequency") {
    editOptions.insertAdjacentHTML("beforeend", '<label class="option"><input type="radio" name="answer" value="-1" ' +
      (state.frequency == null ? "checked" : "") + '><span>Не указывать</span></label>');
  }
  if (step === "sensor") {
    const choices = frequencies.map(value => `<label class="option"><input type="radio" name="sensor-frequency" value="${value}" ${state.frequency === value ? "checked" : ""}><span>Не более ${value} МГц</span></label>`).join("");
    editOptions.insertAdjacentHTML("afterend", `<fieldset class="sensor-frequency" ${state.sensor === "Да" ? "" : "hidden"}><legend>Минимальная частота сканирования</legend>${choices}<label class="option"><input type="radio" name="sensor-frequency" value="" ${state.frequency == null ? "checked" : ""}><span>Не указывать</span></label></fieldset>`);
  }
  updateEditButton();
  editDialog.showModal();
  (editOptions.querySelector(":checked") || editOptions.querySelector("input")).focus();
}
function updateEditButton() {
  editForm.querySelector('[type="submit"]').disabled =
    requiredFields.some(([key]) => key === editForm.dataset.step) && !editOptions.querySelector(":checked");
}
editOptions.addEventListener("change", () => {
  updateEditButton();
  const frequency = editForm.querySelector(".sensor-frequency");
  if (frequency) frequency.hidden = editOptions.querySelector(":checked")?.value !== "0";
});
editForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const step = editForm.dataset.step;
  const picks = Array.from(editOptions.querySelectorAll("input:checked"), input => Number(input.value));
  if (step === "calculations") {
    state.calculations = picks;
    state.saved = false;
  } else if (picks.length) {
    applyChoice(step, picks[0]);
  } else return;
  if (step === "sensor" && state.sensor === "Да") {
    state.frequency = Number(editForm.querySelector('[name="sensor-frequency"]:checked')?.value) || null;
  }
  persist();
  const summaryElement = app.querySelector(".summary");
  summaryElement.outerHTML = summary(true);
  app.querySelector(".result").outerHTML = reviewResult();
  if (step === "design") {
    app.querySelector(".optional").outerHTML = optionalCharacteristics();
  }
  editDialog.close();
  restoreEditFocus();
  document.querySelector("#announce").textContent = "Ответ сохранён";
});
function restoreEditFocus() {
  if (editDialog.open) return;
  const target = editTrigger?.isConnected ? editTrigger :
    app.querySelector('.row[data-edit="' + editForm.dataset.step + '"]');
  target?.focus({ preventScroll: true });
}
editDialog.addEventListener("close", () => {
  editForm.querySelector(".sensor-frequency")?.remove();
  restoreEditFocus();
});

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
          : question() + sidebar()) +
        "</div>";
}
function advance() {
  if (state.editing) return go("review");
  const route = [...questionRoute(), "review"];
  go(route[route.indexOf(state.screen) + 1] || "review");
}
function previous() {
  if (state.editing) return go("review");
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
function applyChoice(step, index) {
  state.saved = false;
  if (step === "frequency") state.frequency = frequencies[index] ?? null;
  if (step === "sensor2" || step === "sensor3") state[step] = questions[step][2][index];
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
}
app.addEventListener("change", (e) => {
  const input = e.target;
  if (input.closest(".optional")) {
    const key = input.dataset.toggle || input.name;
    if (!["diagonal", "ports", "calculations"].includes(key)) return;
    if (input.dataset.toggle) {
      state.enabled[key] = input.checked;
      const choices = document.getElementById("choices-" + key);
      choices.hidden = !input.checked;
      if (!input.checked) {
        for (const option of choices.querySelectorAll("input")) option.checked = false;
        state[key] = key === "calculations" ? [] : null;
      }
    } else if (key === "calculations") {
      state.calculations = Array.from(app.querySelectorAll('[name="calculations"]:checked'), el => Number(el.value));
    } else {
      state[key] = Number(input.value);
    }
    state.saved = false;
    persist();
    app.querySelector(".result").outerHTML = reviewResult();
    return;
  }
  if (!input.matches("input[type=checkbox][name=answer]")) return;
  state.calculations = Array.from(
    app.querySelectorAll("input[name=answer]:checked"),
    (el) => Number(el.value),
  );
  state.saved = false;
  state.enabled.calculations = true;
  persist();
  document.getElementById("summary").innerHTML = summary();
});
app.addEventListener("click", (e) => {
  const radio = e.target.closest('input[type=radio][name="answer"]');
  if (radio) {
    applyChoice(state.screen, Number(radio.value));
    advance();
    return;
  }
  const edit = e.target.closest("[data-edit]");
  if (edit) {
    openEditor(edit);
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
      if (state.screen === "calculations") { state.calculations = []; state.enabled.calculations = false; }
      state.saved = false;
      advance();
      break;
    case "list":
      go("list");
      break;
    case "resume":
      go(state.resume === "list" ? "frequency" : state.resume);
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

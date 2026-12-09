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
const assetsByName = {
  warning: new URL("./icons/warning.svg", import.meta.url).href,
  warning24: new URL("./icons/warning-24.svg", import.meta.url).href,
  filled: new URL("./icons/answer-confirmed.svg", import.meta.url).href,
  filled24: new URL("./icons/answer-confirmed-24.svg", import.meta.url).href,
  empty: new URL("./icons/empty.svg", import.meta.url).href,
  empty24: new URL("./icons/empty-24.svg", import.meta.url).href,
  chevron: new URL("./icons/chevron.svg", import.meta.url).href,
  help: new URL("./icons/help.svg", import.meta.url).href,
  more: new URL("./icons/more.svg", import.meta.url).href,
  back: new URL("./icons/back.svg", import.meta.url).href,
  next: new URL("./icons/next.svg", import.meta.url).href,
};
export function icon(name) {
  if (Object.hasOwn(assetsByName, name)) {
    return '<img class="icon" alt="" src="' + assetsByName[name] + '">';
  }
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
const fieldStatuses = {
  pending: { label: "Ожидает ответа", symbol: icon("empty24") },
  filled: { label: "Ответ сохранён", symbol: icon("filled24") },
  skipped: { label: "Вопрос пропущен", symbol: icon("warning24") },
};

export function fieldStatus(state) {
  const { label, symbol } = fieldStatuses[state];
  return `<span class="completion-mark mark-${state}" role="img" aria-label="${label}">${symbol}</span>`;
}

export function button(action, label, cls = "", aria = "") {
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

export function positionTags(status, catalogCode) {
  const catalogTag = catalogCode ? `<span class="tag ktru">КТРУ: ${catalogCode}</span>` : "";
  return `<div class="tags"><span class="tag saved">${status}</span>${catalogTag}</div>`;
}

export function stepTag(current, total) {
  return `<span class="tag step-tag" aria-label="Вопрос ${current} из ${total}">${current}/${total}</span>`;
}

export function progress(label, count, total, complete = false) {
  return `<div class="check-progress"><p>${label}</p><strong>${count} из ${total}</strong>
    <progress aria-label="${label}" value="${count}" max="${total}" class="${complete ? "complete" : ""}"></progress></div>`;
}

export function resultPanel(missing, total, optionalCount, saved = false, optionalTotal = 3) {
  const links = missing.map(([key, label]) =>
    `<button class="missing-link" type="button" data-edit="${key}">${icon("warning")}<span>${label}</span>${icon("chevron")}</button>`
  ).join("");
  return `<aside class="panel sidebar result" aria-label="Итог по позиции"><h2>Итог по позиции</h2>
    ${progress("Обязательные характеристики", total - missing.length, total, !missing.length)}
    <div>${links || "Всё обязательное указано"}</div>
    ${progress("Необязательные характеристики", optionalCount, optionalTotal)}
    <div class="save-group">${missing.length ? '<p id="save-hint">Для итогового сохранения необходимо заполнить все обязательные характеристики</p>' : ""}
    ${button("save", saved && !missing.length ? "К списку закупок" : "Сохранить описание", "primary", missing.length ? 'disabled aria-describedby="save-hint"' : "")}</div>
    ${saved && !missing.length ? '<p class="success" role="status">Описание сохранено в черновике закупки</p>' : ""}</aside>`;
}

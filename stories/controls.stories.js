import { button, fieldStatus, icon, positionTags, stepTag } from "../ui.js";

export default { title: "UI/Элементы управления" };
export const Buttons = { name: "Кнопки", render: () => `<div class="actions">
  ${button("back", icon("back"), "iconbtn", 'aria-label="Назад"')}
  ${button("skip", "Пропустить", "secondary")}
  ${button("continue", "Продолжить " + icon("next"), "primary")}
  ${button("continue", "Продолжить", "primary", "disabled")}
  ${button("save", "Сохранить описание", "secondary", "disabled")}</div>` };
export const LargePrimary = {
  name: "Основная кнопка · 56 px",
  render: () => button("inline-review", "Проверить внесённые данные", "primary button-large"),
};
export const Tags = { name: "Теги", render: () => `<div class="tags">
  ${positionTags("Черновик сохранён", "26.60.12.132-00000036")}${stepTag(3,4)}</div>` };
export const Options = { name: "Выбор ответа", render: () => `<div class="options">
  <label class="option"><input type="radio" name="answer" checked><span>Да</span></label>
  <label class="option"><input type="radio" name="answer"><span>Нет</span></label>
  <label class="option"><input type="checkbox"><span>Во время исследований</span></label>
  <label class="optional-switch">Диагональ экрана<input type="checkbox" role="switch"></label></div>` };
export const Icons = { name: "Иконки", render: () => `<div class="actions">${["back","next","help","more","chevron","filled","empty","warning"].map(icon).join("")}</div>` };

export const StatusIcons16 = {
  name: "Статусы характеристик · 16 × 16",
  render: () => `<div class="actions">${["empty", "filled", "warning"].map(name => `<span class="status">${icon(name)}</span>`).join("")}</div>`,
};

export const StatusIcons24 = {
  name: "Статусы характеристик · 24 × 24",
  render: () => `<div class="actions">${["pending", "filled", "skipped"].map(fieldStatus).join("")}</div>`,
};

export const DividerLight = {
  name: "Разделитель характеристик",
  render: () => '<hr style="border:0;border-top:1px solid var(--divider-light)">',
};

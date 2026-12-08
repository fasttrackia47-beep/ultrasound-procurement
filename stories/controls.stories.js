import { button, icon, stepTag } from "../ui.js";

export default { title: "UI/Элементы управления" };
export const Buttons = { name: "Кнопки", render: () => `<div class="actions">
  ${button("back", icon("back"), "iconbtn", 'aria-label="Назад"')}
  ${button("continue", "Продолжить " + icon("next"), "primary")}
  ${button("skip", "Пропустить", "textbtn")}</div>` };
export const Tags = { name: "Теги", render: () => `<div class="tags">
  <span class="tag saved">Черновик сохранён</span><span class="tag ktru">КТРУ: 26.60.12.132-00000036</span>${stepTag(3,4)}</div>` };
export const Options = { name: "Выбор ответа", render: () => `<div class="options">
  <label class="option"><input type="radio" name="answer" checked><span>Да</span></label>
  <label class="option"><input type="radio" name="answer"><span>Нет</span></label>
  <label class="option"><input type="checkbox"><span>Во время исследований</span></label>
  <label class="optional-switch">Диагональ экрана<input type="checkbox" role="switch"></label></div>` };
export const Icons = { name: "Иконки", render: () => `<div class="actions">${["back","next","help","more","chevron","filled","empty","warning"].map(icon).join("")}</div>` };

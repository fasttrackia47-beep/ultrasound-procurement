import { resultPanel } from "../ui.js";
export default { title: "Закупка/Итог по позиции", decorators: [story => '<div style="max-width:360px">' + story() + '</div>'] };
export const Incomplete = { name: "Пропущено исполнение", render: () => resultPanel([["design", "Конструктивное исполнение"]], 4, 1) };
export const Complete = { name: "Всё заполнено", render: () => resultPanel([], 4, 1) };

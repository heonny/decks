export const $ = (id) => document.getElementById(id);
export const el = (tag, props) => Object.assign(document.createElement(tag), props);
export const setStatus = (text) => ($("status").textContent = text);

// confirm() 대신 앱과 같은 모양의 창으로 묻는다. Esc로 닫으면 returnValue가 비어 false가 된다.
// Enter를 잘못 눌러도 실행되지 않게 index.html의 #confirm은 취소 버튼에 autofocus를 둔다.
export function ask({ title, text, ok }) {
  const dialog = $("confirm");
  $("confirmTitle").textContent = title;
  $("confirmText").textContent = text;
  $("confirmOk").textContent = ok;
  dialog.returnValue = "";
  dialog.showModal();
  return new Promise((resolve) => dialog.addEventListener("close", () => resolve(dialog.returnValue === "ok"), { once: true }));
}

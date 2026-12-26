export const $ = (id) => document.getElementById(id);
export const el = (tag, props) => Object.assign(document.createElement(tag), props);
// loading을 src보다 먼저 넣는다. Chrome에서 src를 먼저 넣고 1천 곡 목록을 갱신하면 화면 밖 이미지까지 933개를 요청했고, 이 순서로는 0개였다.
export const thumbnail = (src) => el("img", { loading: "lazy", src, alt: "" });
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

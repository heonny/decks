import { $, setStatus } from "./dom.js";
import { api } from "./api.js";
import { authState, initAuthDialog, openAuth, renderAuth, startMemoryOnlyMode } from "./auth-dialog.js";
import { activePane, dragFrom, dragOnly, fillSelects, forgetPlaylists, load, panes, playlists, refreshPlaylists } from "./panes.js";
import { createPlaylist, deletePlaylist, queue, removeSelected, shufflePlaylist, sortPlaylist, transfer } from "./queue.js";
import { openReplace } from "./replace-dialog.js";

// panes.js와 queue.js가 서로 import하지 않도록 재생목록을 바꾸는 버튼과 드롭은 여기서 잇는다.
for (const p of panes) {
  p.q(".new").onclick = () => { if (requireAuth("재생목록을 만들려면 먼저 연결하세요.")) createPlaylist(p); };
  p.q(".connect button").onclick = () => requireAuth();
  // 연결 전에는 펼쳐도 고를 재생목록이 없으므로 빈 목록 대신 연결 창을 연다.
  const guardSelect = (e) => {
    if (e.type === "keydown" && !["Enter", " ", "ArrowDown", "ArrowUp"].includes(e.key)) return;
    if (!requireAuth("재생목록을 고르려면 먼저 연결하세요.")) e.preventDefault();
  };
  p.q(".pl").addEventListener("mousedown", guardSelect);
  p.q(".pl").addEventListener("keydown", guardSelect);
  p.q(".send").onclick = () => transfer(p, p.other);
  p.q(".sendmove").onclick = () => transfer(p, p.other, { move: true });
  p.q(".rm").onclick = () => removeSelected(p);
  p.q(".del").onclick = () => deletePlaylist(p);
  p.q(".shuffle").onclick = () => shufflePlaylist(p);
  p.q(".order").onchange = () => sortPlaylist(p, p.q(".order").value);
  p.q(".fix").onclick = () => openReplace(p);
  const list = p.q(".list");
  list.ondrop = (e) => { e.preventDefault(); list.classList.remove("drop"); transfer(dragFrom, p, { single: dragOnly, move: e.altKey && dragFrom.owned }); };
}

// 연결되지 않은 채 받은 작업은 큐에서 로그인만 기다리므로, 받기 전에 연결부터 안내한다.
function requireAuth(message) {
  if (authState.kind === "ok") return true;
  if (authState.kind === "checking") setStatus("연결을 확인하는 중입니다. 잠시 뒤 다시 누르세요.");
  // 확인에 실패했을 뿐 서버에는 로그인이 남아 있을 수 있어, 새로 붙여넣게 하기 전에 다시 확인한다.
  else if (authState.kind === "unknown") connect();
  else openAuth(message);
  return false;
}

initAuthDialog({
  // 큐에 남은 작업은 다음에 연결한 계정으로 실행되므로, 비우기 전에는 해제하지 않는다.
  logoutBlocker: () => queue.length
    ? `아직 끝나지 않은 작업이 ${queue.length}건 있습니다. 끝난 뒤 해제하거나, 페이지를 새로 고쳐 작업을 취소한 뒤 해제하세요.`
    : "",
  onLogout: async () => {
    forgetPlaylists();
    await Promise.all(panes.map((p) => load(p, "")));
  },
  onConnected: () => refreshPlaylists().then(restoreView).catch((e) => setStatus("오류: " + e.message)),
});

function setLayout(col) {
  $("panes").classList.toggle("col", col);
  $("layout").classList.toggle("col", col);
  $("layout").title = col ? "좌우로 보기" : "위아래로 보기";
  $("layout").ariaLabel = $("layout").title;
  try { localStorage.setItem("layout", col ? "col" : "row"); } catch {}
}

// 시스템 모드는 data-theme를 비워 운영체제 설정을 따르게 한다. 저장한 값을 처음 입히는 일은 index.html이 한다.
const THEMES = [["", "시스템"], ["dark", "다크"], ["light", "라이트"]];
const root = document.documentElement;
const themeIndex = () => Math.max(0, THEMES.findIndex(([value]) => value === (root.dataset.theme || "")));
function setTheme(index) {
  const [value, name] = THEMES[index];
  if (value) root.dataset.theme = value;
  else delete root.dataset.theme;
  const next = THEMES[(index + 1) % THEMES.length][1];
  $("theme").title = `화면 모드: ${name}. 누르면 ${next} 모드로 바꿉니다`;
  $("theme").ariaLabel = $("theme").title;
  try { value ? localStorage.setItem("theme", value) : localStorage.removeItem("theme"); } catch {}
}
$("theme").onclick = () => setTheme((themeIndex() + 1) % THEMES.length);
setTheme(themeIndex());

async function refreshAll() {
  if (!requireAuth("재생목록을 받으려면 먼저 연결하세요.")) return;
  setStatus("갱신 중…");
  try {
    // 같은 재생목록을 다시 불러오는 load는 스크롤과 선택을 유지한다.
    await Promise.all(panes.filter((p) => p.id).map((p) => load(p, p.id)));
    await refreshPlaylists();
    setStatus("갱신 완료");
  } catch (e) {
    setStatus("오류: " + e.message);
  }
}
$("refresh").onclick = refreshAll;
$("helpOpen").onclick = () => $("help").showModal();

// Cmd+R로 새로 고쳐도 보던 재생목록, 검색어, 정렬, 스크롤 위치로 돌아오도록 탭 단위로 저장한다.
addEventListener("pagehide", () => {
  const view = panes.map((p) => ({ id: p.id, search: p.q(".search").value, scroll: p.q(".list").scrollTop, sort: p.sort }));
  try { sessionStorage.setItem("view", JSON.stringify(view)); } catch {}
});

async function restoreView() {
  let saved = [];
  try { saved = JSON.parse(sessionStorage.getItem("view")) || []; } catch {}
  await Promise.all(panes.map(async (p, k) => {
    // 만료됐다가 다시 연결한 경우다. 저장해 둔 예전 화면 대신 지금 고른 재생목록을 다시 받는다.
    if (p.id) return load(p, p.id);
    const view = saved[k];
    if (!view || !playlists.some((pl) => pl.id === view.id)) return;
    p.q(".search").value = view.search || "";
    if (view.sort) p.sort = view.sort;
    p.q(".pl").value = view.id;
    await load(p, view.id);
    p.q(".list").scrollTop = view.scroll || 0;
  }));
}

// 큐에 남은 작업은 이 페이지 메모리에만 있어서 새로 고치면 보내지 못하고 사라진다.
addEventListener("beforeunload", (e) => {
  if (!queue.length) return;
  e.preventDefault();
  e.returnValue = "";
});

// 맥 키보드의 delete 키는 Backspace로 들어온다.
document.addEventListener("keydown", (e) => {
  if (e.key !== "Delete" && e.key !== "Backspace") return;
  // 전체 선택 체크박스에 포커스가 남아 있어도 지울 수 있게 글자를 입력하는 칸만 건너뛴다.
  // 확인 창 같은 대화상자가 떠 있을 때는 그 창의 키 입력으로 두어 삭제가 겹쳐 뜨지 않게 한다.
  if (e.target.closest("input:not([type=checkbox]), select, textarea, dialog") || !activePane) return;
  e.preventDefault();
  removeSelected(activePane);
});

$("layout").onclick = () => setLayout(!$("panes").classList.contains("col"));
// 저장소를 못 읽어도 버튼 이름은 붙도록 setLayout은 try 밖에서 부른다.
let savedCol = false;
try { savedCol = localStorage.getItem("layout") === "col"; } catch {}
setLayout(savedCol);

function connect() {
  setStatus("");
  renderAuth({ kind: "checking" });
  return api("/api/auth")
    .then((auth) => {
      if (auth.memoryOnly) startMemoryOnlyMode();
      renderAuth(auth.ok ? { kind: "ok", account: auth.account } : { kind: "none" });
      if (!auth.ok) {
        fillSelects();
        return openAuth();
      }
      return refreshPlaylists().then(restoreView);
    })
    .catch((e) => {
      // 재생목록을 못 받아도 상자가 처음 글자인 "불러오는 중…"에 멈춰 있지 않게 한다.
      fillSelects();
      if (authState.kind === "checking") renderAuth({ kind: "unknown" });
      setStatus("오류: " + e.message);
    });
}
connect();

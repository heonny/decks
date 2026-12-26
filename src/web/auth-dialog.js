import { $, ask, setStatus } from "./dom.js";
import { api, authRestored } from "./api.js";

// 버튼에는 아이디와 상태 점만 보이고, 상태 설명은 툴팁과 스크린리더용 이름에 담는다.
// 아이디를 모르는 상태에서는 아이디 대신 짧은 상태 이름을 보인다.
const AUTH_STATES = {
  checking: { label: "확인 중", text: "인증 확인 중" },
  ok: { text: "연결됨. 눌러서 연결 정보 보기, 인증 해제" },
  none: { label: "로그인", text: "연결 안 됨. 눌러서 YouTube Music에 연결" },
  expired: { label: "다시 로그인", text: "인증 만료. 눌러서 다시 연결" },
  unknown: { label: "확인 실패", text: "인증 확인 실패. 눌러서 다시 연결" },
};
export let authState = { kind: "checking", account: "" };

// 위쪽 상태 버튼과 연결 창의 계정 안내, 인증 해제 버튼을 같은 상태로 맞춘다.
export function renderAuth(state) {
  if (state) authState = state;
  const { kind, account } = authState;
  document.body.dataset.auth = kind;
  const pill = $("authOpen");
  pill.className = `auth-pill ${kind}`;
  const { label, text } = AUTH_STATES[kind];
  const shown = account || label || "YouTube Music";
  pill.lastChild.textContent = shown;
  pill.title = `${shown}. ${text}`;
  // 음성 제어로 보이는 글자를 불러 누를 수 있게 접근성 이름도 보이는 글자로 시작한다.
  pill.ariaLabel = pill.title;
  const saved = kind === "ok" || kind === "expired";
  $("authAccount").hidden = !saved;
  $("authAccount").textContent = kind === "ok"
    ? `현재 ${account || "YouTube Music"} 계정으로 연결되어 있습니다.`
    : "저장된 인증이 만료됐습니다. 새로 붙여넣으세요.";
  $("authLogout").hidden = !saved;
}

export function openAuth(message) {
  $("authError").textContent = message || "";
  renderAuth();
  if ($("auth").open) return;
  $("authText").value = "";
  $("auth").showModal();
}

// 닫힌 창의 입력칸에 쿠키가 남지 않게 지운다. Esc로 닫는 경우는 아래 close 이벤트가 맡는다.
function closeAuth() {
  $("authText").value = "";
  $("auth").close();
}

const KEEP_ALIVE_MS = 60_000;
let keepAlive = null;

// 서버 모드에서는 신호가 끊기면 서버가 쿠키를 지운다. 화면이 열려 있는 동안만 신호를 보낸다.
export function startMemoryOnlyMode() {
  if (keepAlive) return;
  $("authNoteLocal").hidden = true;
  $("authNoteHosted").hidden = false;
  keepAlive = setInterval(async () => {
    const auth = await api("/api/auth").catch(() => null);
    // 서버가 다시 켜지거나 신호가 오래 끊겨 쿠키가 지워졌으면, 다음 작업이 실패하기 전에 상태 버튼으로 알린다.
    if (auth && !auth.ok && authState.kind === "ok") renderAuth({ kind: "expired", account: authState.account });
  }, KEEP_ALIVE_MS);
}

// 로그아웃 뒤와 다시 연결된 뒤에 화면을 어떻게 바꿀지는 main.js가 정한다.
export function initAuthDialog({ logoutBlocker, onLogout, onConnected }) {
  addEventListener("authexpired", (e) => {
    // 만료돼도 어느 계정이 풀렸는지 보이게 아이디는 남긴다.
    if (authState.kind !== "none") renderAuth({ kind: "expired", account: authState.account });
    openAuth(e.detail);
  });
  $("authOpen").onclick = () => openAuth();
  $("authCancel").onclick = closeAuth;
  $("authLogout").onclick = async () => {
    const blocked = logoutBlocker();
    if (blocked) return ($("authError").textContent = blocked);
    if (!(await ask({ title: "인증 해제", text: "보관 중인 로그인 쿠키를 지웁니다. 다시 쓰려면 cURL을 다시 붙여넣어야 합니다.", ok: "해제" }))) return;
    try {
      await api("/api/logout", {});
    } catch (e) {
      $("authError").textContent = e.message;
      return;
    }
    renderAuth({ kind: "none" });
    await onLogout();
    $("authError").textContent = "인증을 해제했습니다. 다시 쓰려면 새로 붙여넣으세요.";
    setStatus("인증 해제됨");
  };
  $("auth").addEventListener("close", () => ($("authText").value = ""));
  $("authForm").onsubmit = async (e) => {
    e.preventDefault();
    const text = $("authText").value.trim();
    if (!text) return $("authText").focus();
    $("authSubmit").disabled = true;
    $("authError").textContent = "확인 중…";
    let account, memoryOnly;
    try {
      ({ account, memoryOnly } = await api("/api/auth", { text }));
    } catch (err) {
      $("authError").textContent = err.message;
      return;
    } finally {
      $("authSubmit").disabled = false;
    }
    // 처음 연결 확인이 실패했으면 아직 서버 모드인지 모르므로 여기서도 켠다.
    if (memoryOnly) startMemoryOnlyMode();
    const switched = authState.account && account && authState.account !== account;
    renderAuth({ kind: "ok", account });
    closeAuth();
    // 이전 계정의 목록과 기다리던 작업이 새 계정으로 이어지지 않게 처음부터 다시 연다.
    if (switched) {
      setStatus("다른 계정으로 연결했습니다. 페이지를 새로 고치면 이전 계정의 작업은 취소됩니다.");
      return location.reload();
    }
    setStatus(`${account || "YouTube Music"} 계정으로 연결됨`);
    authRestored();
    onConnected();
  };
}

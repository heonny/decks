import { $, el } from "./dom.js";
import { api } from "./api.js";
import { normalize } from "./panes.js";
import { replaceTracks } from "./queue.js";

const CANDIDATES = 6;
let pane = null;
// 곡마다 { track: 이용할 수 없는 곡, choice: 고른 대체 곡의 videoId, 안 골랐으면 "" }
let items = [];

const ytMusic = (path, params) => `https://music.youtube.com/${path}?${new URLSearchParams(params)}`;
const link = (href, textContent, title) => el("a", { href, textContent, title, target: "_blank", rel: "noopener" });
const detail = (t) => [t.artists, t.album, t.duration].filter(Boolean).join(" · ");

// 검색 첫 결과가 엉뚱한 곡일 때가 있어 곡명이 같고 아티스트가 한쪽에 포함될 때만 미리 고른다.
// "Motte"와 "모트(Motte)"처럼 아티스트 표기가 달라도 맞도록 포함 관계로 본다.
function sameSong(a, b) {
  const [x, y] = [normalize(a.artists), normalize(b.artists)];
  return normalize(a.title) === normalize(b.title) && !!x && !!y && (x.includes(y) || y.includes(x));
}

function update() {
  const n = items.filter((it) => it.choice).length;
  $("replaceSubmit").disabled = !n;
  $("replaceSubmit").textContent = n ? `${n}곡 교체` : "교체";
  $("replaceInfo").textContent = `${items.length}곡 중 ${n}곡 고름`;
}

// videoId가 ""이면 건너뛰기 항목이다.
function candidate(item, name, videoId, thumb, title, sub) {
  const radio = el("input", { type: "radio", name, checked: videoId === item.choice });
  radio.onchange = () => { item.choice = videoId; update(); };
  const text = el("span", { textContent: title + " " });
  text.append(el("small", { textContent: sub }));
  const label = el("label", { className: "cand" });
  label.append(radio, thumb ? el("img", { src: thumb, loading: "lazy", alt: "" }) : el("span"), text,
    videoId ? Object.assign(link(ytMusic("watch", { v: videoId }), "듣기", "YouTube Music에서 이 곡을 엽니다"), { ariaLabel: `${title} YouTube Music에서 듣기` }) : el("span"));
  return label;
}

function section(item, k) {
  const t = item.track;
  const input = el("input", { type: "search", value: `${t.title} ${t.artists}` });
  const list = el("div");
  let seq = 0;
  item.search = async () => {
    const mine = ++seq;
    item.choice = "";
    list.replaceChildren(el("div", { className: "note", textContent: "검색 중…" }));
    update();
    try {
      const results = (await api("/api/search?q=" + encodeURIComponent(input.value.trim()))).filter((c) => c.videoId !== t.videoId).slice(0, CANDIDATES);
      if (mine !== seq) return;
      item.choice = (results.find((c) => sameSong(c, t)) || {}).videoId || "";
      list.replaceChildren(
        ...results.map((c) => candidate(item, `fix${k}`, c.videoId, c.thumb, c.title, detail(c))),
        candidate(item, `fix${k}`, "", "", "건너뛰기", "이 곡은 그대로 둡니다"));
      if (!results.length) list.prepend(el("div", { className: "note", textContent: "검색 결과가 없습니다. 검색어를 고쳐 보세요." }));
    } catch (e) {
      if (mine === seq) list.replaceChildren(el("div", { className: "note", textContent: "검색 실패: " + e.message }));
    }
    update();
  };
  // Enter가 대화상자 폼을 제출해 교체가 실행되지 않도록 검색으로 돌린다.
  input.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); item.search(); } };
  const searchLink = link("", "YouTube Music에서 검색", "이 검색어로 YouTube Music 검색 결과를 엽니다");
  const syncLink = () => (searchLink.href = ytMusic("search", { q: input.value.trim() }));
  input.addEventListener("input", syncLink);
  syncLink();
  const query = el("div", { className: "query" });
  query.append(input, el("button", { type: "button", textContent: "검색", onclick: () => item.search() }), searchLink);
  const box = el("section", { className: "fixitem" });
  box.append(el("div", { className: "orig", textContent: t.title + " " }), query, list);
  box.firstChild.append(el("small", { textContent: detail(t) }));
  return box;
}

// 이용할 수 없는 곡을 골라 두었으면 그 곡만, 아니면 전부 찾는다.
export function openReplace(p) {
  const picked = p.gone.filter((t) => p.selected.has(t.i));
  pane = p;
  items = (picked.length ? picked : p.gone).map((track) => ({ track, choice: "" }));
  $("replaceList").replaceChildren(...items.map(section));
  update();
  $("replace").showModal();
  // YouTube에 검색을 한꺼번에 몰지 않도록 한 곡씩 차례로 찾는다.
  const opened = items;
  opened.reduce((prev, it) => prev.then(() => items === opened && it.search()), Promise.resolve());
}

$("replaceCancel").onclick = () => $("replace").close();
// 닫으면 아직 차례가 안 온 검색을 멈춘다. 교체할 곡은 닫기 전에 읽어 둔다.
$("replace").addEventListener("close", () => (items = []));
$("replaceForm").onsubmit = (e) => {
  e.preventDefault();
  const pairs = items.filter((it) => it.choice).map((it) => ({ old: it.track, videoId: it.choice }));
  if (!pairs.length) return;
  $("replace").close();
  replaceTracks(pane, pairs);
};

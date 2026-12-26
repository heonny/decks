import { $, el, setStatus, thumbnail } from "./dom.js";
import { api } from "./api.js";

export let playlists = [];
export let dragFrom = null;
// 선택 안 된 곡을 잡았을 때 그 곡을 담는다. 드래그 중에 목록을 다시 불러오면 행 번호가 바뀌므로 번호가 아니라 곡을 들고 있는다.
export let dragOnly = null;
export let activePane = null;
// 삭제 직후에도 서버 목록에 잠시 남아 있을 수 있어 화면에서는 바로 뺀다.
export const deleted = new Set();
const PLAYLIST_GROUPS = [["mine", "내 재생목록"], ["others", "저장한 남의 재생목록 (읽기 전용)"], ["auto", "자동 목록"]];
// 큐에서 이동/삭제를 기다리는 곡은 처리 전이라도 화면에서 숨겨 같은 곡을 다시 고르지 않게 한다.
export const hidden = new Set();
export const hideKey = (playlistId, t) => `${playlistId}|${t.setVideoId}`;
export const titleOf = (id) => (playlists.find((p) => p.id === id) || {}).title || id;
const MOVE_KEY = /Mac/.test(navigator.userAgent) ? "Option" : "Alt";
const collator = new Intl.Collator("ko", { numeric: true, sensitivity: "base" });

// 공백과 특수문자를 지우고 글자와 숫자만 남겨, 표기만 다르거나 다른 앨범에 실린 같은 곡을 같은 곡으로 본다.
export const normalize = (s) => (s || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}\p{M}]/gu, "");
// render마다 모든 곡의 키가 필요하므로 곡마다 한 번만 계산한다.
const songKeys = new WeakMap();
function songKey(t) {
  if (!songKeys.has(t)) {
    const title = normalize(t.title);
    songKeys.set(t, title && `${title}|${normalize(t.artists)}`);
  }
  return songKeys.get(t);
}

function makePane(root) {
  root.append($("paneTpl").content.cloneNode(true));
  const q = (s) => root.querySelector(s);
  const p = { id: "", view: "all", owned: false, sorts: [], tracks: [], selected: new Set(), visible: [], rows: [], repeats: new Set(), dupGroup: new Map(), last: null, sort: { key: "", dir: 1 }, loadSeq: 0, loading: null, failed: false, q };
  const list = q(".list");
  p.idle = q(".empty");
  p.root = root;
  root.addEventListener("mousedown", () => (activePane = p));

  // 정렬은 화면 표시 순서만 바꾼다. 클릭할 때마다 오름차순, 내림차순, 원래 순서로 돈다.
  root.querySelectorAll(".sort").forEach((button) => (button.onclick = () => {
    const { key, dir } = p.sort;
    p.sort = key !== button.dataset.key ? { key: button.dataset.key, dir: 1 } : dir === 1 ? { key, dir: -1 } : { key: "", dir: 1 };
    p.last = null;
    render(p);
  }));
  q(".pl").onchange = () => load(p, q(".pl").value).catch((e) => setStatus("오류: " + e.message));
  q(".search").oninput = () => { p.last = null; render(p); };
  root.querySelectorAll(".view").forEach((button) => (button.onclick = () => { p.view = button.dataset.view; p.last = null; render(p); }));
  // 보이는 곡이 모두 골라져 있으면 그 곡들만 풀고, 아니면 보이는 곡을 모두 고른다. 숨은 곡의 선택은 건드리지 않는다.
  q(".pickall").onclick = () => {
    const all = p.visible.length && p.visible.every((t) => p.selected.has(t.i));
    p.visible.forEach((t) => (all ? p.selected.delete(t.i) : p.selected.add(t.i)));
    paint(p);
  };
  // "선택됨" 탭에서 풀면 탭이 비므로 다시 그려 "전체"로 돌아가게 한다.
  q(".clear").onclick = () => { p.selected.clear(); p.view === "selected" ? render(p) : paint(p); };
  // 원본은 빼고 중복 항목만 골라, 선택 막대의 "삭제"를 누르면 곡마다 하나씩만 남게 한다.
  q(".dups").onclick = () => { p.selected = new Set(p.visible.filter((t) => p.repeats.has(t.i)).map((t) => t.i)); p.last = null; paint(p); };

  // 수천 행에 처리기를 하나씩 달지 않도록 목록에서 한 번에 받는다.
  const rowAt = (e) => p.rows.indexOf(e.target.closest?.(".row"));
  list.onclick = (e) => { const pos = rowAt(e); if (pos >= 0) toggle(p, pos, e.shiftKey); };
  list.ondragstart = (e) => { const pos = rowAt(e); if (pos >= 0) startDrag(p, p.visible[pos], e); };
  list.ondragend = endDrag;

  list.ondragover = (e) => {
    if (!dragFrom || dragFrom === p) return;
    e.preventDefault();
    // 드래그 이미지는 시작할 때 고정되므로, 놓으면 무엇이 일어날지는 놓을 목록 위에 보여 준다.
    // 남의 재생목록에서는 곡을 뺄 수 없어 transfer가 이동을 거부하므로 복사로 안내한다.
    const move = e.altKey && dragFrom.owned;
    e.dataTransfer.dropEffect = move ? "move" : "copy";
    list.dataset.op = `${dragOnly ? 1 : dragFrom.selected.size}곡 ${move ? "이동 (원본에서 뺌)" : `복사 · ${MOVE_KEY}을 누른 채 놓으면 이동`}`;
    list.classList.add("drop");
  };
  list.ondragleave = (e) => { if (!list.contains(e.relatedTarget)) list.classList.remove("drop"); };
  return p;
}

export const panes = [...document.querySelectorAll(".pane")].map(makePane);
panes[0].other = panes[1];
panes[1].other = panes[0];

// 선택이 어떤 중복 묶음을 통째로 덮으면 그 곡은 재생목록에서 아예 사라진다.
export function wholeGroupsSelected(p) {
  const kept = new Set([...p.dupGroup].filter(([i]) => !p.selected.has(i)).map(([, n]) => n));
  const touched = new Set([...p.dupGroup].filter(([i]) => p.selected.has(i)).map(([, n]) => n));
  return [...touched].filter((n) => !kept.has(n)).length;
}

export function forgetPlaylists() {
  playlists = [];
  fillSelects();
}

export function fillSelects() {
  for (const p of panes) {
    const sel = p.q(".pl");
    sel.replaceChildren(el("option", { value: "", textContent: "재생목록 선택" }));
    for (const [group, label] of PLAYLIST_GROUPS) {
      const items = playlists.filter((pl) => (pl.group || "mine") === group);
      if (!items.length) continue;
      const optgroup = el("optgroup", { label });
      for (const pl of items) {
        optgroup.append(el("option", { value: pl.id, textContent: pl.count != null ? `${pl.title} (${pl.count})` : pl.title }));
      }
      sel.append(optgroup);
    }
    sel.value = p.id;
  }
}

export async function refreshPlaylists() {
  const fresh = (await api("/api/playlists")).filter((pl) => !deleted.has(pl.id));
  // 방금 만든 재생목록은 서버 목록에 늦게 나타날 수 있어, 열려 있는 것은 유지한다.
  for (const p of panes) {
    if (p.id && !fresh.some((pl) => pl.id === p.id)) fresh.push(playlists.find((pl) => pl.id === p.id) || { id: p.id, title: p.id });
  }
  playlists = fresh;
  fillSelects();
}

function setLoading(p, done, total) {
  p.loading = done == null ? null : { done, total };
  const bar = p.q(".loadbar");
  bar.hidden = !p.loading;
  if (p.loading && total) {
    bar.max = total;
    bar.value = done;
  } else {
    bar.removeAttribute("value");
  }
  paint(p);
}

export async function load(p, id) {
  const sameList = id === p.id;
  const scroll = sameList ? p.q(".list").scrollTop : 0;
  // 불러오는 도중 다른 재생목록을 고르거나 다시 불러오면, 앞선 불러오기는 결과를 버리고 멈춘다.
  const seq = ++p.loadSeq;
  p.id = id;
  p.last = null;
  p.failed = false;
  if (!sameList) { p.selected.clear(); p.tracks = []; p.owned = false; setSorts(p, []); render(p); p.q(".list").scrollTop = 0; }
  if (!id) { setLoading(p, null); return render(p.other); }
  setLoading(p, 0, null);
  try {
    const first = await api("/api/tracks?id=" + encodeURIComponent(id));
    if (p.loadSeq !== seq) return;
    const tracks = first.tracks;
    const apply = () => {
      // 큐 처리 중에도 다음 곡을 고르고 있을 수 있어, 다시 불러와도 선택은 setVideoId 기준으로 유지한다. 인덱스는 바뀔 수 있다.
      const keep = new Set([...p.selected].map((i) => p.tracks[i] && p.tracks[i].setVideoId));
      tracks.forEach((t, i) => (t.i = i));
      p.selected = new Set(tracks.filter((t) => keep.has(t.setVideoId)).map((t) => t.i));
      p.tracks = tracks;
      p.owned = first.owned;
      setSorts(p, first.sorts);
      render(p);
    };
    // 처음 여는 목록은 100곡씩 받는 대로 보여 주고, 보던 목록을 다시 받을 때는 다 받은 뒤 한 번에 바꿔 화면이 비지 않게 한다.
    if (!sameList) apply();
    setLoading(p, tracks.length, first.total);
    for (let next = first.next; next; ) {
      const page = await api("/api/tracks/more", { token: next });
      if (p.loadSeq !== seq) return;
      if (!page.tracks.length) break;
      tracks.push(...page.tracks);
      next = page.next;
      if (!sameList) apply();
      setLoading(p, tracks.length, first.total);
    }
    apply();
    render(p.other);
    if (sameList) p.q(".list").scrollTop = scroll;
  } catch (e) {
    if (p.loadSeq === seq) { p.failed = true; render(p); }
    throw e;
  } finally {
    if (p.loadSeq === seq) setLoading(p, null);
  }
}

// 옵션을 render마다 다시 만들면 펼쳐 둔 목록이 닫히므로 불러올 때만 채운다.
function setSorts(p, sorts) {
  p.sorts = sorts;
  p.q(".order").replaceChildren(...sorts.map((s) => new Option(s.title, s.title, false, s.selected)));
}

// 곡이 그대로면 행을 다시 쓴다. 100곡씩 받을 때마다 앞의 행까지 새로 만들면 곡 수의 제곱으로 느려진다.
const rowCache = new WeakMap();
function rowFor(t, { dup, repeat, groupStart, artist }) {
  const look = JSON.stringify([dup, repeat, groupStart, artist]);
  const cached = rowCache.get(t);
  if (cached?.look === look) return cached.row;
  // 제목만 두 줄에서 자르고 태그는 따로 두어, 제목이 길어도 태그가 잘리지 않게 한다.
  const name = el("div", { className: "name" });
  name.append(el("span", { className: "title", textContent: t.title, title: t.title }));
  if (repeat) name.append(el("span", { className: "tag", textContent: "중복" }));
  if (dup) name.append(el("span", { className: "tag", textContent: "반대쪽에 있음" }));
  if (!t.available) name.append(el("span", { className: "tag gone", textContent: "이용 불가" }));
  const row = el("div", { className: "row" + (dup ? " dup" : "") + (t.available ? "" : " gone") + (groupStart ? " gstart" : ""), draggable: true });
  row.append(
    el("input", { type: "checkbox", tabIndex: -1 }),
    thumbnail(t.thumb),
    name,
    el("div", { className: "artist", textContent: artist }));
  rowCache.set(t, { look, row });
  return row;
}

// 이미 제자리에 있는 행은 건드리지 않아, 바뀐 행만 브라우저가 다시 배치하게 한다.
function placeRows(list, rows) {
  const keep = new Set(rows);
  for (const child of [...list.children]) if (!keep.has(child)) child.remove();
  let current = list.firstChild;
  for (const row of rows) {
    if (row === current) current = current.nextSibling;
    else list.insertBefore(row, current);
  }
}

export function render(p) {
  // 드래그 중에 노드를 바꾸면 드래그가 끊기므로 dragend 때 그린다.
  if (dragFrom) { p.stale = true; return; }
  const q = p.q(".search").value.trim().toLowerCase();
  const otherIds = new Set(p.other.tracks.map((t) => t.videoId));
  p.shown = p.tracks.filter((t) => !hidden.has(hideKey(p.id, t)));
  p.gone = p.shown.filter((t) => !t.available);
  // 반대쪽에 재생목록이 없으면 모든 곡이 "없음"이 되어 의미가 없으므로 비워 둔다.
  p.missing = p.other.id ? p.shown.filter((t) => !otherIds.has(t.videoId)) : [];
  const groups = new Map();
  for (const t of p.shown) {
    const key = songKey(t);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(t);
  }
  // 묶음마다 재생목록에서 먼저 나온 곡을 남길 원본으로 두고 나머지만 중복으로 센다. 묶음 번호도 먼저 나온 순서다.
  const dupGroup = (p.dupGroup = new Map());
  p.repeats = new Set();
  for (const group of [...groups.values()].filter((g) => g.length > 1)) {
    const n = dupGroup.size;
    group.forEach((t, k) => { dupGroup.set(t.i, n); if (k) p.repeats.add(t.i); });
  }
  // 중복을 지우거나 곡을 교체해 보던 탭이 비면 전체로 돌아간다.
  if (p.view !== "all" && !viewCounts(p)[p.view]) p.view = "all";
  const dupsOnly = p.view === "dups";
  const goneOnly = p.view === "gone";
  p.visible = p.shown.filter((t) =>
    (p.view !== "selected" || p.selected.has(t.i)) &&
    (p.view !== "missing" || !otherIds.has(t.videoId)) &&
    (!dupsOnly || dupGroup.has(t.i)) &&
    (!goneOnly || !t.available) &&
    (!q || `${t.title} ${t.artists} ${t.album}`.toLowerCase().includes(q)));
  if (dupsOnly) p.visible.sort((a, b) => dupGroup.get(a.i) - dupGroup.get(b.i));
  const { key, dir } = p.sort;
  if (key) p.visible.sort((a, b) => collator.compare(a[key], b[key]) * dir);
  p.root.querySelectorAll(".sort").forEach((button) => {
    const on = button.dataset.key === key;
    button.classList.toggle("on", on);
    button.textContent = button.dataset.label + (on ? (dir === 1 ? " ▲" : " ▼") : "");
  });

  p.rows = p.visible.map((t, pos) => rowFor(t, {
    dup: otherIds.has(t.videoId),
    repeat: p.repeats.has(t.i),
    groupStart: dupsOnly && pos > 0 && dupGroup.get(p.visible[pos - 1].i) !== dupGroup.get(t.i),
    // 중복 탭에서는 어느 쪽을 남길지, 이용 불가 탭에서는 어떤 판인지 알 수 있게 앨범도 보여 준다.
    artist: (dupsOnly || goneOnly) && t.album ? `${t.artists} · ${t.album}` : t.artists,
  }));

  const list = p.q(".list");
  if (p.rows.length) placeRows(list, p.rows);
  else list.replaceChildren(!p.id ? p.idle : el("div", { className: "empty", textContent: p.shown.length ? "검색 결과 없음" : p.failed ? "불러오지 못했습니다. 위쪽 갱신 버튼으로 다시 받으세요" : "빈 재생목록 (반대쪽에서 곡을 드래그하세요)" }));
  paint(p);
}

// 중복은 남길 원본을 뺀 복사본 수다. "중복 선택"이 고르는 곡 수와 같다.
const viewCounts = (p) => ({ all: (p.shown || p.tracks).length, selected: p.selected.size, dups: p.repeats.size, gone: p.gone?.length || 0, missing: p.missing?.length || 0 });

function paint(p) {
  p.rows.forEach((row, pos) => {
    const on = p.selected.has(p.visible[pos].i);
    row.classList.toggle("on", on);
    row.firstChild.checked = on;
  });
  const counts = viewCounts(p);
  p.root.querySelectorAll(".view").forEach((button) => {
    const { view } = button.dataset;
    button.hidden = view !== "all" && !counts[view] && p.view !== view;
    button.classList.toggle("on", view === p.view);
    button.setAttribute("aria-pressed", view === p.view);
    button.lastChild.textContent = counts[view];
  });
  p.q(".views").hidden = !p.id;
  p.q(".info").textContent = p.loading ? `${p.loading.done}/${p.loading.total || "?"}곡 불러오는 중` : p.id && !p.owned ? "읽기 전용" : "";
  const viewbar = p.q(".viewbar");
  viewbar.hidden = p.view !== "dups" && p.view !== "gone";
  p.q(".dups").hidden = p.view !== "dups";
  p.q(".fix").hidden = p.view !== "gone";
  p.q(".viewnote").textContent = p.view === "dups"
    ? `같은 곡의 복사본 ${counts.dups}곡. 묶음마다 처음 곡을 남기고 나머지를 고를 수 있습니다.`
    : `재생할 수 없는 곡 ${counts.gone}곡. 같은 곡을 다시 찾아 그 자리에 바꿔 넣을 수 있습니다.` + (p.owned ? "" : " 읽기 전용이라 바꿀 수 없습니다.");
  p.q(".dups").disabled = !p.repeats.size;
  p.q(".fix").disabled = !p.owned || !counts.gone;
  const allPicked = p.visible.length > 0 && p.visible.every((t) => p.selected.has(t.i));
  Object.assign(p.q(".pickall"), { checked: allPicked, indeterminate: !allPicked && p.selected.size > 0, disabled: !p.visible.length });
  p.q(".cols").classList.toggle("selecting", p.selected.size > 0);
  p.q(".selcount").textContent = `${p.selected.size}곡 선택`;
  const toName = p.other?.id ? titleOf(p.other.id) : "";
  // 좁은 화면에서 대상 이름이 잘려도 마우스를 올리면 어느 재생목록으로 가는지 보이게 한다.
  const target = toName ? `"${toName}"` : "반대쪽 재생목록";
  Object.assign(p.q(".send .to"), { textContent: toName, hidden: !toName });
  Object.assign(p.q(".sendmove .to"), { textContent: toName, hidden: !toName });
  p.q(".send").title = `고른 곡을 ${target}에 넣습니다. 이 재생목록은 그대로입니다`;
  p.q(".sendmove").title = `고른 곡을 ${target}에 넣고 이 재생목록에서 뺍니다`;
  // 스크린리더가 CSS로 붙인 화살표를 읽지 않게 이름을 따로 준다.
  p.q(".send").ariaLabel = toName ? `복사, ${toName}` : null;
  p.q(".sendmove").ariaLabel = toName ? `이동, ${toName}` : null;
  p.q(".rm").disabled = !p.owned;
  p.q(".sendmove").disabled = !p.owned;
  p.q(".rm").title = p.owned ? "" : "내 재생목록이 아니라 곡을 지울 수 없습니다";
  p.q(".del").disabled = !p.owned || !p.id.startsWith("PL");
  p.q(".shuffle").disabled = !p.owned || !!p.loading || p.tracks.length < 2;
  // 서버의 sort_menu는 남의 재생목록에 빈 목록을 주므로 빈 상자 대신 숨긴다.
  p.q(".order").hidden = !p.sorts.length;
  p.q(".order").disabled = !p.owned || !!p.loading;
}

function toggle(p, pos, range) {
  const on = !p.selected.has(p.visible[pos].i);
  const [from, to] = range && p.last != null ? [Math.min(p.last, pos), Math.max(p.last, pos)] : [pos, pos];
  for (let k = from; k <= to; k++) on ? p.selected.add(p.visible[k].i) : p.selected.delete(p.visible[k].i);
  p.last = pos;
  paint(p);
}

function startDrag(p, track, e) {
  // 선택 안 된 곡을 잡으면 고르던 선택은 그대로 두고 그 곡만 옮긴다.
  dragFrom = p;
  dragOnly = p.selected.has(track.i) ? null : track;
  const badge = $("dragBadge");
  badge.textContent = `${dragOnly ? 1 : p.selected.size}곡`;
  e.dataTransfer.setDragImage(badge, 0, 0);
  e.dataTransfer.effectAllowed = "copyMove";
  e.dataTransfer.setData("text/plain", badge.textContent);
}

function endDrag() {
  dragFrom = null;
  dragOnly = null;
  for (const p of panes) if (p.stale) { p.stale = false; render(p); }
}

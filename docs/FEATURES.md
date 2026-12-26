# Decks Feature Map

Verified at `f1fdfbf` · `2026-12-26` · Structural view: none
Premises: 서버는 `src/server/app.py` 하나가 127.0.0.1:8765에서, 서버 모드에서는 0.0.0.0:8765에서 화면 파일과 `/api/*`를 함께 냅니다 · YouTube Music 요청은 모두 `src/server/playlists.py`와 `src/server/auth.py`가 ytmusicapi로 보냅니다 · 화면 문구는 한국어로 코드에 바로 적혀 있고 i18n이 없습니다 · 화면의 서버 호출은 모두 `src/web/api.js` → `api`를 거칩니다 · 재생목록을 바꾸는 작업은 모두 `src/web/queue.js` → `enqueue` 큐를 거칩니다 · 테스트는 `tests/`의 서버 테스트 세 파일뿐이고 화면 테스트는 없습니다
Note: 사용자용 설명은 `docs/USAGE.md`, 확인 창과 문구 원칙은 `docs/BRAND.md`입니다. 이 문서는 그 둘을 대신하지 않습니다.

## How to use this map

"오른쪽 칸에서 뭔가 안 된다", "이동이 안 먹는다" 같은 막연한 제보를 받으면:

1. **어디서** 일어났나요? → Screen index → 후보 기능 ID.
2. **어떤 말**을 썼나요? → Alias index → 후보 좁히기. `(ambiguous)` 표시는 여러 기능에 걸리므로 모두 확인하거나 둘을 가르는 질문을 하나 합니다. `→ none` 행은 Decks에 없는 기능입니다.
3. **어떤 글**을 봤나요? → 항목에 적힌 문구를 그대로 grep합니다.
4. 항목의 코드 경로를 위에서부터 열고, 디버깅 전에 **Pitfalls**를 읽습니다.
5. 어디에도 없으면 코드를 검색한 뒤, 빠진 기능, 별칭, 문구를 여기에 더합니다.

## Screen index

| Screen / region | Feature IDs |
|---|---|
| 터미널, 시작 스크립트, 처음 열리는 주소 | `server-start` |
| 머리글 왼쪽: 로고 옆 계정 버튼 | `connect-auth` |
| 머리글 가운데: 진행 막대와 상태 글 | `task-queue` |
| 머리글 오른쪽: 갱신, 보기 전환, 화면 모드, GitHub, ? | `refresh-restore`, `layout-toggle`, `theme-toggle`, `help-dialog` |
| 칸 첫째 줄: 재생목록 상자 | `playlist-load` |
| 칸 첫째 줄: 정렬 상자 | `playlist-sort` |
| 칸 첫째 줄: +, 셔플, 휴지통 아이콘 | `playlist-create`, `shuffle`, `playlist-delete` |
| 칸 둘째 줄: 검색창 | `track-list` |
| 칸 둘째 줄: 전체, 선택됨, 반대쪽에 없음, 중복, 이용 불가 탭 | `view-tabs` |
| 탭 아래 안내 막대: 중복 선택, 다시 찾기 | `duplicates`, `replace-unavailable` |
| 목록 머리: 전체 선택 체크박스, 제목, 아티스트 | `selection`, `track-list` |
| 목록 머리의 선택 막대: N곡 선택, 복사, 이동, 삭제, × | `selection`, `copy-move`, `remove-songs` |
| 곡 행과 태그, 끌어다 놓기 | `track-list`, `selection`, `copy-move` |
| YouTube Music 연결 창 | `connect-auth` |
| 확인 창 | `copy-move`, `remove-songs`, `shuffle`, `playlist-delete`, `connect-auth` |
| 이용할 수 없는 곡 다시 찾기 창 | `replace-unavailable` |
| 사용법 창 | `help-dialog` |

## Alias index

| User says | Feature IDs |
|---|---|
| 서버, 실행, 켜기, 끄기, start.sh, 주소, 토큰, 접속 토큰, 403, open.html 남음, 서버 모드, Cloudflare Access | `server-start` |
| 로그인, 인증, 쿠키, cURL, 붙여넣기, 계정, 아이디, 로그아웃, 인증 해제, 인증 만료, 다시 로그인, 연결 창이 갑자기 뜸, yt-helper | `connect-auth` |
| 진행 막대, 큐, 작업 중, 작업이 멈춤, 작업이 사라짐, 실패, 상태 메시지 | `task-queue` |
| 갱신, 새로 고침, 최신으로, 보던 재생목록이 안 돌아옴 | `refresh-restore` |
| 위아래로, 좌우로, 세로 보기, 가로 보기, 레이아웃 | `layout-toggle` |
| 도움말, 사용법, ?, 라이선스, 버전, 몇 버전, 변경 기록 | `help-dialog` |
| 재생목록 고르기, 재생목록 상자, 안 불러와짐, 로딩, 100곡만 보임, 읽기 전용, 남의 재생목록, ytmusicapi 업데이트 | `playlist-load` |
| 느림, 버벅임, 곡이 많음 `(ambiguous)` | `playlist-load`, `track-list` |
| 정렬 상자, 최근 날짜, 재생목록 정렬, 정렬 상자가 안 보임 | `playlist-sort` |
| 수동 정렬, 정렬이 바뀜, 정렬이 풀림 `(ambiguous)` | `playlist-sort`, `shuffle` |
| 셔플, 섞기, 무작위, 랜덤 | `shuffle` |
| 새 재생목록, 만들기, +, 생성 | `playlist-create` |
| 방금 만든 재생목록 오류 `(ambiguous)` | `playlist-load`, `playlist-create` |
| 재생목록 삭제, 휴지통, 재생목록 지우기, 지운 재생목록이 다시 나타남 | `playlist-delete` |
| 검색, 찾기, 제목 정렬, 아티스트 정렬, 정렬 버튼 사라짐, 태그, 반대쪽에 있음, 드래그 중 목록이 안 바뀜 | `track-list` |
| 선택, 체크, 전체 선택, Shift 클릭, 범위 선택, 선택 해제, ×, 선택이 풀림 | `selection` |
| 복사, 보내기, 넣기, 반대쪽으로, 드래그, 끌어다 놓기, 화살표, 덜 들어감, 일부만 복사 | `copy-move` |
| 이동, 옮기기, 잘라내기, Option 드래그, Alt 드래그, 원본에서 안 빠짐 | `copy-move` |
| 곡 삭제, 곡 지우기, delete 키, Backspace | `remove-songs` |
| 탭, 선택됨, 반대쪽에 없음, 빠진 곡, 탭이 안 보임, 탭이 전체로 돌아감 | `view-tabs` |
| 중복, 같은 곡, 겹치는 곡, 중복 선택, 중복 정리 | `duplicates`, `view-tabs` `(ambiguous)` |
| 이용 불가, 회색 곡, 재생 안 되는 곡, 다시 찾기, 대체 곡, 교체, 후보 | `replace-unavailable`, `view-tabs` `(ambiguous)` |
| 정렬 `(ambiguous)` | `playlist-sort`, `track-list` |
| 버튼이 비활성, 눌리지 않음 `(ambiguous)` | `copy-move`, `remove-songs`, `shuffle`, `playlist-delete`, `replace-unavailable`, `playlist-sort`, `duplicates` |
| 확인 창, 묻는 창, 확인 안 뜸 `(ambiguous)`, 복사는 묻지 않음 | `copy-move`, `remove-songs`, `shuffle`, `playlist-delete`, `connect-auth` |
| 되돌리기, 실행 취소, undo | → none |
| 재생목록 이름 바꾸기 | → none; nearest: `playlist-create` |
| 곡 재생, 미리 듣기 | → none; nearest: `replace-unavailable`, 후보마다 YouTube Music을 새 탭으로 여는 듣기 링크만 있음 |
| 곡 순서 끌어서 바꾸기 | → none; nearest: `playlist-sort` |
| 내보내기, 백업, CSV | → none |
| 세 칸 이상, 재생목록 여러 개 동시에 | → none; nearest: `layout-toggle` |
| 다크 모드, 라이트 모드, 시스템 모드, 화면 모드, 체크박스나 스크롤바 색이 튐 | `theme-toggle` |

## Features

### `server-start`: 로컬 서버를 켜고 토큰이 든 주소로 화면을 엽니다

- **Where**: 터미널, `start.sh` · `start.command` · `start.bat`, `http://127.0.0.1:8765/#token=...`
- **Aliases**: 서버, 실행, 주소, 토큰, 403
- **UI strings**: "실행 중입니다. 브라우저가 열리지 않으면 이 주소를 여세요. 종료는 Ctrl+C." (untranslated), "접속 토큰이 맞지 않습니다. 서버를 시작할 때 터미널에 나온 주소로 다시 여세요." (untranslated), "forbidden host" (untranslated)
- **Controls**: none
- **Code path**:
  - Launch: `start.sh` installs ytmusicapi when missing, then runs `src/server/app.py` → `main`
  - Token: `src/server/app.py` → `TOKEN`, written to `~/.config/decks/open.html` by `src/server/app.py` → `open_browser`
  - Browser: `src/web/api.js` → `tokenFromUrl`, kept in localStorage `token`
  - Guard: `src/server/app.py` → `handle_api` checks Host and `X-Token`. In server mode `src/server/app.py` → `refuse_stranger` checks the Access token instead, through `src/server/hosted.py` → `is_owner`
- **Tests**: `tests/test_hosted.py`
- **Pitfalls**: 서버를 다시 켠 뒤 열어 둔 탭이 "접속 토큰이 맞지 않습니다"를 띄움 → 실행할 때마다 토큰을 새로 만들어 예전 탭의 저장된 토큰이 맞지 않음, source: `src/server/app.py` → `TOKEN` · 서버를 끈 뒤 토큰이 든 open.html이 남음 → 지금은 강제 종료나 비정상 종료로 정리 코드가 못 돌 때만 남고, 예전에는 터미널 창을 닫아도 남았음, source: `293bade`
- **Shares**: `src/server/app.py` → `handle_api`는 모든 `/api/*` 요청이 거칩니다
- **Related**: `connect-auth`

### `connect-auth`: 붙여넣은 cURL의 쿠키로 YouTube Music에 연결하고 상태를 보여 줍니다

- **Where**: 머리글 계정 버튼 → YouTube Music 연결 창
- **Aliases**: 로그인, 인증, 쿠키, 로그아웃, 인증 만료
- **UI strings**: "YouTube Music 연결", "확인 중", "로그인", "다시 로그인", "확인 실패", "인증 확인 중", "연결됨. 눌러서 연결 정보 보기, 인증 해제", "저장된 인증이 만료됐습니다. 새로 붙여넣으세요.", "YouTube Music 인증이 필요합니다.", "로그인을 확인하지 못했습니다. music.youtube.com에 로그인한 상태에서 복사했는지 확인하세요.", "보관 중인 로그인 쿠키를 지웁니다. 다시 쓰려면 cURL을 다시 붙여넣어야 합니다.", "YouTube Music에 연결하면 내 재생목록이 여기에 나옵니다", "먼저 연결하세요.", "아직 끝나지 않은 작업이", "다른 계정으로 연결했습니다.", "인증을 해제했습니다. 다시 쓰려면 새로 붙여넣으세요."
- **Controls**: 계정 버튼 → `openAuth`, "연결" → `authForm.onsubmit`, "인증 해제" → `authLogout.onclick`, "닫기" → `closeAuth`
- **Code path**:
  - UI: `src/web/index.html` → `authForm`, state in `src/web/auth-dialog.js` → `renderAuth`
  - Handler: `src/web/auth-dialog.js` → `initAuthDialog`
  - API: GET `/api/auth`, POST `/api/auth`, POST `/api/logout`
  - Server: `src/server/auth.py` → `save_auth`, `src/server/auth.py` → `headers_from_curl`, `src/server/auth.py` → `login`, `src/server/auth.py` → `logout`
  - Data: `~/.config/decks/browser.json`, written in `src/server/auth.py` → `write_private`, read in `src/server/auth.py` → `load_saved_auth`. Server mode keeps it in memory only and drops it in `src/server/hosted.py` → `forget_if_idle`
  - Expiry: `src/web/api.js` → `api` raises `authexpired`, caught in `src/web/auth-dialog.js` → `initAuthDialog`
  - Keep alive: server mode pings `/api/auth` every minute in `src/web/auth-dialog.js` → `startMemoryOnlyMode`
  - Guard: `src/web/main.js` → `requireAuth` stops +, 갱신 and 재생목록 상자 before they start when not connected; the empty list shows a 연결 button (`src/web/index.html` → `connect`)
- **Tests**: `tests/test_hosted.py`
- **Pitfalls**: 로그인하지 않았는데 버튼이 동작하고 작업이 "인증 대기 중…"에 멈춤 → 재생목록을 열지 않아도 누를 수 있는 버튼은 `requireAuth`를 거쳐야 함, source: `src/web/main.js` → `requireAuth` · 다른 계정으로 연결하니 페이지가 새로 열리고 작업이 사라짐 → 이전 계정의 작업이 새 계정으로 실행되지 않게 취소함, source: `src/web/auth-dialog.js` → `switched` · 인증 해제가 안 됨 → 큐에 작업이 남아 있으면 막음, source: `src/web/main.js` → `logoutBlocker` · 작업 도중 연결 창이 갑자기 뜸 → YouTube가 HTTP 401을 돌려주면 서버가 401로 바꿔 보내고 화면이 인증 만료로 처리함, source: `src/server/app.py` → `handle_api` · 서버를 켤 때 "저장된 인증으로 로그인하지 못했습니다"가 나옴 → 쿠키 파일 소유자가 다르거나 쿠키가 만료됨, source: `src/server/auth.py` → `check_private` · 이름을 바꾸기 전 yt-helper 폴더의 로그인이 안 이어짐 → 새 폴더가 이미 있으면 옮기지 않고 안내만 함, source: `src/server/auth.py` → `migrate_old_config_dir`
- **Shares**: `src/web/dom.js` → `ask`
- **Related**: `server-start`, `task-queue`

### `task-queue`: 재생목록을 바꾸는 작업을 차례로 처리하고 진행 상황을 보여 줍니다

- **Where**: 머리글 가운데 진행 막대와 상태 글
- **Aliases**: 큐, 진행 막대, 작업이 멈춤, 작업이 사라짐
- **UI strings**: "목록 새로 고치는 중…", "인증 대기 중… 연결 창에서 다시 붙여넣으세요", "오류 (목록 새로 고침): ", "완료 ${total}건"
- **Controls**: none
- **Code path**:
  - State: `src/web/queue.js` → `enqueue`, `src/web/queue.js` → `drain`, `src/web/queue.js` → `showProgress`
  - Hidden rows: `src/web/panes.js` → `hidden`, `src/web/panes.js` → `hideKey`
  - Unload guard: `src/web/main.js` → `beforeunload`
- **Tests**: none
- **Pitfalls**: 페이지를 새로 고치거나 닫으면 남은 작업이 사라짐 → 큐가 페이지 메모리에만 있음, source: `src/web/main.js` → `beforeunload` · 옮기거나 지운 곡이 처리 전부터 안 보이다가 끝나면 목록이 다시 그려짐 → 처리 전에는 hidden으로 숨기고 큐가 빈 뒤 한 번에 다시 불러옴, source: `src/web/queue.js` → `drain` · 작업이 "인증 대기 중"에서 멈춤 → 인증이 풀리면 다시 연결될 때까지 기다림, source: `src/web/api.js` → `waitForAuth`
- **Shares**: 모든 쓰기 기능이 이 큐를 거칩니다
- **Related**: `connect-auth`, `copy-move`, `remove-songs`

### `refresh-restore`: 최신 내용을 다시 받고, 새로 고친 뒤 보던 화면으로 돌아옵니다

- **Where**: 머리글 갱신 아이콘
- **Aliases**: 갱신, 새로 고침, 보던 재생목록이 안 돌아옴
- **UI strings**: "재생목록 갱신", "갱신 중…", "갱신 완료"
- **Controls**: 갱신 아이콘 → `refreshAll`
- **Code path**:
  - Handler: `src/web/main.js` → `refreshAll`
  - Data: sessionStorage `view`, written in `src/web/main.js` → `pagehide`, read in `src/web/main.js` → `restoreView`
- **Tests**: none
- **Pitfalls**: 새 탭이나 창을 열면 보던 재생목록이 안 돌아옴 → 보던 화면을 탭 단위인 sessionStorage에 저장함, source: `src/web/main.js` → `restoreView`
- **Related**: `playlist-load`

### `layout-toggle`: 두 칸을 좌우나 위아래로 놓습니다

- **Where**: 머리글 보기 전환 아이콘
- **Aliases**: 위아래로, 좌우로, 레이아웃
- **UI strings**: "위아래로 보기", "좌우로 보기"
- **Controls**: 보기 전환 아이콘 → `setLayout`
- **Code path**:
  - Handler: `src/web/main.js` → `setLayout`
  - Data: localStorage `layout`, written and read in `src/web/main.js` → `setLayout`, `src/web/main.js` → `savedCol`
- **Tests**: none
- **Pitfalls**: none
- **Related**: `copy-move`

### `theme-toggle`: 화면을 시스템, 다크, 라이트 모드로 바꿉니다

- **Where**: 머리글 화면 모드 아이콘
- **Aliases**: 다크 모드, 라이트 모드, 시스템 모드, 스크롤바 색, 체크박스 색
- **UI strings**: "화면 모드: ", "모드로 바꿉니다", "시스템", "다크", "라이트"
- **Controls**: 화면 모드 아이콘 → `setTheme`
- **Code path**:
  - UI: `src/web/style.css` → `color-scheme`, `src/web/style.css` → `data-theme`
  - Handler: `src/web/main.js` → `setTheme`
  - Data: localStorage `theme`, written in `src/web/main.js` → `setTheme`, read in `src/web/index.html` → `theme`
- **Tests**: none
- **Pitfalls**: 다크 모드에서 체크박스와 스크롤바만 하얗게 보임 → 브라우저 기본 부품은 color-scheme을 따름, source: `src/web/style.css` → `color-scheme`
- **Related**: `layout-toggle`

### `help-dialog`: 사용법과 라이선스를 보여 줍니다

- **Where**: 머리글 오른쪽 끝 ? 버튼 → 사용법 창
- **Aliases**: 도움말, 사용법, 라이선스, 버전, 변경 기록
- **UI strings**: "사용법, 라이선스", "v1.1.2", "변경 기록", "곡 고르기", "반대쪽으로 보내기", "보기 탭", "지우기", "라이선스와 오픈소스"
- **Controls**: ? → `helpOpen.onclick`
- **Code path**:
  - UI: `src/web/index.html` → `help`
  - Handler: `src/web/main.js` → `helpOpen`
  - Version: 사용법 창 왼쪽 아래의 버전과 `CHANGELOG.md` 맨 위 항목을 함께 고칩니다
- **Tests**: none
- **Pitfalls**: none
- **Related**: none

### `playlist-load`: 재생목록 목록을 채우고, 고른 재생목록의 곡을 100곡씩 불러옵니다

- **Where**: 각 칸 첫째 줄 재생목록 상자
- **Aliases**: 재생목록 고르기, 로딩, 읽기 전용, 남의 재생목록
- **UI strings**: "불러오는 중…", "재생목록 선택", "내 재생목록", "저장한 남의 재생목록 (읽기 전용)", "자동 목록", "읽기 전용", "곡 불러오는 중", "재생목록을 고르세요", "불러오지 못했습니다. 위쪽 갱신 버튼으로 다시 받으세요", "빈 재생목록 (반대쪽에서 곡을 드래그하세요)"
- **Controls**: 재생목록 상자 → `load`
- **Code path**:
  - UI: `src/web/panes.js` → `fillSelects`
  - Handler: `src/web/panes.js` → `refreshPlaylists`, `src/web/panes.js` → `load`
  - API: GET `/api/playlists`, GET `/api/tracks?id=`, POST `/api/tracks/more`
  - Server: `src/server/playlists.py` → `list_playlists`, `src/server/playlists.py` → `list_tracks`, `src/server/playlists.py` → `more_tracks`, `src/server/playlists.py` → `simplify`
- **Tests**: none
- **Pitfalls**: 로그인하지 않거나 연결에 실패했는데 "불러오는 중…"에 멈춤 → 처음 글자는 `fillSelects`가 돌아야 바뀜, source: `src/web/main.js` → `fillSelects` · 재생목록 상자가 늦게 채워짐 → PL 재생목록마다 상세를 따로 받아 소유 여부를 확인함, source: `src/server/playlists.py` → `list_playlists` · ytmusicapi를 올린 뒤 곡 목록이 안 나옴 → 공개 API가 아닌 내부 함수로 쪽 단위 토큰을 받음, source: `src/server/playlists.py` → `get_continuation_token` · 방금 만든 재생목록을 열면 잠시 오류가 남 → 만든 직후 YouTube가 contents 없는 응답을 줘 최대 4번 다시 시도함, source: `src/server/playlists.py` → `fetch_playlist`
- **Shares**: `src/server/playlists.py` → `fetch_playlist`는 추가, 교체, 셔플도 씁니다
- **Related**: `track-list`, `refresh-restore`

### `track-list`: 곡 목록을 그리고, 검색하고, 화면 순서만 정렬합니다

- **Where**: 각 칸 검색창, 목록 머리의 제목과 아티스트, 곡 행
- **Aliases**: 검색, 제목 정렬, 아티스트 정렬, 태그, 반대쪽에 있음
- **UI strings**: "곡명, 아티스트, 앨범 검색", "검색 결과 없음", "반대쪽에 있음", "이용 불가", "중복", "제목", "아티스트"
- **Controls**: 검색창 → `render`, "제목" · "아티스트" → `sort` onclick in `src/web/panes.js` → `makePane`
- **Code path**:
  - UI: `src/web/panes.js` → `render`, `src/web/panes.js` → `paint`
  - Order: `src/web/panes.js` → `collator`
- **Tests**: none
- **Pitfalls**: 제목, 아티스트 정렬 버튼이 사라짐 → 곡을 고르면 목록 머리가 선택 막대로 바뀜, source: `src/web/style.css` → `selecting` · 끌어다 놓는 동안 목록이 바뀌지 않음 → 드래그가 끊기지 않게 그리기를 dragend까지 미룸, source: `src/web/panes.js` → `render` · 곡이 많으면 느리고 썸네일 요청이 한꺼번에 나감 → 이미지의 src를 loading보다 먼저 넣으면 목록을 갱신할 때 화면 밖 썸네일까지 요청함, source: `src/web/dom.js` → `thumbnail` · 100곡씩 받을 때마다 느려짐 → 행을 곡마다 저장해 두고 다시 씀, source: `src/web/panes.js` → `rowFor`
- **Related**: `selection`, `view-tabs`

### `selection`: 곡을 고르고 선택 막대에 고른 수를 보여 줍니다

- **Where**: 곡 행 클릭, 목록 머리 체크박스, 선택 막대의 N곡 선택과 ×
- **Aliases**: 선택, 전체 선택, Shift 클릭, 선택 해제, 선택이 풀림
- **UI strings**: "보이는 곡 전체 선택", "${p.selected.size}곡 선택", "선택 해제"
- **Controls**: 곡 행 클릭 → `toggle`, 체크박스 → `pickall` onclick, × → `clear` onclick
- **Code path**:
  - Handler: `src/web/panes.js` → `toggle`, `src/web/panes.js` → `makePane`
  - Keep on reload: `src/web/panes.js` → `load` keeps selection by setVideoId
- **Tests**: none
- **Pitfalls**: 전체 선택했는데 검색이나 탭에 가려진 곡이 그대로임 → 체크박스는 지금 보이는 곡만 고르거나 풂, source: `src/web/panes.js` → `pickall` · 선택 안 된 곡을 끌면 고르던 선택이 풀림 → 예전 startDrag가 선택을 잡은 곡으로 바꿨음, source: `e2685a1`
- **Related**: `copy-move`, `remove-songs`

### `copy-move`: 고른 곡을 반대쪽 재생목록에 복사하거나 옮깁니다

- **Where**: 선택 막대의 복사, 이동 버튼, 반대쪽 목록으로 끌어다 놓기, 확인 창
- **Aliases**: 복사, 이동, 드래그, Option 드래그, 화살표
- **UI strings**: "복사", "이동", "${tracks.length}곡 이동", "곡을 빼서", "옮길 곡: ", "반대쪽에서 넣을 재생목록을 먼저 고르세요.", "같은 재생목록끼리는 보낼 수 없습니다.", "은 내 재생목록이 아니라 곡을 넣을 수 없습니다.", "은 내 재생목록이 아니라 곡을 뺄 수 없습니다. 복사하세요.", "이동 (원본에서 뺌)", "을 누른 채 놓으면 이동"
- **Controls**: "복사" → `transfer`, "이동" → `transfer`, 끌어다 놓기 → `startDrag` then `ondrop`
- **Code path**:
  - UI: `src/web/index.html` → `selbar`, target name in `src/web/panes.js` → `paint`, arrow direction in `src/web/style.css` → `to`
  - Handler: `src/web/main.js` → `ondrop`, `src/web/queue.js` → `transfer`
  - API: POST `/api/add`
  - Server: `src/server/playlists.py` → `add`
- **Tests**: none
- **Pitfalls**: 복사했는데 고른 수보다 적게 들어감 → 대상에 이미 있는 곡과 선택 안의 같은 곡은 건너뜀, source: `src/server/playlists.py` → `add` · 이동 버튼이 비활성 → 원본이 남의 재생목록이면 곡을 뺄 수 없음, source: `src/web/panes.js` → `paint` · Option 드래그가 복사로 됨 → 같은 이유로 남의 재생목록에서는 move를 끔, source: `src/web/main.js` → `ondrop` · 이동했는데 원본에서 안 빠짐 → 추가가 성공한 뒤에만 원본에서 지움, source: `src/server/playlists.py` → `add`
- **Shares**: `src/web/dom.js` → `ask`, `src/web/queue.js` → `enqueue`
- **Related**: `selection`, `task-queue`

### `remove-songs`: 고른 곡을 재생목록에서 지웁니다

- **Where**: 선택 막대 오른쪽 끝 삭제 버튼, delete 키, 확인 창
- **Aliases**: 곡 삭제, delete 키, Backspace
- **UI strings**: "삭제", "지운 곡은 되돌릴 수 없습니다.", "지울 곡: ", "개는 남는 복사본 없이 모두 지워집니다.", "내 재생목록이 아니라 곡을 지울 수 없습니다", "은 내 재생목록이 아니라 곡을 삭제할 수 없습니다."
- **Controls**: "삭제" → `removeSelected`, delete 키 → `keydown` in `src/web/main.js` → `removeSelected`
- **Code path**:
  - Handler: `src/web/queue.js` → `removeSelected`, warning from `src/web/panes.js` → `wholeGroupsSelected`
  - API: POST `/api/remove`
  - Server: `src/server/playlists.py` → `remove`
- **Tests**: none
- **Pitfalls**: delete 키가 안 먹음 → 글자 입력칸이나 대화상자에 초점이 있거나, 칸을 한 번도 누르지 않아 대상 칸이 없음, source: `src/web/main.js` → `activePane` · 삭제 버튼이 비활성이고 delete 키는 "삭제할 수 없습니다"를 띄움 → 남의 재생목록은 곡을 지울 수 없음, source: `src/web/queue.js` → `removeSelected`
- **Shares**: `src/web/dom.js` → `ask`, `src/web/queue.js` → `enqueue`
- **Related**: `duplicates`, `selection`

### `view-tabs`: 전체, 선택됨, 반대쪽에 없음, 중복, 이용 불가로 목록을 거릅니다

- **Where**: 각 칸 검색창 옆 탭
- **Aliases**: 탭, 선택됨, 반대쪽에 없음, 빠진 곡, 탭이 안 보임
- **UI strings**: "전체", "선택됨", "반대쪽에 없음", "중복", "이용 불가", "반대쪽 재생목록에 없는 곡만 봅니다"
- **Controls**: 탭 → `view` onclick in `src/web/panes.js` → `makePane`
- **Code path**:
  - Filter: `src/web/panes.js` → `render`
  - Counts and visibility: `src/web/panes.js` → `viewCounts`, `src/web/panes.js` → `paint`
- **Tests**: none
- **Pitfalls**: 탭이 안 보임 → 곡이 0개인 탭은 숨김, source: `src/web/panes.js` → `paint` · 보던 탭이 갑자기 전체로 돌아감 → 탭에 남은 곡이 없으면 전체로 되돌림, source: `src/web/panes.js` → `render` · 반대쪽에 없음 탭이 안 보임 → 반대쪽 칸에 재생목록이 없으면 비워 둠, source: `src/web/panes.js` → `missing` · 같은 곡인데 반대쪽에 없음으로 나옴 → videoId가 같은 곡만 같은 곡으로 봄, source: `src/web/panes.js` → `otherIds`
- **Related**: `duplicates`, `replace-unavailable`, `track-list`

### `duplicates`: 한 재생목록 안의 같은 곡을 찾고, 남길 하나를 빼고 고릅니다

- **Where**: 중복 탭 → 안내 막대의 중복 선택
- **Aliases**: 중복, 같은 곡, 중복 정리
- **UI strings**: "중복 선택", "묶음마다 처음 곡을 남기고 나머지를 고를 수 있습니다."
- **Controls**: "중복 선택" → `dups` onclick in `src/web/panes.js` → `makePane`
- **Code path**:
  - Grouping: `src/web/panes.js` → `songKey`, `src/web/panes.js` → `normalize`, `src/web/panes.js` → `render`
  - Delete warning: `src/web/panes.js` → `wholeGroupsSelected`
- **Tests**: none
- **Pitfalls**: 중복 선택 버튼이 비활성 → 지금 보이는 목록에 중복 곡이 없음, source: `src/web/panes.js` → `paint` · 다른 앨범이나 표기가 다른 같은 곡이 중복으로 잡히거나, 아티스트 표기가 달라 안 잡힘 → 공백과 기호를 지운 제목과 아티스트로 비교함, source: `src/web/panes.js` → `songKey`
- **Related**: `view-tabs`, `remove-songs`

### `replace-unavailable`: 이용할 수 없는 곡을 다시 검색해 같은 자리에 바꿔 넣습니다

- **Where**: 이용 불가 탭 → 다시 찾기 → 다시 찾기 창
- **Aliases**: 이용 불가, 회색 곡, 다시 찾기, 대체 곡, 교체
- **UI strings**: "다시 찾기", "이용할 수 없는 곡 다시 찾기", "교체", "건너뛰기", "듣기", "YouTube Music에서 검색", "검색 결과가 없습니다. 검색어를 고쳐 보세요.", "검색 실패: ", "내 재생목록만 곡을 바꿀 수 있습니다."
- **Controls**: "다시 찾기" → `openReplace`, "검색" → `item.search`, "교체" → `replaceForm.onsubmit`
- **Code path**:
  - UI: `src/web/replace-dialog.js` → `openReplace`, `src/web/replace-dialog.js` → `section`
  - Handler: `src/web/queue.js` → `replaceTracks`
  - API: GET `/api/search?q=`, POST `/api/replace`
  - Server: `src/server/playlists.py` → `search_songs`, `src/server/playlists.py` → `replace`, `src/server/playlists.py` → `manual_sort_item`
  - Detect: `src/server/playlists.py` → `simplify` reads `isAvailable`
- **Tests**: none
- **Pitfalls**: 후보가 미리 골라지지 않음 → 곡명이 같고 아티스트가 한쪽에 포함될 때만 미리 고름, source: `src/web/replace-dialog.js` → `sameSong` · 교체했는데 곡 수가 줄기만 함 → 대체 곡이 이미 재생목록에 있으면 원래 곡만 지움, source: `src/server/playlists.py` → `replace` · 다시 찾기 버튼이 비활성 → 남의 재생목록이거나 이용 불가 곡이 없음, source: `src/web/panes.js` → `paint`
- **Related**: `view-tabs`, `playlist-sort`

### `playlist-sort`: 재생목록 자체의 정렬 방식을 바꿔 YouTube Music에 저장합니다

- **Where**: 각 칸 첫째 줄 정렬 상자
- **Aliases**: 정렬 상자, 수동 정렬, 재생목록 정렬
- **UI strings**: "재생목록 정렬 방식", "항목이 없습니다. 내 재생목록인지 확인하세요."
- **Controls**: 정렬 상자 → `sortPlaylist`
- **Code path**:
  - UI: `src/web/panes.js` → `setSorts`
  - Handler: `src/web/queue.js` → `sortPlaylist`
  - API: POST `/api/sort`
  - Server: `src/server/playlists.py` → `set_sort`, `src/server/playlists.py` → `sort_menu`, `src/server/playlists.py` → `apply_sort`
- **Tests**: `tests/test_sort.py`
- **Pitfalls**: 정렬 상자가 안 보이거나 비활성 → 남의 재생목록에는 정렬 메뉴가 없어 숨기고, 불러오는 중에는 막음, source: `src/web/panes.js` → `paint` · 정렬을 고르면 제목, 아티스트 화면 정렬이 풀림 → YouTube가 정렬한 순서를 보이려고 화면 정렬을 끔, source: `src/web/queue.js` → `sortPlaylist` · YouTube Music 화면이 바뀐 뒤 정렬 상자가 비거나 사라짐 → 모양이 다른 메뉴 항목은 버림, source: `src/server/playlists.py` → `sort_menu`
- **Related**: `shuffle`, `track-list`

### `shuffle`: 곡 순서를 무작위로 섞어 재생목록에 저장합니다

- **Where**: 각 칸 첫째 줄 셔플 아이콘, 확인 창
- **Aliases**: 셔플, 섞기, 랜덤
- **UI strings**: "곡 순서 섞기", "섞기", "지금 순서는 되돌릴 수 없습니다.", "내 재생목록만 섞을 수 있습니다."
- **Controls**: 셔플 아이콘 → `shufflePlaylist`
- **Code path**:
  - Handler: `src/web/queue.js` → `shufflePlaylist`
  - API: POST `/api/shuffle`
  - Server: `src/server/playlists.py` → `shuffle`, `src/server/playlists.py` → `reorder_moves`
- **Tests**: `tests/test_reorder.py`
- **Pitfalls**: 셔플한 뒤 정렬 상자가 수동 정렬로 바뀜 → 수동 정렬이 아니면 먼저 수동 정렬로 되돌림, source: `src/server/playlists.py` → `shuffle` · 셔플하면 제목, 아티스트 화면 정렬이 풀림 → 섞인 순서를 보이려고 화면 정렬을 끔, source: `src/web/queue.js` → `shufflePlaylist` · 셔플 버튼이 비활성 → 남의 재생목록이거나 불러오는 중이거나 2곡 미만임, source: `src/web/panes.js` → `paint`
- **Shares**: `src/server/playlists.py` → `manual_sort_item`
- **Related**: `playlist-sort`

### `playlist-create`: 빈 재생목록을 만들어 그 칸에 엽니다

- **Where**: 각 칸 첫째 줄 + 아이콘
- **Aliases**: 새 재생목록, 만들기, 생성
- **UI strings**: "새 재생목록 만들기", "새 재생목록 이름", "생성 완료. 반대쪽에서 곡을 드래그해 넣으세요."
- **Controls**: + 아이콘 → `createPlaylist`
- **Code path**:
  - Handler: `src/web/queue.js` → `createPlaylist`
  - API: POST `/api/create`
  - Server: `src/server/playlists.py` → `create`
- **Tests**: none
- **Pitfalls**: 만든 재생목록이 상자에서 빠졌다가 나타남 → 서버 목록에 늦게 나타나 열려 있는 것만 유지함, source: `src/web/panes.js` → `refreshPlaylists`
- **Related**: `playlist-load`

### `playlist-delete`: 열려 있는 재생목록을 지웁니다

- **Where**: 각 칸 첫째 줄 휴지통 아이콘, 확인 창
- **Aliases**: 재생목록 삭제, 휴지통
- **UI strings**: "이 재생목록 삭제", "재생목록 삭제", "삭제하면 되돌릴 수 없습니다."
- **Controls**: 휴지통 아이콘 → `deletePlaylist`
- **Code path**:
  - Handler: `src/web/queue.js` → `deletePlaylist`
  - API: POST `/api/delete`
  - Server: `src/server/playlists.py` → `delete`
  - Data: `src/web/panes.js` → `deleted` filters the list in `src/web/panes.js` → `refreshPlaylists`
- **Tests**: none
- **Pitfalls**: 지운 재생목록이 상자에 다시 나타남 → 삭제 직후에도 서버 목록에 잠시 남아 있음, source: `src/web/panes.js` → `deleted` · 휴지통 버튼이 비활성 → 남의 재생목록이거나 PL로 시작하지 않는 자동 목록임, source: `src/web/panes.js` → `paint` · 삭제했는데 실패로 나옴 → 삭제 응답에 status 대신 handlePlaylistDeletionCommand가 옴, source: `src/server/playlists.py` → `delete`
- **Related**: `playlist-load`

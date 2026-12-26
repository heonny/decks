<p align="center">
  <img src="docs/icon.svg" width="128" height="128" alt="Decks 앱 아이콘">
</p>

<h1 align="center">Decks</h1>

<p align="center">
  <a href="https://github.com/heonny/decks/releases"><img src="https://img.shields.io/github/v/release/heonny/decks" alt="최신 릴리즈"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT"></a>
  <img src="https://img.shields.io/badge/Python-3.9%2B-3776AB?logo=python&logoColor=white" alt="Python 3.9 이상">
  <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-lightgrey" alt="macOS, Windows">
</p>

YouTube Music 재생목록 두 개를 나란히 띄워 놓고, 곡을 끌어다 복사하거나 옮기는 로컬 도구입니다.
중복 곡과 재생할 수 없게 된 곡도 찾아 정리합니다. 기본으로 내 컴퓨터에서만 열리고, Decks는 로그인 쿠키를 YouTube Music에 요청할 때만 씁니다.

<p align="center">
  <img src="docs/demo.jpg" width="720" alt="Decks에서 두 재생목록을 나란히 띄우고 곡 세 개를 고른 화면">
</p>

## 주요 기능

- 두 재생목록 사이에서 곡을 끌어다 복사하고, `Option`이나 `Alt`를 누른 채 놓으면 옮깁니다.
- 반대쪽에 없는 곡만 골라 보고, 빠진 곡만 한 번에 채웁니다.
- 표기가 조금 다른 같은 곡까지 묶어 중복을 찾아 지웁니다.
- 재생할 수 없게 된 곡을 다시 검색해 새 곡으로 바꿔 넣습니다.
- 정렬 방식과 셔플 결과를 YouTube Music 재생목록에 바로 저장합니다.
- 화면을 시스템, 다크, 라이트 모드로 바꿉니다.

## 설치 및 실행

**Python 3.9 이상**과 YouTube Music에 로그인된 **Chrome**이 필요합니다. 화면 색이 제대로 나오려면 Chrome 123 이상이어야 합니다. macOS와 Windows에서 같은 방법으로 씁니다.

1. 저장소를 받습니다.

   ```bash
   git clone https://github.com/heonny/decks.git
   cd decks
   ```

2. macOS는 `start.command`, Windows는 `start.bat`을 더블클릭합니다. 터미널에서는 `./start.sh`를 실행합니다. 처음 실행하면 `ytmusicapi`를 설치한 뒤 브라우저를 엽니다.
3. "YouTube Music 연결" 창이 뜨면 Chrome에서 복사한 요청 하나를 붙여넣습니다. 복사하는 방법은 [YouTube Music 연결](docs/USAGE.md#youtube-music-연결)에 있습니다.

> [!WARNING]
> **외부에서 접속할 수 있게 열지 마세요.** Decks는 내 YouTube 로그인 쿠키로 동작합니다. 접속하는 사람을 확인하지 않고 서버에 올리거나 외부에 열면, 접속한 누구나 내 계정의 재생목록을 바꾸고 지울 수 있습니다. 자세한 내용은 [보안과 데이터](docs/USAGE.md#보안과-데이터)에 있습니다. 내 서버에 올려 나만 쓰려면 반드시 [서버 모드](docs/USAGE.md#서버-모드)를 따르세요.

## 더 알아보기

- [사용 가이드](docs/USAGE.md): 기능별 자세한 동작, 연결과 인증, 실행 세부, 보안
- [브랜딩과 철학](docs/BRAND.md): 이름, 로고, 색, 말투의 기준
- [변경 기록](CHANGELOG.md): 버전별 변경과 버전 번호 규칙
- [기능 지도](docs/FEATURES.md): 화면 위치와 제보 표현에서 해당 코드로 찾아가는 색인

## 파일 구성

| 파일 | 역할 |
|---|---|
| `start.sh` | 의존성을 확인하고 서버를 켭니다. |
| `start.command` | macOS에서 더블클릭으로 `start.sh`를 터미널 창에서 실행합니다. |
| `start.bat` | Windows에서 더블클릭으로 의존성을 확인하고 서버를 켭니다. |
| `src/server/app.py` | HTTP 서버이자 실행 진입점. 접속을 확인한 뒤 요청을 `auth.py`와 `playlists.py`로 넘깁니다. |
| `src/server/auth.py` | 붙여넣은 cURL에서 인증 헤더를 뽑아 저장하고, 로그인 상태를 들고 있습니다. |
| `src/server/hosted.py` | 서버 모드에서 소유자를 확인하고, 화면이 닫히면 쿠키를 지웁니다. |
| `src/server/playlists.py` | 재생목록과 곡을 읽고 바꿉니다. 추가, 삭제, 셔플, 정렬, 곡 검색, 이용할 수 없는 곡 교체가 여기 있습니다. |
| `src/web/` | 화면. 별도 빌드 없이 서버가 그대로 보냅니다. `main.js`가 진입점이고 나머지 모듈을 이어 붙입니다. `panes.js`는 재생목록 화면, `queue.js`는 재생목록을 바꾸는 작업 큐, `auth-dialog.js`는 연결 창, `replace-dialog.js`는 이용할 수 없는 곡을 다시 찾는 창, `api.js`는 서버 호출, `dom.js`는 DOM 도우미를 맡습니다. `fonts/`에는 화면 글꼴과 그 라이선스가 있습니다. |
| `tests/` | 서버 테스트. |
| `Dockerfile`, `compose.yaml` | 서버 모드로 띄울 때 쓰는 이미지와 실행 예시. |
| `requirements.txt`, `requirements-server.txt` | 기본 실행과 서버 모드에 필요한 패키지. |

## 라이선스

MIT. 자세한 내용은 [LICENSE](LICENSE)에 있습니다.

설치할 때 pip가 [ytmusicapi](https://github.com/sigma67/ytmusicapi)(MIT)와 그 의존성 requests(Apache-2.0), urllib3(MIT), idna(BSD-3-Clause), certifi(MPL-2.0), charset-normalizer(MIT)를 받습니다. 서버 모드는 PyJWT(MIT)와 cryptography(Apache-2.0 또는 BSD-3-Clause)도 받습니다. 이 저장소에는 이 라이브러리들의 코드가 들어 있지 않습니다. 화면의 GitHub 아이콘은 [Octicons](https://github.com/primer/octicons)(MIT)에서 가져왔습니다.

화면 글꼴 파일은 저장소의 `src/web/fonts/`에 들어 있습니다. 본문 글꼴 [Pretendard](https://github.com/orioncactus/pretendard) 1.3.9와 로고 글꼴 [Outfit](https://github.com/Outfitio/Outfit-Fonts)의 라틴 굵은체이며, 둘 다 SIL Open Font License 1.1입니다. 라이선스 전문은 같은 폴더의 `Pretendard-LICENSE.txt`와 `Outfit-OFL.txt`에 있습니다.

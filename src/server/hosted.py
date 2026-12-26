"""서버에 올려 소유자 혼자 쓰는 모드. DECKS_PUBLIC_HOST가 있을 때만 켜진다.

로컬 모드와 다른 점은 셋이다. 접속은 Cloudflare Access가 서명한 토큰으로 확인하고, 로그인 쿠키는
메모리에만 두며, 화면이 닫혀 요청이 끊기면 그 쿠키를 지운다.
"""
import os
import threading
import time
from contextlib import contextmanager

import auth

PUBLIC_HOST = os.environ.get("DECKS_PUBLIC_HOST", "")
ACCESS_TEAM = os.environ.get("DECKS_ACCESS_TEAM", "")
ACCESS_AUD = os.environ.get("DECKS_ACCESS_AUD", "")
ENABLED = bool(PUBLIC_HOST)

# 열린 화면은 1분마다 신호를 보낸다. 뒤에 있는 탭은 브라우저가 늦출 수 있어 세 번까지 기다린다.
IDLE_SECONDS = 180
CHECK_SECONDS = 15

_keys = None
_lock = threading.Lock()
_last_seen = time.monotonic()
_running = 0


def prepare():
    global _keys
    if not (ACCESS_TEAM and ACCESS_AUD):
        raise SystemExit("DECKS_PUBLIC_HOST를 쓰려면 DECKS_ACCESS_TEAM과 DECKS_ACCESS_AUD도 있어야 합니다.")
    # 로컬 모드에는 필요 없는 의존성이라 여기서 불러온다.
    from jwt import PyJWKClient

    _keys = PyJWKClient(f"https://{ACCESS_TEAM}.cloudflareaccess.com/cdn-cgi/access/certs", timeout=5)
    auth.keep_in_memory_only()
    threading.Thread(target=_forget_when_idle, daemon=True).start()


def is_owner(token):
    """Access가 이 앱에 발급한 토큰인지 확인한다. 공개 키를 받지 못하면 거부한다."""
    import jwt

    if not token:
        return False
    try:
        jwt.decode(token, _keys.get_signing_key_from_jwt(token).key, algorithms=["RS256"], audience=ACCESS_AUD,
                   issuer=f"https://{ACCESS_TEAM}.cloudflareaccess.com", options={"require": ["exp", "iat", "aud", "iss"]})
        return True
    except jwt.PyJWTError:
        return False


def _mark(change):
    global _last_seen, _running
    with _lock:
        _last_seen = time.monotonic()
        _running += change


@contextmanager
def request():
    """처리하는 동안에는 쿠키를 지우지 않는다. 화면이 닫혀도 하던 이동이나 셔플은 끝까지 한다."""
    _mark(1)
    try:
        yield
    finally:
        _mark(-1)


def forget_if_idle():
    with _lock:
        if _running == 0 and auth.yt is not None and time.monotonic() - _last_seen > IDLE_SECONDS:
            auth.use(None, "")


def _forget_when_idle():
    while True:
        time.sleep(CHECK_SECONDS)
        forget_if_idle()

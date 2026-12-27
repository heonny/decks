"""서버 모드의 접속 확인과 쿠키 보관. requirements-server.txt가 필요하다."""
import http.client
import json
import sys
import threading
import time
from http.server import ThreadingHTTPServer
from pathlib import Path
from types import SimpleNamespace

import pytest

jwt = pytest.importorskip("jwt")
from cryptography.hazmat.primitives.asymmetric import rsa

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src" / "server"))
import app
import auth
import hosted

HOST, TEAM, AUD = "decks.example.com", "team", "aud-1"
KEY, OTHER_KEY = (rsa.generate_private_key(public_exponent=65537, key_size=2048) for _ in range(2))


def token(key=KEY, algorithm="RS256", **changes):
    now = int(time.time())
    claims = {"aud": [AUD], "iss": f"https://{TEAM}.cloudflareaccess.com", "iat": now, "exp": now + 60, **changes}
    return jwt.encode({k: v for k, v in claims.items() if v is not None}, key, algorithm=algorithm)


@pytest.fixture
def server(monkeypatch, tmp_path):
    for name, value in {"PUBLIC_HOST": HOST, "ACCESS_TEAM": TEAM, "ACCESS_AUD": AUD, "ENABLED": True,
                        "_keys": SimpleNamespace(get_signing_key_from_jwt=lambda _: SimpleNamespace(key=KEY.public_key()))}.items():
        monkeypatch.setattr(hosted, name, value)
    monkeypatch.setattr(app, "ALLOWED_HOSTS", {HOST})
    monkeypatch.setattr(auth, "AUTH_PATH", tmp_path / "browser.json")
    monkeypatch.setattr(auth, "memory_only", True)
    monkeypatch.setattr(auth, "yt", None)
    monkeypatch.setattr(auth, "account", "")
    running = ThreadingHTTPServer(("127.0.0.1", 0), app.Handler)
    threading.Thread(target=running.serve_forever, args=(0.01,), daemon=True).start()

    def request(method, path, bearer=None, host=HOST, body=None, request_id=None):
        connection = http.client.HTTPConnection("127.0.0.1", running.server_port, timeout=5)
        headers = {"Host": host, "Content-Type": "application/json", **({"Cf-Access-Jwt-Assertion": bearer} if bearer else {})}
        if request_id:
            headers["X-Request-ID"] = request_id
        connection.request(method, path, json.dumps(body) if body is not None else None, headers)
        response = connection.getresponse()
        return response.status, response.read()

    yield request
    running.shutdown()


@pytest.mark.parametrize("bad", [
    None, "x", "a.b.c",
    token(key=OTHER_KEY),
    token(aud=["another-app"]),
    token(iss="https://evil.cloudflareaccess.com"),
    token(exp=int(time.time()) - 60),
    token(exp=None),
    token(key="0" * 32, algorithm="HS256"),
    jwt.encode({"aud": [AUD]}, None, algorithm="none"),
])
@pytest.mark.parametrize("method,path", [("GET", "/"), ("GET", "/main.js"), ("GET", "/api/auth"), ("POST", "/api/auth"), ("POST", "/api/delete")])
def test_strangers_get_nothing(server, bad, method, path):
    assert server(method, path, bad, body={} if method == "POST" else None)[0] == 403


def test_owner_can_open_page_and_api(server):
    assert server("GET", "/", token())[0] == 200
    status, body = server("GET", "/api/auth", token())
    assert (status, json.loads(body)) == (200, {"ok": False, "account": "", "memoryOnly": True})


def test_other_host_is_refused(server):
    assert server("GET", "/api/auth", token(), host="evil.example.com")[0] == 403


def test_health_needs_no_token(server):
    assert server("GET", "/healthz")[0] == 200


def test_cookie_is_never_written(server, monkeypatch):
    monkeypatch.setattr(auth, "login", lambda headers: ("client", "me"))
    monkeypatch.setattr(auth.ytmusicapi, "setup", lambda headers_raw: json.dumps({"cookie": "secret"}))
    status, body = server("POST", "/api/auth", token(), body={"text": "cookie: secret"})
    assert (status, json.loads(body)["account"], auth.yt) == (200, "me", "client")
    assert not auth.AUTH_PATH.exists()
    assert server("POST", "/api/logout", token(), body={})[0] == 200
    assert auth.yt is None


def test_cookie_is_forgotten_after_the_page_closes(server):
    auth.use("client", "me")
    server("GET", "/api/auth", token())
    hosted.forget_if_idle()
    assert auth.yt == "client"
    hosted._last_seen -= hosted.IDLE_SECONDS + 1
    hosted.forget_if_idle()
    assert (auth.yt, auth.account) == (None, "")


def test_cookie_stays_while_a_request_runs(server):
    auth.use("client", "me")
    with hosted.request():
        hosted._last_seen -= hosted.IDLE_SECONDS + 1
        hosted.forget_if_idle()
        assert auth.yt == "client"
    hosted.forget_if_idle()
    assert auth.yt == "client"
    hosted._last_seen -= hosted.IDLE_SECONDS + 1
    hosted.forget_if_idle()
    assert auth.yt is None


def test_settings_must_be_complete(monkeypatch):
    monkeypatch.setattr(hosted, "ACCESS_AUD", "")
    with pytest.raises(SystemExit):
        hosted.prepare()


def test_local_mode_still_needs_its_token(server, monkeypatch):
    monkeypatch.setattr(hosted, "ENABLED", False)
    assert server("GET", "/api/auth", token())[0] == 403


def test_daily_trace(server, monkeypatch, tmp_path):
    monkeypatch.setenv("STATS_TRACE_DIR", str(tmp_path))
    for request_id in ("a" * 32, "invalid", "b" * 32):
        assert server("GET", "/healthz?private=value", request_id=request_id)[0] == 200
    lines = [line for path in sorted(tmp_path.glob("*.log")) for line in path.read_text().splitlines()]
    assert len(lines) == 2
    for line, char in zip(lines, "ab"):
        prefix, request_id, method, code, ms, stage = line.split()
        assert (prefix, request_id, method, code, stage) == ("stats-v1", char * 32, "GET", "200", "deck-web")
        assert ms.isdigit()
    monkeypatch.setenv("STATS_TRACE_DIR", str(tmp_path / "missing"))
    assert server("GET", "/healthz", request_id="c" * 32)[0] == 200

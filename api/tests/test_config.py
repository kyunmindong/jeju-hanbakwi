"""환경변수 읽기: 복사하다 끼어든 줄바꿈이 키를 망가뜨리지 않는지."""

from config import _key


def test_key_drops_inner_line_breaks_and_spaces(monkeypatch):
    # 진짜 키가 아닌 가짜 값입니다.
    monkeypatch.setenv("SOME_TEST_KEY", "  abc.def\n.ghi \r\n")
    assert _key("SOME_TEST_KEY") == "abc.def.ghi"


def test_key_empty_when_missing(monkeypatch):
    monkeypatch.delenv("SOME_TEST_KEY", raising=False)
    assert _key("SOME_TEST_KEY") == ""

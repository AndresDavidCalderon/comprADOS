import logging

import pytest
from fastapi import HTTPException

from app.routes import auth


class FakeQuery:
    def __init__(self, credential):
        self.credential = credential

    def filter(self, _condition):
        return self

    def first(self):
        return self.credential


class FakeSession:
    def __init__(self, credential):
        self.credential = credential
        self.added = []
        self.committed = False

    def __enter__(self):
        return self

    def __exit__(self, *_args):
        return False

    def query(self, _model):
        return FakeQuery(self.credential)

    def add(self, value):
        self.added.append(value)

    def commit(self):
        self.committed = True


def test_login_rejects_malformed_stored_password_hash(monkeypatch, caplog):
    session = FakeSession(
        auth.Credential(username="admin", password_hash="not-a-valid-bcrypt-hash")
    )
    monkeypatch.setattr(auth, "Session", lambda _engine: session)

    with caplog.at_level(logging.WARNING, logger=auth.__name__):
        with pytest.raises(HTTPException) as error:
            auth.login({"username": "admin", "password": "admin-password"})

    assert error.value.status_code == 401
    assert error.value.detail == "Usuario o contraseña incorrectos."
    assert "stored password hash is malformed" in caplog.text
    assert "not-a-valid-bcrypt-hash" not in caplog.text
    assert session.added == []
    assert not session.committed

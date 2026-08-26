"""
Tests for Feedback viewing — POST persists, GET lists.
"""
import os
import sys
import types
import tempfile
import shutil
from unittest.mock import AsyncMock, patch, MagicMock
import sys

for mod_name in ("redis", "redis.asyncio", "asyncpg", "prefect", "prefect.deployments", "prefect.runtime"):
    if mod_name not in sys.modules:
        try:
            __import__(mod_name)
        except ImportError:
            stub = types.ModuleType(mod_name)
            stub.Redis = MagicMock
            stub.Pool = MagicMock
            stub.flow = lambda *a, **kw: (lambda f: f)
            stub.task = lambda *a, **kw: (lambda f: f)
            stub.get_run_logger = MagicMock
            sys.modules[mod_name] = stub

from fastapi.testclient import TestClient
import services.db
import services.redis_client
import routers.feedback as fb_module

def _client():
    with (
        patch.object(services.db, "init_pool", new_callable=AsyncMock),
        patch.object(services.redis_client, "init_redis", new_callable=AsyncMock),
        patch.object(services.db, "close_pool", new_callable=AsyncMock),
        patch.object(services.redis_client, "close_redis", new_callable=AsyncMock),
    ):
        from main import app
        with TestClient(app) as c:
            yield c

def test_post_feedback_succeeds():
    tmp = tempfile.mkdtemp()
    try:
        with patch.object(fb_module, "FEEDBACK_DIR", tmp):
            for c in _client():
                payload = {"experience":"5","navigation":"5","helped":"Yes","engine":"5","controls":"Very easy","metrics":"5","copilot":"5","copilotHelped":"Yes","ui":"5","design":"5"}
                resp = c.post("/api/feedback", json=payload)
                assert resp.status_code == 200
                data = resp.json()
                assert data["success"] is True
                assert "feedback_id" in data
                break
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

def test_feedback_persisted():
    tmp = tempfile.mkdtemp()
    try:
        with patch.object(fb_module, "FEEDBACK_DIR", tmp):
            for c in _client():
                payload = {"experience":"4","navigation":"4","helped":"Yes","engine":"4","controls":"Easy","metrics":"4","copilot":"4","copilotHelped":"Yes","ui":"4","design":"4","mostUseful":"Great charts"}
                resp = c.post("/api/feedback", json=payload)
                assert resp.status_code == 200
                files = os.listdir(tmp)
                assert len(files) == 1
                with open(os.path.join(tmp, files[0]), encoding="utf-8") as f:
                    content = f.read()
                    assert "Great charts" in content
                break
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

def test_get_feedback_returns_persisted():
    tmp = tempfile.mkdtemp()
    try:
        with patch.object(fb_module, "FEEDBACK_DIR", tmp):
            for c in _client():
                # create two entries
                p1 = {"experience":"5","navigation":"5","helped":"Yes","engine":"5","controls":"Very easy","metrics":"5","copilot":"5","copilotHelped":"Yes","ui":"5","design":"5","mostUseful":"First"}
                p2 = {"experience":"4","navigation":"4","helped":"Yes","engine":"4","controls":"Easy","metrics":"4","copilot":"4","copilotHelped":"Yes","ui":"4","design":"4","mostUseful":"Second"}
                c.post("/api/feedback", json=p1)
                c.post("/api/feedback", json=p2)
                resp = c.get("/api/feedback")
                assert resp.status_code == 200
                data = resp.json()
                assert "feedback" in data
                assert data["count"] == 2
                # newest first
                assert data["feedback"][0]["mostUseful"] == "Second"
                # check structured fields
                assert "feedback_id" in data["feedback"][0]
                assert "timestamp" in data["feedback"][0]
                break
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

def test_get_empty_returns_empty():
    tmp = tempfile.mkdtemp()
    try:
        with patch.object(fb_module, "FEEDBACK_DIR", tmp):
            for c in _client():
                resp = c.get("/api/feedback")
                assert resp.status_code == 200
                data = resp.json()
                assert data["feedback"] == []
                assert data["count"] == 0
                break
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

def test_corrupt_does_not_crash():
    tmp = tempfile.mkdtemp()
    try:
        with patch.object(fb_module, "FEEDBACK_DIR", tmp):
            for c in _client():
                # valid
                payload = {"experience":"5","navigation":"5","helped":"Yes","engine":"5","controls":"Very easy","metrics":"5","copilot":"5","copilotHelped":"Yes","ui":"5","design":"5"}
                c.post("/api/feedback", json=payload)
                # corrupt file
                with open(os.path.join(tmp, "feedback_corrupt.txt"), "w", encoding="utf-8") as f:
                    f.write("\x00\x00 not valid \n")
                with open(os.path.join(tmp, "feedback_empty.txt"), "w", encoding="utf-8") as f:
                    f.write("")
                resp = c.get("/api/feedback")
                assert resp.status_code == 200
                # should not crash, should return at least the valid one
                data = resp.json()
                assert data["count"] >= 1
                break
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

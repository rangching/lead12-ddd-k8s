"""共用的測試準備：連不到 PostgreSQL 時略過，並說明怎麼打開。"""
from pathlib import Path

import psycopg
import pytest

DB = "postgresql://lab:lab-only@127.0.0.1:55432/lab"


@pytest.fixture
def db():
    try:
        conn = psycopg.connect(DB, autocommit=True, connect_timeout=3)
    except psycopg.OperationalError:
        pytest.skip("連不到 PostgreSQL，先執行 docker compose up -d --wait")
    with conn:
        yield conn


@pytest.fixture
def here(request) -> Path:
    return request.path.parent

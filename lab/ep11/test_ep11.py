import shutil
import subprocess
from uuid import uuid4

import pytest

IMAGE = "htsp:0.11.0"


def docker(*args, **kw):
    return subprocess.run(["docker", *args], capture_output=True, text=True, **kw)


@pytest.fixture(autouse=True)
def image():
    if not shutil.which("docker") or docker("image", "inspect", IMAGE).returncode:
        pytest.skip(f"找不到映像檔，先執行 docker build -t {IMAGE} ep11")


def test_does_not_run_as_root():
    assert "root" not in docker("run", "--rm", IMAGE, "id").stdout


def test_app_has_only_the_finished_product():
    assert docker("run", "--rm", IMAGE, "ls", "-A", "/app").stdout.split() == [".venv"]


def test_dockerignore_keeps_secrets_out(here, tmp_path):
    """把假密碼和假名單放進資料夾，看建置時拿不拿得到。"""
    shutil.copytree(here, tmp_path / "app")
    (tmp_path / "app/.env").write_text("DB_PASSWORD=FAKE\n")
    (tmp_path / "app/list.csv").write_text("FAKE-001\n")
    tag = f"htsp-ignore-test:{uuid4().hex[:8]}"
    built = docker("build", "-t", tag, "-f", "-", str(tmp_path / "app"), input=f"FROM {IMAGE}\nCOPY . /ctx\n")
    assert built.returncode == 0, built.stderr
    try:
        found = docker("run", "--rm", tag, "ls", "-A", "/ctx").stdout.split()
    finally:
        docker("rmi", tag)
    assert "src" in found
    assert ".env" not in found and "list.csv" not in found


def test_password_comes_from_outside():
    ask = "import htsp.server, os; print('DB_PASSWORD' in os.environ)"
    assert docker("run", "--rm", IMAGE, "python", "-c", ask).stdout.strip() == "False"
    assert docker("run", "--rm", "-e", "DB_PASSWORD=FAKE", IMAGE, "python", "-c", ask).stdout.strip() == "True"

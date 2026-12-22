import json
import shutil
import subprocess
import time

import pytest

HANG = "import urllib.request as u; u.urlopen(u.Request('http://127.0.0.1:8000/fault/hang', method='POST'))"


def kubectl(*args):
    return subprocess.run(["kubectl", "--context", "kind-lead12", *args], capture_output=True, text=True)


def pods() -> dict[str, dict]:
    items = json.loads(kubectl("get", "pods", "-l", "app=kpi-updater", "-o", "json").stdout)["items"]
    return {p["metadata"]["name"]: p["status"]["containerStatuses"][0] for p in items
            if "deletionTimestamp" not in p["metadata"] and p["status"].get("containerStatuses")}


def wait_until(check, seconds=90) -> bool:
    end = time.monotonic() + seconds
    while time.monotonic() < end:
        if check():
            return True
        time.sleep(1)
    return False


def three_ready() -> bool:
    now = pods()
    return len(now) == 3 and all(s["ready"] for s in now.values())


@pytest.fixture(autouse=True)
def cluster():
    if not shutil.which("kubectl") or kubectl("get", "deployment", "kpi-updater").returncode:
        pytest.skip("找不到叢集裡的 kpi-updater，先做完前面建叢集與部署的步驟")
    assert wait_until(three_ready), "等不到 3 份都就緒"


def test_deleted_pod_is_replaced():
    victim = next(iter(pods()))
    kubectl("delete", "pod", victim, "--wait=false")
    assert wait_until(lambda: victim not in pods() and three_ready())


def test_hung_pod_is_restarted():
    name, status = next(iter(pods().items()))
    before = status["restartCount"]
    kubectl("exec", name, "--", "python", "-c", HANG)
    assert wait_until(lambda: pods()[name]["restartCount"] > before), "卡住了，但沒有人重開它"
    assert wait_until(three_ready)

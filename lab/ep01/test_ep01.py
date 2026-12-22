import os
import shutil
import subprocess
import sys
from dataclasses import fields
from datetime import date
from pathlib import Path

from htsp.app import valid_cases
from htsp.reporting.count import CountingUnit


def test_six_cards_are_five_people():
    assert valid_cases(date(2027, 3, 31)) == 5


def test_reporting_only_sees_token_and_date():
    assert [f.name for f in fields(CountingUnit)] == ["person_token", "confirmed_on"]


def test_contexts_do_not_import_each_other():
    lint = shutil.which("lint-imports", path=Path(sys.executable).parent)
    r = subprocess.run([lint], cwd=Path(__file__).parent, capture_output=True, text=True, encoding="utf-8",
                       env={**os.environ, "PYTHONUTF8": "1"})  # Windows 也用 UTF-8 輸出中文
    assert r.returncode == 0, r.stdout

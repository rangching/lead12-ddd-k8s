import psycopg
import pytest


@pytest.fixture
def dashboard(db, here):
    for name in ("schemas.sql", "tables.sql"):
        db.execute((here / name).read_text(encoding="utf-8"))
    db.execute("SET ROLE dashboard_ro")
    return db


def test_dashboard_can_read_kpi(dashboard):
    assert dashboard.execute("SELECT valid_cases FROM reporting.kpi_quarter").fetchone() == (5,)


def test_dashboard_cannot_read_cards(dashboard):
    with pytest.raises(psycopg.errors.InsufficientPrivilege):
        dashboard.execute("SELECT * FROM followup.enrollment_card")


def test_dashboard_cannot_change_kpi(dashboard):
    with pytest.raises(psycopg.errors.InsufficientPrivilege):
        dashboard.execute("UPDATE reporting.kpi_quarter SET valid_cases = 6")

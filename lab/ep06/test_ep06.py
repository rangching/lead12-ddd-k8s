import psycopg
import pytest

APPEND = """INSERT INTO enrollment_events (stream_id, version, type, person_token, occurred_on)
            VALUES ('S-08', 2, %s, 'P-08', '2027-04-10')"""


@pytest.fixture
def events(db, here):
    db.execute((here / "events.sql").read_text(encoding="utf-8"))
    return db


def test_first_quarter_is_five_people(events, here):
    assert events.execute((here / "as_of.sql").read_text(encoding="utf-8")).fetchone() == (6, 5)


def test_second_writer_gets_a_conflict(events):
    events.execute(APPEND, ("FollowUpPeriodChanged",))
    with pytest.raises(psycopg.errors.UniqueViolation):
        events.execute(APPEND, ("CaseClosed",))


def test_events_cannot_be_changed(events):
    with pytest.raises(psycopg.errors.RaiseException):
        events.execute("UPDATE enrollment_events SET occurred_on = '2027-03-31' WHERE stream_id = 'S-12'")


def test_events_cannot_be_cleared(events):
    with pytest.raises(psycopg.errors.RaiseException):
        events.execute("TRUNCATE enrollment_events")

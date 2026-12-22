import pytest
from enrollment import Enrollment, RuleViolation


def card(consent=True, eligible=True):
    return Enrollment("C-017", "P-08", consent, eligible)


def test_no_consent_is_refused():
    c = card(consent=False)
    with pytest.raises(RuleViolation):
        c.confirm()
    assert c.status == "proposed" and c.events == []


def test_not_eligible_is_refused():
    c = card(eligible=False)
    with pytest.raises(RuleViolation):
        c.confirm()
    assert c.status == "proposed" and c.events == []


def test_confirm_records_one_event():
    c = card()
    c.confirm()
    assert c.status == "confirmed" and c.events == ["EnrollmentConfirmed"]


def test_confirm_twice_is_refused():
    c = card()
    c.confirm()
    with pytest.raises(RuleViolation):
        c.confirm()
    assert c.events == ["EnrollmentConfirmed"]


def test_status_is_read_only():
    with pytest.raises(AttributeError):
        card(consent=False).status = "confirmed"

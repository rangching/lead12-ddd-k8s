from functools import reduce

import pytest
from fold import c017, evolve


def test_state_is_the_sum_of_events():
    assert reduce(evolve, c017, {}) == {"status": "confirmed", "consent": True, "since": "2027-03-13"}


def test_stop_halfway_to_see_the_past():
    assert reduce(evolve, c017[:2], {})["status"] == "screened"


def test_closing_keeps_the_reason():
    state = reduce(evolve, [*c017, {"type": "CaseClosed", "on": "2027-06-30", "reason": "示範原因"}], {})
    assert state["status"] == "closed" and state["reason"] == "示範原因"
    assert state["since"] == "2027-03-13"


def test_unknown_event_is_not_ignored():
    with pytest.raises(ValueError):
        evolve({}, {"type": "Typo"})

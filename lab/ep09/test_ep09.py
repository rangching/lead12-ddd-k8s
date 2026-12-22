import random

from projection import kpi_quarter, load_events, project

Q1 = ("2027Q1", "2027-01-01", "2027-03-31")


def table(events):
    return kpi_quarter(project(events), *Q1)


def test_five_people_three_on_target():
    row = table(load_events())
    assert (row["valid_cases"], row["on_target"]) == (5, 3)


def test_same_event_twice_changes_nothing():
    events = load_events()
    assert table(events + events) == table(events)


def test_order_does_not_matter():
    events = load_events()
    expected = table(events)
    for seed in range(50):
        shuffled = events[:]
        random.Random(seed).shuffle(shuffled)
        assert table(shuffled) == expected

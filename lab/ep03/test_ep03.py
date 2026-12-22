import pytest
from screening import EventBus, Notification, load_event, register, register_direct


@pytest.fixture
def broken():
    notification, bus = Notification(), EventBus()
    notification.down = True
    bus.subscribe("ScreeningCompleted", notification.notify)
    return notification, bus


def test_direct_call_loses_the_record(broken):
    saved = []
    with pytest.raises(RuntimeError):
        register_direct(saved, load_event(), broken[0])
    assert saved == []


def test_event_keeps_the_record(broken):
    saved = []
    register(saved, load_event(), broken[1])
    assert saved == ["S-08"]
    assert len(broken[1].dead_letters) == 1


def test_resend_after_recovery(broken):
    notification, bus = broken
    register([], load_event(), bus)
    notification.down = False
    bus.resend()
    assert notification.sent == ["S-08"] and bus.dead_letters == []


def test_no_personal_data_in_event():
    event = load_event()
    event["data"]["name"] = "（姓名）"
    with pytest.raises(ValueError):
        EventBus().publish(event)

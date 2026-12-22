"""篩檢登錄的兩種寫法：存檔後直接呼叫通知，或是發布事件。"""
import json
from collections import defaultdict
from pathlib import Path

ALLOWED = {"screening_id", "person_token", "site", "needs_follow_up"}


def load_event() -> dict:
    return json.loads(Path(__file__).with_name("screening_completed.json").read_text(encoding="utf-8"))


class EventBus:
    """行程內的事件匯流排。沒送成的放進 dead_letters，等人處理。"""

    def __init__(self) -> None:
        self.handlers = defaultdict(list)
        self.dead_letters = []

    def subscribe(self, event_type, handler) -> None:
        self.handlers[event_type].append(handler)

    def publish(self, event) -> None:
        extra = event["data"].keys() - ALLOWED
        if extra:
            raise ValueError(f"事件不可以帶這些欄位：{sorted(extra)}")
        for handler in self.handlers[event["type"]]:
            try:
                handler(event)
            except Exception as error:  # 訂閱者的錯留在這裡，不傳回登錄的人
                self.dead_letters.append((handler, event, str(error)))

    def resend(self) -> None:
        waiting, self.dead_letters = self.dead_letters, []
        for handler, event, _ in waiting:
            try:
                handler(event)
            except Exception as error:
                self.dead_letters.append((handler, event, str(error)))


class Notification:
    def __init__(self) -> None:
        self.down = False
        self.sent = []

    def notify(self, event) -> None:
        if self.down:
            raise RuntimeError("通知功能故障")
        self.sent.append(event["data"]["screening_id"])


def register_direct(saved, event, notification) -> None:
    """第一版：存檔後直接呼叫通知，兩件事包在一起。通知失敗，整筆退回。"""
    saved.append(event["data"]["screening_id"])
    try:
        notification.notify(event)
    except Exception:
        saved.pop()
        raise


def register(saved, event, bus) -> None:
    """事件版：先存好，再公告。"""
    saved.append(event["data"]["screening_id"])
    bus.publish(event)


if __name__ == "__main__":
    event, notification = load_event(), Notification()
    notification.down = True

    saved = []
    try:
        register_direct(saved, event, notification)
    except RuntimeError as error:
        print(f"直接呼叫：{error}，存到 {len(saved)} 筆")

    saved, bus = [], EventBus()
    bus.subscribe("ScreeningCompleted", notification.notify)
    register(saved, event, bus)
    print(f"發布事件：存到 {len(saved)} 筆，待補送 {len(bus.dead_letters)} 則")

    notification.down = False
    bus.resend()
    print(f"恢復以後：已通知 {len(notification.sent)} 則，待補送 {len(bus.dead_letters)} 則")

from functools import reduce

def evolve(state: dict, event: dict) -> dict:
    match event["type"]:
        case "ScreeningCompleted":
            return {**state, "status": "screened"}
        case "ConsentObtained":
            return {**state, "consent": True}
        case "EnrollmentConfirmed":
            return {**state, "status": "confirmed", "since": event["on"]}
        case "CaseClosed":
            return {**state, "status": "closed", "reason": event["reason"]}
    raise ValueError(f"不認得的事件：{event['type']}")

c017 = [
    {"type": "ScreeningCompleted", "on": "2027-03-06"},
    {"type": "ConsentObtained", "on": "2027-03-06"},
    {"type": "EnrollmentConfirmed", "on": "2027-03-13"},
]
print(reduce(evolve, c017, {}))

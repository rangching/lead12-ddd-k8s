"""讀模型：把收案事件投影成儀表板要的一列。只留彙總數。"""
import csv
from pathlib import Path

DATA = Path(__file__).parents[1] / "data" / "demo_data.csv"


def load_events() -> list[dict]:
    """把示範資料變成事件，position 是事件的流水號。"""
    with DATA.open(encoding="utf-8") as f:
        rows = [r for r in csv.DictReader(f) if r["confirmed_date"]]
    events = [{"type": "EnrollmentConfirmed", "card": r["record_id"], "person": r["person_token"],
               "on": r["confirmed_date"]} for r in rows]
    # 示範資料沒有判定日，本題假設都在 3 月 31 日判定
    events += [{"type": "TargetMet", "card": r["record_id"], "on": "2027-03-31"} for r in rows if r["target_met"] == "Y"]
    return [{**e, "position": i} for i, e in enumerate(events, start=1)]


def project(events) -> dict:
    """一張卡記一列。同一則事件套兩次，或順序顛倒，結果都一樣。"""
    state = {"cards": {}, "position": 0}
    for e in events:
        card = state["cards"].setdefault(e["card"], {"person": None, "on": None, "met_on": None})
        if e["type"] == "EnrollmentConfirmed":
            card.update(person=e["person"], on=e["on"])
        elif e["type"] == "TargetMet":
            card["met_on"] = e["on"]
        state["position"] = max(state["position"], e["position"])
    return state


def kpi_quarter(state, quarter: str, start: str, end: str) -> dict:
    cards = [c for c in state["cards"].values() if c["on"] and start <= c["on"] <= end]
    return {
        "quarter": quarter,
        "valid_cases": len({c["person"] for c in cards}),  # 以人計算
        "on_target": len({c["person"] for c in cards if c["met_on"] and c["met_on"] <= end}),
        "as_of_position": state["position"],
    }


if __name__ == "__main__":
    q1 = ("2027Q1", "2027-01-01", "2027-03-31")
    row = kpi_quarter(project(load_events()), *q1)
    table = {"2027Q1": row}  # 儀表板讀的表
    print(row)
    print(f"達標率 {row['on_target']} ÷ {row['valid_cases']} ＝ {row['on_target'] / row['valid_cases']:.0%}")

    table["2027Q1"] = {**row, "valid_cases": 99}
    print(f"讀模型被改壞：{table['2027Q1']['valid_cases']} 人")
    table.clear()
    table["2027Q1"] = kpi_quarter(project(load_events()), *q1)
    print(f"清空後從事件重建：{table['2027Q1']['valid_cases']} 人")

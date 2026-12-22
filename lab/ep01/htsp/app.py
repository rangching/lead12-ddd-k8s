"""最外層的組裝程式：接住臨床的事件，只把代號和日期交給管考。"""
import csv
import sys
from datetime import date
from pathlib import Path

from htsp.followup.intake import announce, confirmed_cards
from htsp.reporting.count import CountingUnit, count_people

DATA = Path(__file__).parents[2] / "data" / "demo_data.csv"


def valid_cases(cutoff: date) -> int:
    with DATA.open(encoding="utf-8") as f:
        events = [announce(card) for card in confirmed_cards(list(csv.DictReader(f)))]
    units = [CountingUnit(e.person_token, e.confirmed_on) for e in events]
    return count_people(units, cutoff)


if __name__ == "__main__":
    day = sys.argv[1] if len(sys.argv) > 1 else "2027-03-31"
    print(f"截至 {day}，有效收案 {valid_cases(date.fromisoformat(day))} 人")

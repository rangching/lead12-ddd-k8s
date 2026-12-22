"""把示範資料裡「已同意、條件符合、已確認」的列，變成收案卡。"""
from datetime import date

from htsp.followup.enrollment import Enrollment
from htsp.followup.events import EnrollmentConfirmed

# 示範資料只替這兩張卡編了號，其他不編造
CASE_IDS = {"S-08": "C-017", "S-09": "C-021"}


def confirmed_cards(rows: list[dict[str, str]]) -> list[Enrollment]:
    return [
        Enrollment(
            case_id=CASE_IDS.get(r["record_id"], "未編號"),
            person_token=r["person_token"],
            confirmed_on=date.fromisoformat(r["confirmed_date"]),
            closure_reason=r["closure_reason"],
        )
        for r in rows
        if r["consent"] == "Y" and r["eligible"] == "Y" and r["confirmed_date"]
    ]


def announce(card: Enrollment) -> EnrollmentConfirmed:
    return EnrollmentConfirmed(
        case_id=card.case_id,
        person_token=card.person_token,
        confirmed_on=card.confirmed_on,
    )

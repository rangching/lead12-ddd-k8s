from dataclasses import dataclass
from datetime import date


@dataclass(frozen=True)
class CountingUnit:
    """計數單位：只有代號和日期"""

    person_token: str
    confirmed_on: date


def count_people(
    units: list[CountingUnit], cutoff: date
) -> int:
    return len({
        u.person_token for u in units
        if u.confirmed_on <= cutoff
    })

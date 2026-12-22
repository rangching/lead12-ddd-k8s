from dataclasses import dataclass
from datetime import date

from htsp.shared.events import DomainEvent


@dataclass(frozen=True, kw_only=True)
class ScreeningCompleted(DomainEvent):
    """篩檢已完成"""

    record_id: str
    person_token: str
    screened_on: date

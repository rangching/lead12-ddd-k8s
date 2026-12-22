from dataclasses import dataclass
from datetime import date

from htsp.shared.events import DomainEvent


@dataclass(frozen=True, kw_only=True)
class EnrollmentConfirmed(DomainEvent):
    """收案已確認"""

    case_id: str
    person_token: str
    confirmed_on: date

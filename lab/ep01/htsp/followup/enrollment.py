from dataclasses import dataclass, field
from datetime import date


@dataclass
class Enrollment:
    """收案卡：只有臨床看得到整張。"""

    case_id: str
    person_token: str
    confirmed_on: date
    closure_reason: str = ""
    lab_values: dict = field(default_factory=dict)

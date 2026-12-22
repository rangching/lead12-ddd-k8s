from dataclasses import dataclass, field

class RuleViolation(Exception):
    pass

@dataclass
class Enrollment:
    case_id: str
    person_token: str
    consent: bool
    eligible: bool
    _status: str = field(default="proposed", init=False)
    events: list[str] = field(default_factory=list, init=False)

    @property
    def status(self) -> str:  # 外面只能看，不能改
        return self._status

    def confirm(self) -> None:
        if self._status != "proposed":
            raise RuleViolation("只有提出中的案子可以確認")
        if not self.consent:
            raise RuleViolation("還沒取得同意")
        if not self.eligible:
            raise RuleViolation("條件不符")
        self._status = "confirmed"
        self.events.append("EnrollmentConfirmed")

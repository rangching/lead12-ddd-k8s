from withdraw import WithdrawSaga


class Receiver:
    """假的參與者：可以指定哪個命令前幾次沒有回應。"""

    def __init__(self, silent=None) -> None:
        self.silent, self.calls = dict(silent or {}), []

    def __call__(self, command_id, command) -> bool:
        self.calls.append((command_id, command))
        if self.silent.get(command, 0) > 0:
            self.silent[command] -= 1
            return False
        return True


def test_stop_using_data_comes_first():
    receiver = Receiver()
    assert WithdrawSaga("C-017", receiver).run() == "withdrawn"
    assert [c for _, c in receiver.calls] == ["停止使用資料", "取消回診", "取消衛教", "通知管考重算"]


def test_retry_uses_the_same_command_id():
    receiver = Receiver({"取消回診": 2})
    assert WithdrawSaga("C-017", receiver).run() == "withdrawn"
    ids = [i for i, c in receiver.calls if c == "取消回診"]
    assert ids == ["C-017/取消回診"] * 3


def test_give_up_goes_to_a_person():
    receiver = Receiver({"取消衛教": 99})
    saga = WithdrawSaga("C-017", receiver)
    assert saga.run() == "needs_attention"
    assert saga.owner == "衛教承辦"
    assert "通知管考重算" not in [c for _, c in receiver.calls]

"""編排式 Saga：由一個編排器照順序處理「撤回同意」。"""

#  狀態                送出的命令        重試後仍失敗，轉給誰（示意）
STEPS = [
    ("stopping_use",     "停止使用資料", "個資窗口"),
    ("cancelling_visit", "取消回診",     "個管師"),
    ("cancelling_class", "取消衛教",     "衛教承辦"),
    ("recounting_kpi",   "通知管考重算", "管考承辦"),
]
MAX_ATTEMPTS = 3


class WithdrawSaga:
    def __init__(self, case_id: str, nth: int, send) -> None:
        self.withdrawal_id = f"{case_id}/第{nth}次撤回"  # 重新同意後又撤回，就是新的一次
        self.send = send  # send(命令編號, 命令) 回傳 True 才算完成
        self.state, self.owner, self.log = "active", None, []

    def run(self) -> str:
        for state, command, owner in STEPS:
            self.state = state
            if not self._try(command):
                self.state, self.owner = "needs_attention", owner
                self.log.append(f"{command}：{MAX_ATTEMPTS} 次都沒完成，轉給{owner}")
                return self.state
        self.state = "withdrawn"
        return self.state

    def _try(self, command: str) -> bool:
        command_id = f"{self.withdrawal_id}/{command}"  # 重送用同一個編號，對方才認得出重複
        for attempt in range(1, MAX_ATTEMPTS + 1):
            done = self.send(command_id, command)
            self.log.append(f"{command}：第 {attempt} 次，{'完成' if done else '沒有回應'}")
            if done:
                return True
        return False


if __name__ == "__main__":
    calls = []

    def send(command_id, command):
        calls.append(command)
        if command == "取消回診":
            return calls.count(command) == 2  # 第一次沒有回應，第二次完成
        return command != "取消衛教"          # 衛教一直沒有回應

    saga = WithdrawSaga("C-017", 1, send)
    saga.run()
    print(*saga.log, sep="\n")
    print(f"最後狀態：{saga.state}")

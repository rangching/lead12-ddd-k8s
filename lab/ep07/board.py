"""編舞式 Saga：沒有人指揮，三個單位各自聽公告、各自接手。"""
from collections import defaultdict


class Board:
    """公告欄：誰想聽什麼，自己登記。"""

    def __init__(self) -> None:
        self.listeners = defaultdict(list)
        self.log = []
        self.unheard = []

    def listen(self, name, action) -> None:
        self.listeners[name].append(action)

    def announce(self, name) -> None:
        self.log.append(name)
        if not self.listeners[name]:
            self.unheard.append(name)
        for action in self.listeners[name]:
            action()


class Units:
    """衛教、回診、管考。彼此不認識，只認得公告的名稱。"""

    def __init__(self, board, visit_available=True) -> None:
        self.board, self.visit_available = board, visit_available
        self.classes = self.visits = self.valid_cases = 0
        board.listen("收案已確認", self.book_class)
        board.listen("收案已確認", self.book_visit)
        board.listen("收案已確認", self.recount)

    def book_class(self) -> None:
        self.classes += 1
        self.board.announce("衛教已排定")

    def book_visit(self) -> None:
        if not self.visit_available:
            self.board.announce("回診約不到")
            return
        self.visits += 1
        self.board.announce("回診已預約")

    def recount(self) -> None:
        self.valid_cases += 1


if __name__ == "__main__":
    for title, available in (("順利", True), ("回診約不到", False)):
        board = Board()
        units = Units(board, visit_available=available)
        board.announce("收案已確認")
        print(f"{title}：衛教 {units.classes}、回診 {units.visits}、管考 {units.valid_cases}；沒有人聽的公告：{'、'.join(board.unheard)}")

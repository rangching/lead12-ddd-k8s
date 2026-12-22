from board import Board, Units


def run(visit_available=True):
    board = Board()
    units = Units(board, visit_available)
    board.announce("收案已確認")
    return board, units


def test_three_units_each_do_their_part():
    _, units = run()
    assert (units.classes, units.visits, units.valid_cases) == (1, 1, 1)


def test_class_is_already_booked_when_visit_fails():
    _, units = run(visit_available=False)
    assert (units.classes, units.visits) == (1, 0)


def test_nobody_hears_the_failure():
    board, _ = run(visit_available=False)
    assert "回診約不到" in board.unheard

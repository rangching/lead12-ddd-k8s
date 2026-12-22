"""三個入口都想確認同一張沒有同意的卡，看看規則守不守得住。"""
from enrollment import Enrollment, RuleViolation

for entrance in ("畫面", "匯入程式", "後台腳本"):
    card = Enrollment("C-017", "P-08", consent=False, eligible=True)
    try:
        card.confirm()
    except RuleViolation as why:
        print(f"{entrance}：被擋下，{why}（狀態還是 {card.status}）")

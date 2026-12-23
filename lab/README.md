# 十二導程練習程式

每集一個資料夾，搭配網站的「動手與測試」：<https://rangching.github.io/lead12-ddd-k8s/>

個人自學整理，非營新醫院官方內容。代號、日期、數字與流程都是虛構的教學示意，請不要放進真實的病人資料。

## 開始

需要 [Git](https://git-scm.com/downloads) 和 [uv](https://docs.astral.sh/uv/)。Windows 請用 PowerShell（Docker 裝在 WSL2 裡的人，改在 WSL2 執行）。先把 `lab` 複製一份再改，原本那份留著對照。

```bash
cd ~
git clone https://github.com/rangching/lead12-ddd-k8s.git
cp -R lead12-ddd-k8s/lab my-lab
cd my-lab
uv sync
uv run pytest ep02 -q
```

## 需要什麼

| 集 | 內容 | 需要 |
|---|---|---|
| 1～3、5、7～9 | Python 與測試 | uv |
| 4 | 寄件匣、Kafka、冪等 | Docker，先執行 `docker compose up -d --wait` |
| 6、10 | 事件表、schema 與權限 | Docker，先執行 `docker compose up -d --wait db` |
| 11 | 映像檔 | Docker |
| 12 | Kubernetes | Docker、kind、kubectl，以及第 11 集的映像檔 |

`compose.yaml` 的密碼只給本機練習，服務只開在 127.0.0.1。練習完用 `docker compose down -v` 關掉，練習資料會一起刪除。

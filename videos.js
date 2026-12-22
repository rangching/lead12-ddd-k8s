/* 十二導程｜影片連結：新片上架後，只改這個檔案。

   把 YouTube 網址或 11 碼 ID 填進該集的 youtube，網站就會從「製作中」變成可播放。
   範例（第 1 集）→ u01: { youtube: "https://youtu.be/影片ID", duration: "14:20", sections: [0, 95, 210], titles: ["開場", "三個人三件事", "動手"], … }
   sections 是每個小節開始的秒數，titles 是小節名稱，兩個可以都不填（留 null）。
   每一集要保持在同一行，site_writeback.py 才能自動回寫。
   影片要先改成「不公開」或「公開」，私人影片嵌入後播不了。 */
window.SERIES_PLAYLIST = "";
window.SERIES_TRAILER = "";

/* 營新案例版（製作中） */
window.VIDEO_LINKS = {
  u01: { youtube: "", mp4: "", duration: "", sections: null, titles: null, noVoice: "", short: "" },
  u02: { youtube: "", mp4: "", duration: "", sections: null, titles: null, noVoice: "", short: "" },
  u03: { youtube: "", mp4: "", duration: "", sections: null, titles: null, noVoice: "", short: "" },
  u04: { youtube: "", mp4: "", duration: "", sections: null, titles: null, noVoice: "", short: "" },
  u05: { youtube: "", mp4: "", duration: "", sections: null, titles: null, noVoice: "", short: "" },
  u06: { youtube: "", mp4: "", duration: "", sections: null, titles: null, noVoice: "", short: "" },
  u07: { youtube: "", mp4: "", duration: "", sections: null, titles: null, noVoice: "", short: "" },
  u08: { youtube: "", mp4: "", duration: "", sections: null, titles: null, noVoice: "", short: "" },
  u09: { youtube: "", mp4: "", duration: "", sections: null, titles: null, noVoice: "", short: "" },
  u10: { youtube: "", mp4: "", duration: "", sections: null, titles: null, noVoice: "", short: "" },
  u11: { youtube: "", mp4: "", duration: "", sections: null, titles: null, noVoice: "", short: "" },
  u12: { youtube: "", mp4: "", duration: "", sections: null, titles: null, noVoice: "", short: "" }
};

/* FoodGo 通用版（已上架）：營新版上架前先看這一套 */
window.FOODGO_VIDEOS = {
  ep01: { youtube: "KzpBcEHICy4", duration: "13:04", sections: [0,122,197,262,343,424,591,735],
    titles: ["同一張訂單，三種眼光","通用語言","子領域：力氣花在哪","Event Storming","限界上下文與 Context Map","動手：把邊界寫成程式","讓越界變成紅燈","回顧與練習"] },
  ep02: { youtube: "3TkCWJgHhjo", duration: "15:39", sections: [0,133,231,433,546,698,842,883],
    titles: ["實體與值物件","聚合與不變條件","貧血模型 vs 充血模型","Repository 與領域事件","API 只負責翻譯","跑起來：下單 A001","用測試守住規則","回顧與練習"] },
  ep03: { youtube: "tBitFnI80cc", duration: "14:54", sections: [0,63,107,248,411,502,610,814],
    titles: ["命令 vs 事件","先讓廚房長出來","壞版本：直接呼叫","共同語言 contracts","事件匯流排","點餐發布事件","廚房訂閱，跑起來","驗證與練習"] },
  ep04: { youtube: "n7lAZrI_m1A", duration: "15:02", sections: [0,82,175,237,328,449,634,818],
    titles: ["用 Docker 起三個服務","topic、partition 與 offset","直覺版：存好再送","雙寫問題","Transactional Outbox","廚房 consumer","至少一次＋冪等","驗證與練習"] },
  ep05: { youtube: "dRYBrNaPMyo", duration: "14:12", sections: [0,132,285,448,497,583,702,780],
    titles: ["CRUD 只留結果","補齊訂單的事件","state = fold(events)","事件儲存的結構","版本號與樂觀併發","把整段跑一次","什麼時候不該用","驗證與練習"] },
  ep06: { youtube: "O6wN-64uHnQ", duration: "14:33", sections: [0,140,261,441,587,682,794],
    titles: ["Order 說出每件事","events 表與 codec","存＝寫事件＋outbox","兩個連線同時寫","快照","時光機","驗證與練習"] },
  ep07: { youtube: "TWaVKUBtRvU", duration: "14:57", sections: [0,188,311,421,535,728,824],
    titles: ["為什麼不用 2PC","一個事實，三則公告","自己的 outbox 與防腐層","兩邊都到了才往下走","一條指令跑完整條流程","付款失敗：誰負責？","驗證與練習"] },
  ep08: { youtube: "cPgG8CRl9Jk", duration: "15:35", sections: [0,122,235,340,409,547,741],
    titles: ["換一個指揮","共同語言多了命令","編排器的狀態機","存起來，參與者改聽命令","一路走完，和拒單退款","逾時、重試，補償也會失敗","進度表與驗證"] },
  ep09: { youtube: "eMeF2pDECeo", duration: "14:53", sections: [0,136,174,310,403,542,656],
    titles: ["為畫面另外排一張表","編排器公告：轉人工處理","投影是純函式","讀到哪，記在資料庫","剛下單，讀模型還沒有","出錯時，顧客看到什麼","砍掉重建，一模一樣"] },
  ep10: { youtube: "PJ6lY6gu8xw", duration: "14:35", sections: [0,173,258,308,402,511,619,735],
    titles: ["先算清楚要拆什麼","一個服務＝一個程序","依邊界拆：四個組裝點","每個服務自己的資料庫","API Gateway：對外只有一個埠","關聯 ID 與分散式追蹤","一條 trace 看完一張訂單","出錯時，還是同一條 trace"] },
  ep11: { youtube: "Xsyfxw1qBec", duration: "14:05", sections: [0,52,173,358,477,573,699,784],
    titles: ["我電腦上可以跑","映像檔與容器","兩段式建置","小而安全的映像檔","一個映像檔、五個容器","一鍵起全部，先撞牆","讓廚房不健康","全部跑一次"] },
  ep12: { youtube: "4aAgTn_XuMc", duration: "15:44", sections: [0,52,174,348,463,571,701,807],
    titles: ["半夜當機要人起床","在 Docker 裡開一個叢集","把 compose 翻成 K8S 物件","一次送進叢集：沒有 depends_on","擴展與自我修復","滾動更新：檔案說了算","存活探針：這一次有人換掉它","從一張訂單，走到一座叢集"] }
};

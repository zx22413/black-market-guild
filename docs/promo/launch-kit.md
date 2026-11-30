# 暗潮商戰｜推廣素材包（2026-10-29 草稿）

**狀態：** 推廣用的草稿，**不是規則來源**。文案裡提到的玩法都是 `game-design.md`（V0.8）的內容；改規則時要回頭檢查這裡的說法。**2026-11-29 已把介紹文案改成 V0.8（件數制、材料行動、暗潮）；V0.8 還沒部署，部署前不要發新貼文，已發過文的平台請用 [`update-v08.md`](update-v08.md) 的改版公告。**V0.7.1 時期的公告與記錄留在第 9、10 節。方向見 [`../online/public-launch-plan.md`](../online/public-launch-plan.md) 第 9 節。

網址：<https://contrabay.lbdog.uk/>

## 1. 對外的事實與賣點

**一句話：** 誰在護航？誰在打劫？你能平安到港嗎？各懷鬼胎，讓骰子決定命運。

**三十秒說明：** 4 名商會島主，6～10 回合比誰最有錢。島上生產木材、鐵礦、香料、軍火，你每回合選一艘船（五種船各有船費、掉貨表與特殊能力）、裝貨運去巴扎港的黑市賣；骰子決定船沉了、掉幾箱貨還是全部到港。材料可以賣，也可以拿來開船的技能、蓋建築。對局中途翻出「暗潮將至」，倉庫少一半，之後每回合多一種危險。航海事件回合一開始就公開，但每艘船的航行骰是秘密的，所有人同時、秘密地派出角色：護衛押船平安、海盜押船沉、走私商人在別人船上夾帶私貨、海關指名查貨、外交官猜別人的角色。大家搶同一種貨，價格就崩。

**三個賣點：**

1. **同時秘密下注，一起揭曉。** 沒有「後手看了再決定」，揭曉那一刻全桌一起倒抽一口氣。
2. **別人的選擇決定你的收入。** 你的船沉不沉、貨賣多少，看的是其他人押了什麼、運了什麼。
3. **打開就能玩。** 瀏覽器、手機都能玩，免費、免註冊；可以單人對電腦，也能開房間找朋友，空位由電腦補上。

**可以引用的數字：** 4 人、6～10 回合（平均約 8 回合）、5 種角色、8 座各有特色的島、4 種貨品、5 種船、5 種船技能、3 種建築、4 種暗潮；單人一局的時間要等 V0.8 部署後用 `/stats` 重新量（V0.7.1 的 6 回合約 10 分鐘，V0.8 會更長，量到之前文案只寫回合數）；線上每個決定預設限時 2 分鐘，斷線或掛機由電腦託管。

**避免的說法：** 「平衡完美」「上市」「正式版」（現在是 V0.8 試玩版）；不要承諾還沒做的功能（帳號、排行榜、手機 App）。

## 2. 連結要帶來源標記

每個平台用不同的 `?src=`，`/stats` 的「從哪裡來」就分得出各平台帶來多少人（很多 App 的內建瀏覽器不會傳來源網址）：

| 平台 | 連結 |
| --- | --- |
| itch.io | `https://contrabay.lbdog.uk/?src=itch` |
| PTT | `…/?src=ptt` |
| 巴哈姆特 | `…/?src=bahamut` |
| Dcard | `…/?src=dcard` |
| Threads | `…/?src=threads` |
| Reddit | `…/?src=reddit` |
| Discord | `…/?src=discord` |

標記只能用英文字母、數字、`.`、`-`、`_`，最長 40 字。

## 3. itch.io 頁面

**建議的做法：** 先建一個「外部連結」頁，按鈕連到上面的 `?src=itch` 網址，不要把遊戲上傳到 itch.io。原因：線上房間、統計與 Turnstile 都綁在我們自己的網址；上傳到 itch.io 的網頁版會在別的網域執行，線上房間會壞。缺點是 itch.io 對「可以直接在網頁裡玩」的遊戲曝光比較好；之後若要上傳，需要把 `/api` 改成指向正式網址，並處理跨網域與 Turnstile 的主機名稱。

> itch.io 建立頁面時的實際欄位名稱，以你操作時看到的為準；下面是要填的內容。

- **標題：** 暗潮商戰 Contrabay
- **簡短說明（一行）：** 誰在護航？誰在打劫？秘密下注的航海商戰，瀏覽器免費玩。
- **類型：** 策略（Strategy）
- **標籤：** `strategy`、`board-game`、`multiplayer`、`bluffing`、`trading`、`pirates`、`low-poly`、`browser`、`chinese`、`singleplayer`
- **封面：** `public/og-card.jpg` 可以直接用（itch.io 的封面比例不同，若被裁切再另截一張，見第 5 節）。
- **截圖：** 第 5 節的清單。

**介紹（中文）：**

> 誰在護航？誰在打劫？你能平安到港嗎？
>
> 《暗潮商戰》是 4 人的航海商戰。每人經營一座島，島上生產木材、鐵礦、香料和軍火。每回合你要決定：選哪一艘船（穩穩賺、賭一把，還是不會沉但慢一回合）、裝什麼貨運去巴扎港的黑市賣錢？骰子一擲，船沉了、掉了幾箱貨，還是全部到港，一眼就看得出來。
>
> 材料除了賣錢，也能拿來開船的技能、蓋一棟建築。對局中途會翻出「暗潮將至」：倉庫裡的貨少一半，之後每回合多一種危險。開局就公開兩種候選暗潮，要不要提早準備由你決定。
>
> 船的航行骰是秘密的。所有人同時、秘密地派出角色：護衛守自己的船、海盜攔別人的船、走私商人在別人船上夾帶私貨、海關指名查貨、外交官猜誰要針對你。然後一起揭曉。大家搶同一種貨，價格就崩。6～10 回合後，最有錢的商會獲勝。
>
> - 單人對電腦
> - 開房間傳連結給朋友，空位由電腦補上
> - 瀏覽器、手機都能玩，免費、免註冊
> - 有新手教學，一課一課帶你玩
>
> 這是一個人開發中的試玩版（V0.8），結算畫面可以一鍵回饋，很想知道你卡在哪裡、哪裡好玩。

**介紹（英文）：**

> Who's escorting? Who's raiding? Will your ship make it to port?
>
> Contrabay is a trading-and-bluffing game for 4 players. Each of you runs an island that produces wood, iron, spice and arms. Every round you pick one of five ships, load her and sail for the black market. Some play safe, the Gambler is all or nothing, the Whale can't sink. One roll tells you whether she sank, lost a few crates or made port with everything.
>
> Materials can be sold, or spent on a ship's skill or a building. Halfway through, the "Undertow Rising" card turns up: every warehouse loses half its goods and one danger hits every round from then on. Two possible undertows are shown from the start. You can prepare for one, but you won't know which until it comes.
>
> Every ship's sailing die is secret. Everyone secretly sends out one role at the same time: a guard protecting your own ship, a pirate raiding someone else's, a smuggler hiding cargo on a rival's ship, customs naming a good to seize, a diplomat guessing who will target them. Then all are revealed at once. Ship what everyone else ships and the price crashes. After 6 to 10 rounds, the richest guild wins.
>
> - Solo vs. bots
> - Open a room and send friends the link; bots fill empty seats
> - Plays in the browser, on phones too — free, no sign-up
> - Interface in Traditional Chinese for now (an English version is not ready yet)
>
> A one-person work in progress (V0.8). I'd love to hear where you got stuck.

> 介面目前只有中文，英文說明一定要寫清楚，避免英文玩家點進來才發現看不懂。

## 4. 各平台的發文草稿

所有平台的共同原則：**用個人口吻、請大家幫忙試玩、問具體的問題**，不要寫成廣告。發文前先讀該版版規，確認可不可以發自己的作品、要用哪個分類。

### PTT（BoardGame 版）

**標題：** 依版規選分類，例如：`[自製] 暗潮商戰：秘密下注的線上航海商戰，求試玩`

**內文：**

```
大家好，我自己做了一款線上桌遊，想請版上的大家幫忙試玩、給意見。

《暗潮商戰》是 4 人的航海商戰，6～10 回合比誰最有錢。
每人經營一座島，決定選哪艘船、裝什麼貨運去黑市賣（五種船各有掉貨表）。
材料可以賣，也可以拿來開船的技能、蓋建築；對局中途暗潮來襲，倉庫少一半。

最核心的機制是「同時秘密下注」：
船的航行骰是秘密的，所有人同時派出角色：
護衛守自己的船、海盜攔別人的船、走私商人在別人船上夾帶私貨、
海關指名查貨、外交官猜誰要針對你。然後一起揭曉。
大家搶同一種貨，價格就崩。

‧ 可以單人對電腦
‧ 可以開房間找朋友，空位由電腦補上
‧ 瀏覽器、手機都能玩，免費、免註冊

網址：https://contrabay.lbdog.uk/?src=ptt

特別想知道：
1. 第一局有沒有看不懂、卡住的地方？
2. 同時揭曉那一刻，有沒有「心理戰」的感覺？
3. 打完會想再玩一局嗎？為什麼？

結算畫面有一鍵回饋，也很歡迎直接推文或站內信。謝謝！
```

### 巴哈姆特

發在「創作大廳」的遊戲創作，或相關哈啦板（先確認板規）。內文可沿用 PTT 版，開頭加一張封面圖或 GIF；巴哈讀者習慣看圖，第一張圖很重要。連結改成 `?src=bahamut`。

### Dcard（桌遊版）

```
【自製】做了一款秘密下注的線上航海商戰，求大家試玩🙏

誰在護航？誰在打劫？你能平安到港嗎？

一個人做了一個多月，終於可以給大家玩了。
4 人的商戰，每回合所有人同時秘密派出角色，
護衛、海盜、走私商人、海關、外交官，揭曉那一刻才知道誰在搞你。

可以單人對電腦，也能開房間揪朋友。
瀏覽器、手機都能玩，免費免註冊👇
https://contrabay.lbdog.uk/?src=dcard

很想知道大家第一局卡在哪裡，留言或在遊戲結算畫面回饋都可以！
```

### Threads

短、搭配影片（第 5 節）。三個版本輪流用：

```
誰在護航？誰在打劫？
你能平安到港嗎？

一個人做的線上航海商戰，所有人同時秘密下注，揭曉那一刻才知道誰在搞你。
瀏覽器免費玩 ⚓
https://contrabay.lbdog.uk/?src=threads
```

```
做了一個月的遊戲終於能玩了。
大家運同一種貨，價格就崩；你押它沉，他押它平安到港。
想找人來試玩，留言告訴我你第一局卡在哪 🙏
（連結）
```

```
開發日誌 #1：上週 N 個人玩，最多人在第 X 回合離開。
我改了 ___，再請大家玩一次看看。
（連結）
```

### Reddit（英文）

> **2026-11-30：英文貼文改看 [`en-posts.md`](en-posts.md)**（Reddit 兩版、itch.io 介紹與開發日誌）。下面這段與第 3 節的舊英文介紹寫「介面只有中文」「Whale」，已過時。

先確認各版規：多數版要求自己作品要標註、限制發文頻率，`r/WebGames` 對標題格式有規定。

**r/WebGames：**

- 標題：`Contrabay: a secret-bidding trading game. who's escorting, who's raiding? (browser, free, Traditional Chinese UI)`
- 內文：用第 3 節英文介紹，連結 `?src=reddit`。

**r/playmygame：**

- 標題：`I made a browser game where everyone secretly bets on the same dice — looking for first-time players' feedback`
- 內文：英文介紹＋具體的三個問題（同 PTT），註明介面是中文。

**r/IndieDev：** 適合用開發過程的角度發，例如「用遊戲自己的 3D 場景做分享封面」「同時揭露的動畫」，附短影片。

### Discord

短訊息＋封面圖：

```
做了一款線上航海商戰：誰在護航？誰在打劫？所有人同時秘密下注，揭曉才知道誰在搞你。
單人對電腦，也能開房揪朋友，瀏覽器免費玩 → https://contrabay.lbdog.uk/?src=discord
```

## 5. 宣傳片、封面與截圖

> **V0.8（2026-11-29）：** 下表與分鏡都是 V0.7.1 的畫面（百分比收益、固定 6 回合）。V0.8 的截圖與封面在 `promo-out/v08/`（`scripts/promo/v08-shots.ts`，清單見 [`update-v08.md`](update-v08.md)）；新宣傳片的分鏡稿在 [`trailer-v08-plan.md`](trailer-v08-plan.md)，確認後才拍。V0.8 部署後，下表的檔案都不要再用。

全部由腳本從實機畫面產生，檔案放在 `promo-out/`（不進版本控制，可隨時重做）。宣傳片是 `TRAILER` 劇本局（`src/v07/tutorial/trailer.ts`），骰值、事件與角色固定，畫面上每個結果都是引擎真的算出來的；分鏡、字幕與配樂在 `scripts/trailer/plan.ts`。

| 檔案 | 規格 | 用在哪裡 |
| --- | --- | --- |
| `trailer-v7.mp4` | 1920×1080、60fps、約 35 秒（V0.7.1，2026-11-08 重拍） | itch.io、Reddit、Discord、YouTube |
| `trailer-tall-v3.mp4` | 1080×1920、手機版介面 | IG 限動、Threads（限動在結尾加連結貼紙，網址用 `?src=ig`） |
| `cover-itch-1260x1000.jpg` | itch.io 封面（630×500 的 2 倍） | itch.io 封面圖 |
| `cover-wide-1920x1080.jpg` | 橫幅 | 開發日誌、YouTube 縮圖、社群貼文配圖 |
| `cover-tall-1080x1920.jpg` | 直立（`part=cover&format=tall`，島嶼在上、標題卡在下） | YouTube Shorts 縮圖（只能用手機 App 上傳）、限動 |
| `en/cover-itch-1260x1000-en.jpg`、`en/cover-wide-1920x1080-en.jpg`、`en/cover-tall-1080x1920-en.jpg` | 英文版封面（`part=cover&lang=en`：CONTRABAY 無中文、英文朱印與英文文案；標題卡寬度在 `TrailerCover.tsx` 依橫／直版設定，太窄會切掉英文朱印）；重拍：`node --experimental-websocket --import tsx scripts/promo/v08-shots.ts --out promo-out/en --only covers-en` | 英文 itch.io 頁、Reddit |
| `en/trailer-v08-en.mp4`、`en/trailer-v08-en-tall.mp4` | 英文版預告片（49.2 秒，1920×1080／1080×1920）：和中文版同一個分鏡，遊戲畫面、字幕、開場卡與結尾卡都是英文，音樂音效不變；結尾 QR 是 `?src=video&lang=en`（`qr-video-en.svg`，`qrencode -l M` 產生，41 格；中文版是 37 格的 `?src=video`）。重拍：`node --experimental-websocket --import tsx scripts/trailer/make.ts --plan v08 --lang en [--format tall] --work <暫存資料夾> --out promo-out/en/<檔名>.mp4`。拍攝時不要同時開著同一個遊戲頁面（瀏覽器窗格、別的分頁都會），會搶運算讓拍攝停住 | 英文 itch.io 頁、Reddit、YouTube |
| `en/shots/*.jpg`（`ship-skill-*`、`menu-table`、`devlog-popup`、`game-*`、`cover-v08-1920x1080-en`） | 英文版 V0.8 截圖與合成封面（介面、機器人名稱、合成封面文案都是英文；主選單截圖左下角的語言切換仍寫「繁體中文」，那是語言名稱本身）。重拍：`node --experimental-websocket --import tsx scripts/promo/v08-shots.ts --out promo-out/en/shots --lang en --only ships,menu,match,cover`（拍的時候別同時開著遊戲頁面） | 英文 itch.io 頁、Reddit |
| `screenshots/01～07` | 1920×1080 | itch.io 截圖（依序：黑市崩價、部署角色、角色揭曉、護航、雷擊、結果畫面、無介面的雷擊） |

**宣傳片分鏡（約 35 秒）：** 暴風雨開場、鏡頭升空看四座島（「4 人的航運貿易 × 心理博弈」）→ 選船（五艘船的手牌，選信天翁號）→ 裝貨 → 黑市崩價 → 秘密派角色 → 暴風雨事件卡 → 所有角色盯上你的船 → 凡德商行的船：骰子、無介面的雷擊蒙太奇、沉沒 → 你的船 4 → 5 → 4 → 3 驚險抵達 → 晴天結尾卡（標題、一句話介紹、QR Code 連到 `?src=video`）。全片的船都是信天翁號。開場只有暴風雨聲，封面音樂從選船起，暴風雨段壓低讓雷聲優先，結尾淡出換勝利號角。

**重做（要先開 `npm run dev`）：**

```bash
node --experimental-websocket --import tsx scripts/trailer/make.ts --work /tmp/trailer --out promo-out/trailer.mp4
node --experimental-websocket --import tsx scripts/trailer/make.ts --format tall --work /tmp/trailer-tall --out promo-out/trailer-tall.mp4
```

封面是開發頁 `/v07.html?dev=trailer&part=cover`（大廳的標題卡，沒有按鈕），截圖是 `part=game` 的劇本局在固定時間點的畫面，都用 `scripts/trailer/capture.ts` 以單格拍下（`--clip 名稱:毫秒-毫秒+17`）。

## 6. 發文節奏與追蹤

1. **第一週：** itch.io 頁＋一個台灣社群（PTT 或巴哈）。發文後隔天看 `/stats`：從哪裡來、第一局在第幾回合離開、評分與留言。
2. **依資料修一輪：** 只修最明顯的卡點。
3. **第二週：** 第二波（Dcard、Threads、Reddit），並把「上週多少人玩、卡在哪、改了什麼」寫成開發日誌，這篇本身就是好內容。
4. **留言要回：** 早期每一個回覆你的人，都比新的曝光更值錢。

## 7. 還沒準備好的

- 外部問卷（<https://forms.gle/ZYxcUvH2yiC6Yysr8>，設計見 [`survey.md`](survey.md)）已發布，連結已填進 `FeedbackBox.tsx` 的 `SURVEY_URLS`（中文版；英文版問卷見 `survey.md`），**要部署後玩家才看得到**；部署前先看 `/stats` 的「目前線上對局」。
- 英文介面沒有；英文平台的轉換率會受影響，先觀察 `?src=reddit` 帶來的人有沒有玩完。
- FB 社團、Dcard、Threads、Reddit 還沒發（第二波，看完 `/stats` 再決定）。巴哈桌遊板（bsn=60537）已在 2026-10-31 發出，見第 8 節。

## 8. 發佈記錄（2026-10-30）

**今天發出去的：** itch.io 頁面、巴哈獨立遊戲板、YouTube、IG 限動、FB 限動。

| 管道 | 做法 | `?src=` |
| --- | --- | --- |
| itch.io | <https://lbdog.itch.io/contrabay>，今天改為公開 | `itch` |
| 巴哈（獨立遊戲板） | bsn=60603、文章 snA=584；子板「綜合討論」、標題框「情報」；沒勾「此為 AI 創作」 | `bahamut-indie` |
| YouTube | 宣傳片；結尾 QR Code 是 `video`，說明欄連結用的標記**未記錄**（請自行補上） | `video`（QR Code） |
| IG 限動、FB 限動 | 兩邊用同一個連結，`/stats` 會合併成一筆 | `ig` |

**itch.io 頁面的實際做法（與第 3 節的建議不同）：**
- 專案類型是 **HTML**，上傳的壓縮檔只有一個 `index.html`（原始碼在 [`itch-launcher/index.html`](itch-launcher/index.html)）：一顆「開始遊戲」按鈕，連到 `https://contrabay.lbdog.uk/?src=itch`，`target="_blank"` 在新分頁開啟。這樣頁面有「Run game」按鈕、可進 itch.io 的「瀏覽器可玩」篩選，遊戲本體仍在自己的網域，線上房間不受影響。嵌入尺寸 640×360。
- 沒有採用「增加外部檔案」：該功能在實測時一直轉圈。**上傳任何檔案前，itch.io 帳號必須先驗證 email**，否則會顯示「Please verify your email address before uploading a file」。
- 介紹最上方放試玩連結，中文在前、英文在後；標籤共 9 個（`bluffing`、`board-game`、`browser`、`chinese`、`low-poly`、`multiplayer`、`pirates`、`singleplayer`、`trading`），類型 Strategy，價錢「沒有付款」。
- 專案網址的 slug 不能以 `-` 或 `_` 開頭或結尾。
- AI 揭露已勾選圖像、聲音、文字、程式。

**巴哈的做法與限制：**
- 發文前帳號要完成**手機認證**（`user.gamer.com.tw/mobile_verify.php`），否則所有板都無法發文。
- 獨立遊戲板（bsn=60603）整頁都是「【情報】【自製遊戲】…」格式的自製遊戲介紹；板規沒有禁止推廣，也沒有要求標示 AI。標題框選「情報」，標題自己加「【自製遊戲】」。
- 桌遊板（bsn=60537）板規較嚴：不得要求 GP／巴幣／推文（第 22 條）、同串每天只能自推一次（第 18 條）、不得重複發文（第 12 條，所以兩個板要改寫成不同版本）、有獎勵或收集個資的問卷要向站方申請（第 23 條）。
- 「此為 AI 創作」勾選框的規定：作品「全部或大部分由 AI 生成」才須勾，勾了會帶「AI 生成」標籤且不開放贊助。遊戲介紹文沒有勾。
- 內文只用一句話說明 AI：「開發過程有使用 AI 工具輔助（程式、部分圖像與音訊）」。

**桌遊板的發文（2026-10-31）：**
- bsn=60537、文章 snA=4425；子板「綜合討論」、標題框「討論」，標題自己加了機制討論的口吻（不放遊戲名），沒勾「此為 AI 創作」；連結用 `?src=bahamut-bg`（與獨立板的 `bahamut-indie` 分開統計）。
- 內文是機制討論版，跟獨立板的遊戲介紹不重複（第 12 條）：最上面一行超連結，接封面圖與 GIF，再寫機制與三個問題。
- **單張圖片上限 600KB**：宣傳片剪的 GIF 要壓到 440 寬、7fps、約 6 秒才進得去（4.7MB 會被拒絕）。
- **列表縮圖取文章第一張靜態圖**：第一張如果是 GIF，列表會用預設縮圖；所以封面 JPG（`promo-out/bahamut-cover.jpg`，1600 寬、約 146KB）放第一張，GIF 排第二。
- 用 Chrome 上傳圖片時，要先開「插入圖片」視窗再找 file input；視窗開多次會累積重複的 input，傳不進去時重新載入頁面再做一次。
- 編輯文章在主文右下角「⋮」選單的「編輯文章」。

**之後：** 發完隔天看 `/stats` 的「從哪裡來」（`itch`、`bahamut-indie`、`bahamut-bg`、`video`、`ig`）、第一局在第幾回合離開、評分與留言，再決定修什麼與第二波發哪裡。

## 9. V0.7.1 改版公告（2026-11-08）

介紹貼文（本文件第 3～4 節、[`fb-posts.md`](fb-posts.md)、[`youtube.md`](youtube.md)）已改寫成 V0.7.1 的說法（五艘船、海關與外交官、固定 4 人）。**已發過文的平台**（巴哈獨立板與桌遊板、itch.io、YouTube、IG／FB 限動）改發改版公告，草稿與新圖片素材在 [`update-v071.md`](update-v071.md)；新圖（含選船、骰值表、裝貨、出航的遊戲畫面，全是新島基）在 `promo-out/v071/`；第 5 節表格裡 10 月的封面與截圖是 V0.7 的畫面，已過時。**線上版部署 V0.7.1 之前都不要發**（部署與規則書的待辦見該文件開頭）。

## 10. V0.7.1 改版的巴哈更新記錄（2026-11-08）

V0.7.1 上線後，兩篇舊文章都改成 V0.7.1 的說法，改版內容放在樓下回覆。

| 板 | 文章 | 主文做了什麼 | 樓下回覆 |
| --- | --- | --- | --- |
| 獨立遊戲板（bsn=60603） | snA=584 | 標題改為「…4 人航海商戰｜瀏覽器免費玩」（維持玩法介紹，沒放「改版」）；第一行超連結；3 張圖（封面當縮圖、選船、選角）；內文改 4 人、先選船、新角色 | 2 樓：改版公告（五艘船、事件先公開、海關與外交官、島與畫面），2 張圖（孤注號骰值表、抵達畫面） |
| 桌遊板（bsn=60537） | snA=4425 | 標題不動；3 張圖（封面當縮圖、孤注號骰值表、選角）；內文改 4 人、先選船、新角色清單 | 4 樓：回應玩家「希望風險放在選擇上，而不是骰子上」的意見（不點名），五艘船、三個延續討論的問題，2 張圖（選船、裝貨） |

- 連結標記沿用 `bahamut-indie`、`bahamut-bg`，發完看 `/stats` 的「從哪裡來」。
- 桌遊板規則第 12、18 條：兩邊的回覆文字刻意不同、同串自推一天一次。

**用內建瀏覽器操作巴哈的心得（要自動化時用）：**
- 編輯文章的網址：`post1.php?bsn=…&sn=<樓主的 post 編號>&type=3&snA=…`；回覆文章：`post1.php?bsn=…&snA=…&type=2`。從文章頁用 `Forum.Common.post(2, …)` 進回覆會跳「選擇發文編輯器」並可能進新版編輯器，直接開上面的舊版網址比較穩。
- 舊版編輯器的內文在 `iframe#editor` 的 `contentDocument.body`，可以直接寫 `innerHTML`；「插入圖片」掛在 `onmousedown`，JS 的 `click()` 沒用，要呼叫 `Forum.Editor.insertImage()`。
- 內建瀏覽器沒有上傳檔案的功能：在本機起一個帶 CORS 的靜態伺服器（`127.0.0.1`），讓頁面 `fetch` 圖片再用 `DataTransfer` 塞進上傳視窗的 `input[type=file][multiple]`，等「插入圖片」按鈕可按再點。
- 列表縮圖看輪播目前那張：`Forum.Post.setupThumbnail()` 會把目前選中的圖寫成縮圖；改圖後要先 `slick('slickGoTo', index)` 切到想要的那張再呼叫它。
- 發佈是 `Forum.Post.post()`，再按確認框的「確定」。畫面座標在內建瀏覽器的窄視窗會跳動，一律用 DOM 找按鈕，不要點座標。
- 壓圖：單張上限 600KB，`sips -s formatOptions 80 -Z 1600` 約 120～290KB。

### 數據基準（2026-11-08 傍晚，改版前後的比較用）

用 wrangler 直接查正式資料庫 `contrabay-analytics`（`/stats` 的同一份資料，管理密碼不在手上）。V0.7.1 在 2026-11-08 17:25 左右部署。

- **來源（去重人數，全期間）：** `fb-indie` 21、舊網址 `workers.dev` 15、`bahamut-bg` 9、`yt` 3、`bahamut-indie` 3、`itch` 2、`ig` 1、`video` 1。巴哈兩篇的更新是部署後才發的，帶來的人要明天以後才看得出來。
- **每日訪客：** 11-01 是高峰（31，FB 社團那波），之後每天個位數；11-08 只有 3，其中包含自己部署後的檢查，**自己的瀏覽器也會算進統計**。
- **開局與打完（單人）：** 部署前 10-31 一天 21 局全打完；之後每天 1～5 局。
- **回合漏斗（全期間 round_end）：** 第 1 回合 34、第 2 回合 33、第 3～6 回合各 30，開局後打完整局的比例高，掉人主要在前 1～2 回合。
- **離開位置（部署前，match_quit）：** 投資階段 6 次（第 1 回合 3、第 3 回合 1、線上第 1 回合 2）、部署角色 3 次、結算 2 次。部署後 2 次，都在投資階段（第 1、2 回合）。改版前 `phase` 只記到 `invest`，分不出選船與裝貨；**之後的紀錄已拆成 `invest-ship`、`invest-cargo`**（2026-11-08 加上，部署後生效），`/stats` 多了一張「中途離開時的階段」卡片。樣本目前太少（個位數），只能當線索。
- **回饋：** 3 則（👍 2、👎 1：「商品囤貨的時機不太直觀」）。
- **錯誤：** 最多的是 WebGL 無法建立（11 次，2 個瀏覽器，舊裝置）；另有 3 次是改版後舊分頁載不到新版的程式檔（`Failed to fetch dynamically imported module`），重新整理即可，屬部署的正常副作用。
- **`devlog_open`（開發日誌）：** 部署後尚無人打開。

**下次要看：** 部署後一週，看 `bahamut-indie`、`bahamut-bg`、`fb-*` 的人數，以及離開位置裡投資階段的比例有沒有變；選船與裝貨的離開已能分開看（`/stats` 的「中途離開時的階段」）；改版前的 `invest` 是舊紀錄，不要和新的混著比。

## 11. V0.8 改版（2026-11-29 準備中）

介紹貼文（本文件第 1、3、4 節、[`fb-posts.md`](fb-posts.md)、[`youtube.md`](youtube.md)）已改寫成 V0.8 的說法（件數制、材料行動、暗潮、6～10 回合）。已發過文的平台改發改版公告，草稿在 [`update-v08.md`](update-v08.md)。**V0.8 部署前都不要發**；部署前依凍結的數字再對一次文案。單人一局的時間部署後用 `/stats` 重新量，量到之前文案不寫分鐘數。

## 12. V0.8 的巴哈更新記錄（2026-11-29）

V0.8 已部署（協定版本 9）。獨立遊戲板（bsn=60603、snA=584）與桌遊板（bsn=60537、snA=4425）都更新了；桌遊板 7 樓是機制討論版（長線投資、三個問題，2 張圖，連結 `?src=bahamut-bg`）。6 樓有玩家玩了兩場新版的回饋，尚未回覆。

- 3 樓：改版公告（件數制、材料技能與建築、暗潮），2 張圖（`game-voyage-crates`、`game-material`）；連結用 `?src=bahamut-indie-v08`。
- 1 樓（樓主，sn=931）：內文改成 V0.8 的說法（6～10 回合、件數制、材料、暗潮；刪掉「一局約 10 分鐘」），圖換成 `cover-v08`（縮圖）、`ship-skill-gambler`、`game-tide-incoming`，結尾新增「改版日記」（V0.8／V0.7.1／V0.7／V0.6 以前，各寫起因與重點）。標題沒動。
- Google 問卷第 6 題加了三個選項，見 [`survey.md`](survey.md)。
- 用 Claude in Chrome 操作時，圖片可以直接用 `file_upload` 傳進「插入圖片」視窗的 `input[type=file][multiple]`，上傳完會自動插入編輯器（比內建瀏覽器的做法簡單）。

**2026-11-29 Threads（@caodewei_0321）：** 兩則串文。主貼文是短文案加 `trailer-v08-small.mp4`（8.5 MB 壓縮版），第二則是試玩連結（`?src=threads`）加三張圖（`game-voyage-crates`、`game-material-skill`、`game-tide-incoming`）；連結放第二則不放主貼文。素材整理在 `promo-out/threads-v08/`。用 Chrome 擴充功能操作：開新串文後用 `type` 輸入文字，再用 `file_upload` 傳到各則的 file input；影片會「發佈中」一陣子，期間不要離開頁面。

## 13. Dcard 桌遊板（2026-11-30 已發）

貼文：<https://www.dcard.tw/f/board_game/p/262521718>。看板網址是 `f/board_game`（不是 `boardgame`）；發文從看板頁右上「＋」選「文章」，網址是 `new-post?type=classic&forumAlias=board_game`。

- **板規**：第 3 條禁止「以桌遊名義行推銷之實」、第 5 條禁止未經板主同意的商業廣告。但板上有 `#推廣` 的先例仍存活：《幹話王》App 版（2025-12，3 讚 6 留言，有人試玩給回饋）、原創桌遊 THE KING、策略桌遊揪團網站、《用電腦玩桌遊》（2021，21 讚）。做法一致：標題 `#推廣`、說明自己做的、免費無廣告、請求回饋，連結放 B1。
- **實際發的**：標題「#推廣 我做了一款 4 人線上航海商戰桌遊，瀏覽器免費玩，想請大家試玩給回饋」，內文講玩法（掉箱貨、同時秘密派角色、材料變強與暗潮）、註明使用 AI 工具輔助、三個問題；話題「推廣」「桌遊」；用「產品經理」卡稱（帳號當時預設）。B1 是試玩連結，標記 `?src=dcard`。沒放圖。
- **操作**：用 `type` 輸入標題和內文；版面會因標題換行位移，輸入內文前先截圖找位置。留言要先點出 B1 編輯框內的文字區再輸入。
- 若被板主移除，改走「先站內信問板主」。

## 14. 英文化的部署前檢查（2026-11-30）

這批改動（語言切換、英文介面與教學、`?lang=en`、英文問卷、補位電腦英文名、新 icon）**只動了前端**：自 `0416c3c`（V0.8 上線）以來 `server/`、`src/v07/online/`、`src/v07/game/`、`wrangler.jsonc` 都沒有變，協定版本仍是 9，舊分頁與新版可以並存（沒有重新整理的分頁載不到新的程式檔時會出現 `Failed to fetch dynamically imported module`，重新整理即可，屬部署的正常副作用）。

已確認：`npm run build`（含三套型別檢查）通過；完整測試 2,111 個全綠（引擎模擬測試在機器忙時會逾時，單獨循序重跑 138 個全過）；用建置版（`vite preview`）開 `?lang=en` 看標題、選單、icon 都對，主控台沒有錯誤。

部署：`npm run deploy`（build + wrangler deploy）。**先看 `/stats` 最上面的「目前線上對局」，有人在打就等**。部署後：開 <https://contrabay.lbdog.uk/?lang=en> 與不帶參數的網址各看一次，硬重新整理。

已知缺口（沒有擋部署）：
- 連結預覽（Reddit、itch、Discord 的卡片）讀的是靜態 `index.html`。**2026-11-30 已接上**：`server/preview.ts` 讓 Worker 在 `/`（`wrangler.jsonc` 的 `run_worker_first` 加了 `"/"`，`assets.binding` 是 `ASSETS`）依 `?lang=en` 把標題、說明、`og:*` 與 `og:image`（`og-card-en.jpg`）改成英文；不帶參數或 `?lang=zh` 仍是中文。改首頁的預覽標籤時兩種語言都要看（`tests/server/preview.test.ts`）。
- 分析事件還沒記語言，`/stats` 看不出英文玩家有多少。要記要先在 `src/analytics/events.ts` 的白名單加欄位。
- 語言檔進了 `labels` 這個 chunk（約 234 kB，gzip 74 kB），兩種語言一起載入；之後想省可以依語言拆分。

**2026-11-30 已部署**（Worker 版本 `c870b146`，`contrabay.lbdog.uk`）：語言切換、英文介面與教學與開發日誌、`?lang=en`、英文問卷、補位電腦英文名、新 icon。部署後用 `curl` 確認首頁送出的主程式檔和建置的一致、`favicon-32.png` 與 `og-card-en.jpg` 都是 200；用瀏覽器開正式站 `?lang=en` 看選單是英文、主控台沒有錯誤，按「繁體中文」後重新載入成中文、網址的 `?lang=` 被清掉。沒有測線上房間（要 Turnstile）。接下來：連結預覽接英文卡、分析記語言（見上一段「已知缺口」）。

**2026-11-30 第二次部署**（Worker 版本 `040afc45`）：英文連結預覽（`server/preview.ts`）。用 `curl` 以 Discordbot 的身分抓 `https://contrabay.lbdog.uk/?lang=en&src=reddit`：`og:title`、`og:description`、`og:image`（`og-card-en.jpg`）、`og:locale`、`og:url`、`<title>`、`<html lang>` 都是英文；`/` 與 `/?lang=zh` 仍是中文；`og-card-en.jpg`、`og-card.jpg`、`favicon-32.png`、`/v07.html` 都 200，`/api/nope` 404，舊的 workers.dev 網址也 200。瀏覽器開正式站 `?lang=en` 選單是英文、主控台沒有錯誤。**沒有用 Facebook／Discord 的除錯工具看實際縮圖**：Facebook 有快取，貼新連結前可到 <https://developers.facebook.com/tools/debug/> 重新抓取。

**2026-11-30 第三次部署**（Worker 版本 `dc5f789f`）：分語言的統計。順序是先對正式資料庫套用 `0002_lang.sql`（`wrangler d1 migrations apply contrabay-analytics --remote`），確認沒有進行中的線上對局（直接查資料庫：開局未結束的線上對局 0 局、最近 10 分鐘沒有任何事件）後才部署。部署後送兩筆測試事件到正式站：帶 `lang: "en"` 的存成 `en`，不帶的存成空值（舊版瀏覽器），之後已把這兩筆測試資料刪掉（查詢確認剩 0 筆）。`/stats` 頁 200、`/api/stats` 沒帶密碼回 403。**沒有看過 `/stats` 的畫面**（要管理密碼）：請登入看頂端的語言篩選與「各語言」表；表一開始會是「繁體中文」一列加零星的英文，因為舊事件都算中文。

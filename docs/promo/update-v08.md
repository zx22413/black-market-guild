# 暗潮商戰｜V0.8 改版公告貼文（2026-11-29 草稿）

**狀態：** 推廣用的草稿，**不是規則來源**。玩法描述以 [`../game-design.md`](../game-design.md)（V0.8）為準；V0.7.1 與 V0.8 的差異整理在 [`../changelog.md`](../changelog.md)，遊戲內的版本公告是大廳的「開發日誌」（`src/ui-v07/devlog/entries.ts` 的 V0.8 條目）。尚未發過文的平台用 [`launch-kit.md`](launch-kit.md) 與 [`fb-posts.md`](fb-posts.md) 的介紹貼文。上一版的公告是 [`update-v071.md`](update-v071.md)。

## 發文前（務必先做）

- **V0.8 還沒部署**（正式站仍是 2026-11-08 的 V0.7.1，協定版本 7）。順序是：自己試玩、凍結這一版的數字 → 部署 → 確認線上大廳顯示 V0.8、開發日誌與規則書的「建築」「暗潮」章都在 → 發公告。**部署前一篇都不要發。**
- **部署前再對一次數字。** 這份草稿寫的是 2026-11-29 的 `game-design.md`：掉貨表、船費、商行 70 G、建築與技能的價格。規則這幾天還在動，凍結後逐條對過再發；開發日誌的日期（現在寫 2026-11-23）改成部署當天。
- 連結沿用各平台原本的 `?src=`（巴哈獨立板 `bahamut-indie`、巴哈桌遊板 `bahamut-bg`、itch `itch`、YouTube `yt`、限動 `ig`、FB 社團 `fb-…`）；想單獨看這次公告的成效，就加後綴，例如 `bahamut-indie-v08`。
- 舊玩家最在意的會是：**一局不再固定 6 回合、骰子結果改成掉幾箱貨、材料可以拿來開技能和蓋建築**。公告第一段就講。
- 數字一律寫「之後依試玩再調」，不要寫成定案平衡。
- 巴哈桌遊板第 12 條：同一內容不得重複發文，桌遊板與獨立板要寫成不同版本；第 18 條同串每天只能自推一次。

## 素材（`promo-out/v08/`，不進版本控制，可重做）

截圖由 `scripts/promo/v08-shots.ts` 從實機畫面拍下（真實的一局，不造假）。檔名與內容以腳本跑完後的清單為準，見本文件最後的「素材清單」。`promo-out/v071/`、`trailer-v7.mp4`、`trailer-tall-v3.mp4` 都是 V0.7.1 的畫面（百分比收益、固定 6 回合），**V0.8 部署後不要再用**。

配圖原則：公告主圖用 `cover-v08-1920x1080.jpg`（巴哈列表縮圖取第一張靜態圖）；機制討論（桌遊板）多放遊戲畫面：掉貨結果、材料行動、暗潮將至。

## 一、巴哈姆特・獨立遊戲板（公告）

在原文章（snA=584）下回覆一則，讓追蹤的人收到通知；主文的玩法介紹改成 V0.8 的說法（見 [`launch-kit.md`](launch-kit.md) 第 3 節）。另開新文章的話，標題框用「情報」。

**標題（另開新文時）：** `【自製遊戲】《暗潮商戰》V0.8 改版：掉貨看得見、材料能變強、中途暗潮來襲`

```
上一版之後又收到一輪很仔細的回饋，整理起來是三件事：
骰完不知道自己算好還是壞、一局太短來不及經營、材料除了賣掉沒別的用。
V0.8 就是照這三件事改的。

【骰子決定掉幾箱貨】
船上每件貨是一箱。骰出來的點數直接告訴你：沉了、掉兩箱、掉一箱，還是全部到港。
信天翁號骰 1 才沉，骰 6 全到；孤注號骰 5、6 才到港，到了賣 1.5 倍、2.5 倍，船費降到 50 G。
掉的是船上最便宜的貨，掉進海裡的不算到港量，所以不會把價格壓下去。

【材料可以拿來變強】
每回合投資時可以做一件事：
用 2 鐵礦開啟一種船的技能（最多開兩種），或用 2 木材 1 鐵礦蓋一棟建築（一局一棟）。
開了技能的船會換上新的樣子，例如孤注號可以加注，只有骰 6 才到港，到了賣 4 倍。
三棟建築各擋一種倒楣事：修船廠少掉貨、軍械庫船上有軍火時 +1、商行收購賣不掉的剩貨。

【每一局中途，暗潮來襲】
一局改成 6～10 回合。開局就公開兩種可能的暗潮，第 3～5 回合會翻出「暗潮將至」：
這時才揭曉是哪一種，大家倉庫裡的貨都少一半。
之後每回合都受暗潮影響：風暴潮多掉貨、海盜潮到港也會被搶、查緝潮連軍火都會被扣、崩盤潮跌價加倍。
修船廠擋得住風暴潮、商行擋得住崩盤潮，建築一局只能蓋一棟，要不要先蓋就看你猜哪一種。
最後一回合是「最後的大市集」：每種貨需求 +1、不跌價、每艘船擲兩顆骰取高的。

還有，軍火運太多會被查扣，燈塔島、自由港、走私港的特色也調過了。
新手教學、規則書都照新規則重寫，大廳的「開發日誌」有完整的改版內容。

數字都還是第一輪，等更多人玩過再調。想請大家玩一兩局告訴我：
1. 骰完之後，一眼看得出這趟賺還是賠嗎？
2. 你會把材料拿去開技能、蓋建築，還是直接賣掉？為什麼？
3. 暗潮揭曉那一刻，你押對了嗎？

試玩：https://contrabay.lbdog.uk/?src=bahamut-indie
```

圖：第一張 `cover-v08-1920x1080.jpg`，之後依序 `game-voyage-crates.jpg`、`game-material.jpg`、`game-tide-incoming.jpg`（單張上限 600KB，先用 `sips -s formatOptions 80 -Z 1600` 壓）。

## 二、巴哈姆特・桌遊板（機制討論版）

在原文章（snA=4425）下回覆，不放遊戲名，只留連結。上次 4 樓談的是「風險放在選擇上」，這次延續到「怎麼讓長線規劃有意義」，回應同一位玩家的意見（不點名）。

```
上次討論之後又改了一版，這次想聊的是「長線投資」。

先前收到的意見是：每回合都是看當下判斷，長線投資風險太大，也看不出投資的回饋。
我這次做了三個改動，想聽聽大家覺得有沒有打到點上：

一、骰子結果改成「掉幾箱貨」
原本骰值對應的是收益百分比，玩家要自己換算。現在每件貨是一箱，骰完直接看到沉、掉兩箱、掉一箱或全到。
掉的是最便宜的貨，掉進海裡的不算到港量。

二、材料可以賣，也可以投資
每回合最多做一件材料的事：開一種船的技能（2 鐵礦），或蓋一棟建築（2 木材 1 鐵礦，一局一棟）。
技能會改變船的玩法，例如孤注號加注：只有骰 6 才到港，到了賣 4 倍。
建築是防倒楣事的，修船廠、軍械庫、商行各擋一種。
材料賣掉就有現金，留著才能做這些，我想看大家會怎麼選。

三、中途換環境：暗潮
一局改成 6～10 回合，第 3～5 回合翻出「暗潮將至」，倉庫裡的貨少一半，之後每回合都多一種固定的危險（多掉貨、到港被搶、軍火被扣、跌價加倍）。
兩種候選暗潮一開局就公開，建築各擋一種：早蓋可能押對，晚蓋看得清楚但剩下的回合少。

想請教：
1. 「早蓋押對、晚蓋看清」這種押注，算得上長線規劃嗎？還是只是另一種賭？
2. 局長 6～10 回合不固定，會不會讓最後幾回合的計算變得不好玩？
3. 你覺得一回合只能做一件材料的事，限制太緊還是剛好？

4 人、瀏覽器免費玩，有新手教學：
https://contrabay.lbdog.uk/?src=bahamut-bg
```

圖：`game-voyage-crates.jpg`、`game-material.jpg`（機制討論，遊戲畫面比海報重要）。

## 三、YouTube

V0.8 部署後，舊宣傳片（`trailer-v7.mp4`，V0.7.1）就過時了。新宣傳片拍好之前，說明欄第一行與置頂留言先補一句版本說明；新片上傳後換掉。

置頂留言：

```
【改版公告】影片拍的是 V0.7.1。V0.8 把骰子結果改成「掉幾箱貨」，材料可以拿來開船的技能、蓋建築，每局中途還會翻出「暗潮將至」，之後每回合都多一種危險。完整更新內容在遊戲大廳的「開發日誌」。
試玩：https://contrabay.lbdog.uk/?src=yt
```

社群貼文（配 `cover-v08-1920x1080.jpg`）：

```
《暗潮商戰》V0.8 改版
骰子直接告訴你掉幾箱貨，材料可以開技能、蓋建築。第 3～5 回合暗潮來襲，倉庫少一半。
瀏覽器免費玩，有新手教學 → https://contrabay.lbdog.uk/?src=yt
```

## 四、IG／FB 限動

兩邊用同一個連結（`?src=ig`）。配 `cover-tall-1080x1920.jpg` 或 `game-tide-incoming.jpg`。

```
V0.8 上線了。
第 3～5 回合會翻出暗潮將至，大家的倉庫少一半。
```

連結貼紙：`https://contrabay.lbdog.uk/?src=ig`。

## 五、FB 社團

沿用 [`fb-posts.md`](fb-posts.md) 發過的社團，在原貼文留言或另發一篇（看社團規定）；內文用第一節的版本，刪掉最後的三個問題、改成一句「想聽聽你第一局押了哪種暗潮」。連結用原本的 `fb-…` 標記。

## 六、itch.io 開發日誌（Devlog）

標題：`V0.8：暗潮來襲`。中文用第一節的內容，英文版如下，中文在前、英文在後。

```
V0.8 is out. It came from your feedback: the dice were hard to read, matches were too short to plan in, and materials were only good for selling.

LOST CRATES INSTEAD OF PERCENTAGES
Every good on a ship is a crate. The die now tells you straight away: she sank, lost two crates, lost one, or all of them made port. The cheapest crates go overboard first, and crates lost at sea don't count towards what reached the market.
The Gambler only makes port on a 5 or 6 (sold at x1.5 and x2.5) and now costs 50 G.

MATERIALS: SELL THEM OR GROW
Once a round, while investing, you may spend 2 iron to unlock a ship's skill (two ship types at most), or 2 wood and 1 iron to build one building (one per match).
Skills change how you take risks: the Gambler can go all in (only a 6 makes port, sold at x4). Unlocked ships get a new look.
Buildings guard against one kind of bad luck each: the Dock Works loses fewer crates, the Armoury gives +1 to a ship carrying arms, the Trading House buys a leftover crate.

THE UNDERTOW
A match now lasts 6 to 10 rounds. Two possible undertows are shown at the start. Somewhere in rounds 3-5 the "Undertow Rising" card turns up: it reveals which one it is and every warehouse loses half its goods. From then on it hits every round: storms sink more crates, pirates rob ships that make port, customs seize arms, or prices crash twice as hard. The last round is the Grand Bazaar: demand +1, no price drops, every ship rolls two dice and keeps the higher.

ALSO
Arms beyond the demand are seized; the Lighthouse, the Free Port and the Smugglers' Port were reworked; the tutorial and rulebook were rewritten.

Numbers are a first pass and will move as more people play. The interface is Traditional Chinese for now.

Play: https://contrabay.lbdog.uk/?src=itch
```

> 英文的島名、建築名、暗潮名目前只用在這篇，遊戲裡沒有英文介面；之後做英文版時再統一。

## 七、宣傳片

V0.8 的新宣傳片：`promo-out/v08/trailer-v08.mp4`（橫式）、`trailer-v08-tall.mp4`（直式），分鏡與重拍方式在 [`trailer-v08-plan.md`](trailer-v08-plan.md)。上傳後換掉 YouTube 置頂留言裡「影片拍的是 V0.7.1」那句。

## 素材清單

2026-11-29 用 seed 18 跑一局真實的 V0.8 對局拍下（候選暗潮：風暴潮／海盜潮；第 3 回合翻出暗潮將至，揭曉海盜潮；第 6 回合最後的大市集）。重拍（先開 dev server，約 15 分鐘）：

```bash
node --experimental-websocket --import tsx scripts/promo/v08-shots.ts --out promo-out/v08 --base http://localhost:5173
```

可加 `--seed N`、`--only ships,menu,covers,match,cover`、`--burst <dir>`（每 2.5 秒多存一張，找替代畫面用）。

| 檔名 | 內容 | 建議用途 |
| --- | --- | --- |
| `cover-v08-1920x1080.jpg` | 標題「V0.8 暗潮來襲」＋四格：船技能、建築、件數制、暗潮將至 | 公告主圖、YouTube 社群貼文 |
| `cover-wide-1920x1080.jpg`、`cover-itch-1260x1000.jpg`、`cover-tall-1080x1920.jpg`、`og-card.jpg` | 商店封面與分享卡（做法同 V0.7.1） | itch 封面、限動、連結預覽 |
| `ship-skill-{gambler,freighter,hidden,breaker}.jpg` | 開了技能的船，停泊側面 | 介紹船技能 |
| `ship-skill-standard.jpg` | 開了技能的信天翁號，¾ 近景 | 同上 |
| `game-tide-candidates.jpg`、`-2` | 第 1 回合，左上「暗潮候選 風暴潮／海盜潮」；`-2` 疊在選船畫面，船卡有「可開啟」 | 解釋「開局就公開兩種暗潮」 |
| `game-material-skill.jpg` | 開海嘯號技能「巨浪」：船換樣子、鐵礦 −2 | 材料行動（技能） |
| `game-material.jpg` | 裝貨步驟打開「蓋建築」面板（三棟、價格、各擋哪種暗潮） | 材料行動（建築）、桌遊板 |
| `game-building.jpg`、`game-building-panel.jpg` | 修船廠蓋在自己的島上 | 建築看得到 |
| `game-voyage-crates.jpg` | 海嘯號骰 2 抵達，標籤「掉 1 箱」 | 件數制（主圖） |
| `game-voyage-crates-2.jpg` | 你的信天翁號骰 2，島上標「修船廠：少掉 1 箱」 | 建築發揮作用 |
| `game-voyage-crates-3.jpg`、`-4` | 骰 3 掉 2 箱；骰 5 掉 1 箱 | 件數制備用 |
| `game-voyage-drop.jpg`、`-2`、`-3` | 貨箱從船上落海，旁邊是骰子卡 | 掉貨的動態感 |
| `game-voyage-sunk.jpg` | 你的海嘯號最終值 1，沉沒＋漩渦，海盜標「劫得」 | 風險 |
| `game-inspection.jpg`、`game-inspection-receipt.jpg` | 軍火被查緝：「查扣 2 箱」；帳單「查扣軍火 2 箱，少賺 400 G」 | 軍火查扣 |
| `game-tide-incoming.jpg`、`-1` | 暗潮將至翻成海盜潮（風暴潮變灰），寫著倉庫減半與海盜伏擊預告 | 暗潮（主圖）、限動 |
| `game-tide-sweep.jpg`、`-2` | 第 4 回合開場，暗潮掃過礦山島：「鐵礦 2→1、軍火 2→1」 | 倉庫減半 |
| `game-boss-card.jpg` | 暗潮面事件牌「海盜伏擊」 | 暗潮後的事件 |
| `game-final-market.jpg` | 「最後的大市集」回合卡 | 終局 |
| `game-result.jpg` | 結算卡：霧港商團 3903 G 獲勝，你第 4 名 1665 G | 結算畫面 |
| `menu-table.jpg` | 主選單與桌面 | 一般介紹 |
| `devlog-popup.jpg` | 大廳開發日誌打開 V0.8 條目 | 「完整更新在開發日誌」 |

比較弱、之後可以補拍的：

- `game-tide-sweep`：這局只有礦山島的貨夠多，所以畫面上只有一圈、兩個損失標籤。換 seed 或用劇本局才拍得到「每座島都被掃」。
- `ship-skill-breaker`（海嘯號）：它和信天翁號共用泊位，右邊會露出另一艘船的船尾。要乾淨的話，預覽頁要加「只畫一艘船」的參數。
- `ship-skill-standard` 的角度跟著環繞鏡頭走，每次重拍可能不一樣；要固定得替 `view=close` 加角度參數。

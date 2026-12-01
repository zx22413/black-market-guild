# 暗潮商戰（Contrabay）

![暗潮商戰的 3D 桌面：船駛進黑市所在的巴扎港](docs/retrospective/img/hero.jpg)

四人的航運、黑市交易與心理博弈策略遊戲。網頁打開就能玩，人不夠由 Bot 補位，有中文和英文介面。

- **直接玩**：<https://contrabay.lbdog.uk>（英文版：<https://contrabay.lbdog.uk/?lang=en>）
- **設計過程（作品集）**：<https://lbdog.uk/contrabay>
- **完整回顧**：[`docs/retrospective/2026-12-contrabay-retrospective.md`](docs/retrospective/2026-12-contrabay-retrospective.md)

舊名《黑市商會》（Black Market Guild），repo 與程式碼識別字仍沿用 `black-market-guild`。

## 怎麼玩

每名玩家經營一座有特色的島，島上生產木材、鐵礦、香料、軍火。每回合：

1. 翻開這回合的航海事件和需求卡，大家都看得到。
2. 秘密決定開哪艘船、裝什麼貨，也可以用材料開船的技能或蓋一棟建築。
3. 秘密派出角色：護衛、海盜、走私商人、海關或外交官，去保護自己的船，或找別人的船麻煩。
4. 擲骰決定每艘船平安抵達、掉了幾箱，還是整艘沉掉。
5. 貨運到中央的巴扎港黑市賣錢。價格看到港量：大家都運同一種貨，價格就會崩。

一局 6～10 回合，由事件牌庫決定。中途「暗潮」來襲，這局的危險會變成特定的一種。最後一回合結束時，現金最多的人獲勝。

完整規則在 [`docs/game-design.md`](docs/game-design.md)（V0.8），這是 gameplay 唯一的規則來源。

## 專案狀態

- **V0.8 上線中**，正式站 <https://contrabay.lbdog.uk>（Cloudflare Worker，線上房間協定版本 9）。
- 單機對 Bot、同機輪流、線上房間都能玩；任何人都能開房，朋友用連結加入，斷線會由 Bot 託管、回來可以接回。
- 2026-12 開始收尾成 1.0：功能凍結，只修 bug。收尾清單在 [`docs/retrospective/2026-12-contrabay-1.0-outline.md`](docs/retrospective/2026-12-contrabay-1.0-outline.md) 第 8 節。

一個人帶著 AI 做的，66 天從第一行到 V0.8 上線：

| | |
| --- | --- |
| 規則版本 | V0.1～V0.5 → V0.6 → V0.7 → V0.7.1 → V0.8 |
| Bot 平衡模擬報告 | 52 份（[`docs/simulations/`](docs/simulations/)） |
| 自製 3D 模型 | 68 個（Blender） |
| 技術 | TypeScript、React、three.js（React Three Fiber）、Vite、Vitest、Cloudflare Workers ＋ Durable Objects、D1 |

## 開發

需求：Node.js 20.19 以上。

```bash
npm install
npm run dev        # 啟動開發伺服器
npm test           # 執行測試
npm run test:coverage  # 執行測試並檢查覆蓋率（門檻 80%）
npm run typecheck  # 型別檢查（含規則引擎的純度檢查）
npm run build      # 型別檢查並建置
npm run simulate -- --matches 2000 --players 4  # 策略 Bot 批量模擬（預設 V0.8），印出平衡報表
npm run simulate -- --summary --set roles.pirate.loot=200  # 覆寫規則數值試算平衡方案
npm run server:dev     # 本機模擬線上房間（先 npm run build；port 8787）
npm run online:smoke   # 對本機房間跑一局無頭連線測試
```

開發時 `npm run dev` 後開啟 `http://localhost:5173/` 即正式介面；`/v07.html?dev=beat3d`、`?dev=skin-lab` 等是開發用預覽頁。部署（`npm run deploy`）會中斷進行中的線上對局，部署前先看 `/stats` 最上面的「目前線上對局」；部署也需要本機的 `public/audio/licensed/`（不進版本控制）。

## 文件

- [`docs/game-design.md`](docs/game-design.md)：V0.8 完整規則，唯一的 gameplay 規則來源。
- [`docs/changelog.md`](docs/changelog.md)：V0.1～V0.8 的設計沿革，以及否決或延後的方案。
- [`docs/retrospective/`](docs/retrospective/)：1.0 回顧與收尾清單。
- [`docs/open-questions.md`](docs/open-questions.md)：待驗證、待確認的清單，不是規則來源。
- [`docs/architecture.md`](docs/architecture.md)：程式分層、座位與 Controller、對局模式的驅動方式。
- [`docs/ui/`](docs/ui/)、[`docs/art/`](docs/art/)：介面風格、文案寫法、3D 模型風格與設計稿。
- 各模組說明：[`src/v07`](src/v07/README.md)（現行規則引擎、Bot、連線）、[`src/ui-v07`](src/ui-v07/README.md)（現行介面）。`src/game`、`src/ui` 是封存的 V0.6，只留作對照。
- [`AGENTS.md`](AGENTS.md)、[`CLAUDE.md`](CLAUDE.md)：給 AI Agent 的開發規則。

## 開發原則

先做能獨立測試與模擬的純規則引擎，再接介面。這樣遊戲設計可以靠 Bot 模擬驗證平衡，不受介面影響；同一個 seed 一定打出同一局，方便除錯和重播。

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 專案現況

《暗潮商戰》（Contrabay；舊名《黑市商會》／Black Market Guild，repo 與程式碼識別字仍沿用 `black-market-guild`）是固定 4 人（真人或 Bot 補位；2、3 人局已確定不做）的商業、航運與心理博弈策略遊戲。技術棧為 **TypeScript + Vite（web）**，測試用 **Vitest**；規則引擎依 [`docs/implementation-plan.md`](docs/implementation-plan.md) 的里程碑開發中，進度記錄在該文件。日後桌面／Steam 以 Electron 或 Tauri 打包、手機以 Capacitor 打包（尚未設定）。

## 指令

```bash
npm run dev                              # Vite 開發伺服器
npm test                                 # 執行全部測試（vitest run）
npx vitest run tests/game/rng.test.ts    # 執行單一測試檔
npx vitest run -t "same seed"            # 依測試名稱篩選
npm run test:coverage                    # 測試＋覆蓋率（src/game、src/bots、src/match、src/proto，門檻 80%）
npm run typecheck                        # 兩套 tsconfig 的型別檢查
npm run build                            # typecheck + vite build
npm run match:log -- 42 4                # 隨機選擇跑一局並印出中文對局紀錄（scripts/print-match.ts）
npm run simulate -- --matches 2000 --players 4 [--lineup a,b,c,d] [--seed 1]  # 策略 Bot 批量模擬（src/v07，預設 V0.8；`--v07` 用 V0.7.1、`--buildings` 用舊建築規則），輸出 Markdown 平衡報表
npm run server:dev                       # 本機模擬 Cloudflare Worker，跑 V0.7 房間（先 npm run build；port 8787，`npm run dev` 會把 /api 轉過去）
npm run online:smoke                     # 對 server:dev（V0.7 房間）跑一局無頭連線測試（兩個連線＋兩個 Bot 座位、中途重連）
npm run deploy                           # build + wrangler deploy（會中斷進行中的線上對局：先看 /stats 最上面的「目前線上對局」）
npm run simulate -- --summary --set roles.pirate.loot=200 --set roles.fees.guard=60  # 覆寫任意規則數值試算，只輸出一行關鍵指標（比較方案用）
```

- 需要 Node.js 20.19 以上。TypeScript 為 7.x（原生編譯器）。
- 尚未設定 lint／formatter。
- 新增任何執行期依賴前先向使用者確認。

## 規則來源（最重要）

[`docs/game-design.md`](docs/game-design.md)（V0.8：件數制、材料行動〔船技能、建築〕、事件牌庫與暗潮，2026-11-23 起是正式規則，程式是 `RULES_V08`＝`RULES_CURRENT`；V0.7.1 保留為 `RULES_V07`、舊建築版為 `RULES_BUILDINGS`，只給比較用）。這份是 gameplay 的**唯一 source of truth**，詳細協作規則見 [`AGENTS.md`](AGENTS.md)。正式站自 2026-11-29 起是 V0.8（線上房間協定版本 9；之前是 2026-11-08 部署的 V0.7.1，協定版本 7）。**注意：`src/game` 與 `src/ui` 是封存的 V0.6 實作**（原文封存於 [`docs/archive/game-design-v0.6.md`](docs/archive/game-design-v0.6.md)），現行引擎是 `src/v07`、介面是 `src/ui-v07`；`src/proto/economy` 只是比較用的原型。重點：

- 不得自行發明、推定或補完未定案的規則、數值、卡牌、角色能力或結算順序。[`docs/open-questions.md`](docs/open-questions.md) 是待確認清單，不是規則來源；其中的提案與範例數字絕對不可自行採用。
- 實作遇到未定案規則時：停止具體化該規則，在程式碼中以 `TODO` 記錄問題、影響範圍與待確認決策；必要時設計成可注入的參數／設定，而不是寫死猜測值。
- 規則變更流程：先更新 `docs/game-design.md` → 再改實作 → 再改測試 → 再檢查受影響的玩家文案（教學、規則書、介面說明、開發日誌），寫法照 [`docs/ui/copy-style.md`](docs/ui/copy-style.md)；換掉的舊說法加進 `tests/ui-v07/copyLint.test.ts` 的禁用詞。
- 目前已定案、可直接依據的內容與數值，以 `docs/game-design.md` 的 V0.7 快照為準；不要以本段摘要、舊 commit、沿革文件或 `docs/proposals/` 補完規則。
- 設計文件第 14 節列出的範圍外項目（合資、秘密交易、玩家間交易材料等）**不屬於 V0.7 範圍**，不要實作。

## 架構

完整設計（座位／Controller、Match Runner、`PlayerView` 過濾、連線模式與待確認事項）見 [`docs/architecture.md`](docs/architecture.md)；實作 `src/match` 或引擎的公開介面前先讀它。規則引擎與呈現層分離，讓整局對局可由測試與 Bot 直接驅動。每個 `src/` 子目錄都有 `README.md` 說明職責、檔案與進度；新增或變更模組時一併更新：

- `src/game/`：純規則引擎，公開介面集中在 `src/game/index.ts`（`createMatch`、`applyAction`、`getPendingDecisions`、`getLegalActions`、`getPlayerView`）。`flow.ts` 是回合狀態機：各決定階段收齊所有決定者的秘密提交才推進，無人需決定的階段自動跳過。行動合法性一律以 `getLegalActions` 列舉判定，補規則時擴充該列舉而非另寫驗證。所有規則數值集中在 `rules.ts`。所有隨機性必須透過 `MatchState.rng`（`rng.ts`，mulberry32，uint32 狀態）以確保可重現，不得直接呼叫 `Math.random()`；狀態必須可 JSON 往返，且不得修改傳入物件。
- `src/bots/`：Bot 策略（`decide(DecisionContext) → Action`，只能使用 Runner 給的視角與合法行動；可選 `onEvents` 記憶公開事件）。`random` 與四種期望值策略個性（`balanced`、`cautious`、`aggressive`、`opportunist`）。用於 MVP（1 名真人 + 2–3 名 Bot）與大量模擬以驗證平衡（見設計文件第 11 節的四個驗證問題）。模擬結果存於 `docs/simulations/`，摘要在 `docs/open-questions.md` Q-06；它們是決策參考，不是規則。
- `src/match/`：Match Runner 與 Controller 介面，座位上是真人、Bot 或遠端玩家由此層決定，引擎只認識 `PlayerId`。Runner 代 Bot／UI 計算合法行動（`DecisionContext`），公開事件廣播、私有事件只轉交給對應座位；`runMatchSync` 供模擬、`runMatch` 供 UI／連線、`replayMatch` 以 seed＋行動紀錄重建對局。
- `src/online/`＋`server/`：連線房間（docs/architecture.md 第 8 節）。`src/online` 是環境無關的通訊協定與房間邏輯（納入 `tsconfig.engine.json`），`server/rooms.ts` 是共用的 Cloudflare Worker＋Durable Object 程式，只做 HTTP／WebSocket 轉接，`server/worker.ts` 接 V0.7 的房間模組（`src/v07/online`；V0.6 的 `src/online` 已不再部署）；型別檢查用 `tsconfig.server.json`。任何人都能開房；防濫用（Turnstile、每 IP 頻率限制、連線與訊息上限）在 `server/limits.ts`，Turnstile secret 是 Worker secret `TURNSTILE_SECRET`（本機 `.dev.vars` 用 Cloudflare 的測試 secret，不進版本控制）。
- `src/analytics/`＋`src/ui-v07/analytics/`＋`server/analytics.ts`＋`server/stats.ts`：匿名遊玩統計（`docs/online/public-launch-plan.md` 第 4 節）。事件與欄位白名單在 `src/analytics/events.ts`，新增事件要先加在那裡；資料存 D1 `contrabay-analytics`（結構在 `migrations/`），儀表板是 `/stats`（`stats.html`＋`src/stats/`，Worker secret `ADMIN_KEY` 保護）。本機開發不送事件，網址加 `?analytics` 才送。
- `src/ui-v07/`：V0.7 介面，正式入口 `index.html`（`v07.html` 是開發用的別名，保留 `/v07.html?dev=…` 預覽網址），只用 `src/v07/*` 的公開 API；說明見其 `README.md`。外觀規則在 [`docs/ui/v07-style-layers.md`](docs/ui/v07-style-layers.md)，要改介面質感（外框、按鈕、面板、插畫外框、道具）時照 `.claude/skills/game-ui-texture` skill 的流程，新舊對照在 `/v07.html?dev=skin-lab`。V0.6 的 `src/ui` 只剩開發用的 `v06.html`，不進 `vite build`。
- `src/ui/`：React 呈現層（`index.html` → `src/ui/main.tsx`），只透過 `src/game`、`src/match` 的公開 API 取得資料：桌面由公開事件重建（`session/board.ts`），私有資訊只來自該座位的 `PlayerView` 與私有事件。佔位美術在 `public/art/`，來源與授權記錄於 `public/art/SOURCES.md`。自製的低面數模型（資產建築等）依 [`docs/art/lowpoly-style.md`](docs/art/lowpoly-style.md) 製作，流程在 `.claude/skills/lowpoly-model` skill；船身這類曲面模型改在 Blender 用腳本產生 GLB（`scripts/blender/`，流程在 `.claude/skills/blender-model` skill）。兩者都要先做參考板與設計稿、使用者確認後才建模，並符合風格指南第 6 節「遊戲化」。
- `src/proto/`：尚未定案改版方案的規則原型，只給 Bot 模擬比較用，**不是規則**、不接 UI；目前是 `economy/`（docs/proposals/2026-10-economy-rework.md 第 12～13 節的方案 A／B）。純度限制同 `src/game`，納入 `tsconfig.engine.json` 與覆蓋率門檻。
- `tests/`：鏡像 `src/` 的結構（如 `tests/game/*.test.ts`），測試需以固定 seed 保持可重現。`tests/game/helpers.ts` 的 `startMatch` 預設使用 `NEUTRAL_EVENT_RULES`（事件效果歸零），避免隨機抽到的事件影響其他規則的測試；測試事件效果或做隨機 fuzz 時要明確傳入 `RULES_V06`。需要特定情境時用 `withRawRolls`、`withCash`、`withAssets`、`withMarketEvent`、`withNextVoyageEvent` 直接改寫狀態，並用 `scripted` 劇本指定玩家行動。

**純度限制**：`tsconfig.engine.json` 只以 `lib: ES2022`、`types: []` 編譯 `src/game`、`src/bots`、`src/match`、`src/online` 與 `src/proto`，因此這些目錄使用 DOM 或 Node API 會在 `npm run typecheck` 時失敗；`tsconfig.json` 則涵蓋全部程式碼（含 DOM）。兩者共用 `tsconfig.base.json`（strict、`noUncheckedIndexedAccess`、`exactOptionalPropertyTypes`、`verbatimModuleSyntax`）。

尚待驗證的平衡數值不要當成定案規則寫死。

## 素材與授權

`references/visual/` 目前刻意不含圖片。未確認來源與授權的外部圖片不得加入版本控制；若新增素材，需依 [`references/visual/README.md`](references/visual/README.md) 記錄來源、權利資訊、授權、取得日期與用途，AI 生成 placeholder 也要註明生成方式與限制。

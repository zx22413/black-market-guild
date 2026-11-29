# `src/i18n`｜多國語言查表層

玩家看得到的文字的查表層，**不依賴任何套件**。純 TypeScript（不碰 DOM 與 localStorage），所以 `src/v07` 的教學腳本與 `src/ui-v07` 的介面都能用；記住使用者選的語言是介面層的事（尚未做）。

| 檔案 | 說明 |
| --- | --- |
| `core.ts` | `createI18n`（`t`、`locale`、`setLocale`、`subscribe`）、`pickLocale`（瀏覽器語言 → 支援的語言）、`placeholdersOf`。中文是來源語言與備援：別的語言缺鍵時顯示中文，全都缺就顯示鍵本身。`{name}` 代入參數；複數用 `key_one` / `key_other` 並傳 `count`，中文沒有複數形就用原本的 `key`。 |
| `zh-Hant.ts` | 中文訊息，也是 `MessageKey`（有哪些鍵）的來源。新增文字先加在這裡。 |
| `en.ts` | 英文訊息。用詞依 [`docs/i18n/en-glossary.md`](../../docs/i18n/en-glossary.md)，要改名稱先改那份。 |
| `catalogs.ts`、`index.ts` | 兩種語言合起來的 `catalogs`，與共用的 `i18n`／`t`。預設是中文，沒選過語言的頁面不會有任何變化。 |

測試在 `tests/i18n`：除了查表本身，還檢查英文每個鍵都有、英文沒有多出來的鍵、兩種語言的 `{placeholder}` 一致。

**`labels(prefix, ids, suffix?)`：** 把 `GOOD_LABELS[good]` 這種常數換成「讀取時才查表」的物件（用 getter），呼叫處不用改，語言切換後（建議存下語言再重新整理頁面）讀到的就是新語言。需要代入數字的句子改成函式（`wantedText(n)`、`islandText(rules, island)`、`facilityText(rules, building)`），用 `t(key, params)`；單一字串常數（如巴扎港）改成函式。

**進度（2026-11-30）：** 已搬 `src/ui-v07/labels.ts`（商品、角色、建築、島嶼、事件、船、帳單原因）與 `table/v08Text.ts`（V0.8 建築與船技能）。還沒搬：`shipText`、`goodText`、`roleText`、`tideModel`、`investChoice`、選單、結算、線上房間、規則書、新手教學、開發日誌；語言切換按鈕與記住語言見下一段。

**選語言與切換（`src/ui-v07/i18n`）：** `locale.ts` 的 `initLocale()` 在 `main.tsx` 一開始就跑，語言的優先順序是網址的 `?lang=en`／`?lang=zh`（連結分享到 Reddit、itch 就能直接開英文，也會記下來）、這個瀏覽器上次選的（localStorage `bmg.v07.locale`）、瀏覽器語言（`navigator.languages`，簡體中文也歸到繁體中文）、最後是中文；同時設好 `<html lang>` 與頁面標題。`LanguageToggle` 在主選單右下角，顯示「要切過去的那個語言」（用它自己的文字：English／繁體中文），按下去存下選擇、拿掉網址的 `?lang=` 後重新整理頁面。只放在主選單，所以不會有對局中途切換、狀態被洗掉的問題。測試在 `tests/ui-v07/locale.test.ts`。

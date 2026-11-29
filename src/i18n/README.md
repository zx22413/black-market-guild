# `src/i18n`｜多國語言查表層

玩家看得到的文字的查表層，**不依賴任何套件**。純 TypeScript（不碰 DOM 與 localStorage），所以 `src/v07` 的教學腳本與 `src/ui-v07` 的介面都能用；記住使用者選的語言是介面層的事（尚未做）。

| 檔案 | 說明 |
| --- | --- |
| `core.ts` | `createI18n`（`t`、`locale`、`setLocale`、`subscribe`）、`pickLocale`（瀏覽器語言 → 支援的語言）、`placeholdersOf`。中文是來源語言與備援：別的語言缺鍵時顯示中文，全都缺就顯示鍵本身。`{name}` 代入參數；複數用 `key_one` / `key_other` 並傳 `count`，中文沒有複數形就用原本的 `key`。 |
| `zh-Hant.ts` | 中文訊息，也是 `MessageKey`（有哪些鍵）的來源。新增文字先加在這裡。 |
| `en.ts` | 英文訊息。用詞依 [`docs/i18n/en-glossary.md`](../../docs/i18n/en-glossary.md)，要改名稱先改那份。 |
| `catalogs.ts`、`index.ts` | 兩種語言合起來的 `catalogs`，與共用的 `i18n`／`t`。預設是中文，沒選過語言的頁面不會有任何變化。 |

測試在 `tests/i18n`：除了查表本身，還檢查英文每個鍵都有、英文沒有多出來的鍵、兩種語言的 `{placeholder}` 一致。

**進度：** 只有查表層與商品、角色、`unit.crate` 的種子訊息；介面與教學的字串還沒搬過來，語言切換按鈕也還沒做。模組層級的常數（如 `src/ui-v07/labels.ts` 的 `GOOD_LABELS`）改成函式後才能跟著語言變。

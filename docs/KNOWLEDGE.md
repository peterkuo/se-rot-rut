# se-rot-rut 專案知識庫

> 最後壓縮日期：2026-12-27
> 本檔為 `se-rot-rut` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。任何 AI 接手前必先完整閱讀此區。

### 專案願景與「為什麼要做」
- 為瑞典房主與承包商（hantverkare / städfirma）提供 100% 本機離線、零上傳的 Skatteverket ROT（30%，每人年上限 50k SEK）與 RUT（50%，每人年合併上限 75k SEK）發票扣抵試算與 A4 Fakturaunderlag 單據工具。

### 🏛️ 不可動憲法原則
- 嚴守 `(A)` 類硬法規地區限定規格（`data-region="SE"`、`LAW_META`、過 `reviewDue` 顯示低調黃條但保持開放試算、結果區與「？」齊備免責三要素）。
- 所有金額運算一律採整數 öre（`1 SEK = 100 öre`），確保 `customerPaysOre + deductionOre === grossTotalOre` 零尾差守恆；所有日期／期間比對一律使用 `Date.UTC()` 免疫 DST 誤差。
- 零上傳隱私底線：承包商、客戶、物件編號欄位全部選填且只存本機 `localStorage`，分享鈕（收進「？」頂端）只分享純淨網址。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- `2026-12-27`（跨專案最高原則）：「真人比評審團更貴。減少真人的介入」——出廠前必先完成硬防線全綠 ⇄ 獨立唯讀評審團 2.1 ≥ 90 分閉環。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- **2025 臨時 50% ROT 例外處理**：瑞典於 2025-05-12 至 2025-12-31 付款案件曾實施臨時 50% ROT，2026 年起恢復標準 30% ROT；因此預設採標準 30% ROT，並將臨時 50% 開關與付款日期收折於 `#extraDetails`（當選擇 2025-05-12～2025-12-31 付款日時雙向同步切換）。
- **2 人共同申報（delägare）口徑**：`persons = 2` 時合併年上限為 100k ROT / 150k 合計，系統假設兩位申請人共享輸入的「本年度已用總額」，並將本次可扣抵額採整數餘數分配（`Math.floor(d / 2)` 與 `d - p1`）均分兩人。
- **Beta 雙語與轉正條件**：Beta 期僅開放 `[sv, en]`（不支援語言嚴格回退 `en`），但 `tools/directory-names.json` 已齊備全部 18 語系名稱；摘除 `Beta` 轉正式版前須補齊全 18 語系 UI 與 `PERSONA-QA`。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- **2026-12-27｜手機結果曝光與雙分頁取捨**：手機 `390×844` 採兩語意分頁（`Calculator` / `Cap & Print`）並於輸入分頁頂部放置 `#mobileLiveStrip` 即時戰報條，兼顧零盲調體感與 `shRatio ≤ 1.11`。
- **2026-12-27｜`offline.html` 外連白名單與法規連結**：`tools/verify.mjs` 嚴格禁止 `offline.html` 出現非 `webApps/` 之外連 `<a href>`，因此 Skatteverket 網址僅存放於 `calc.js` 的 `LAW_META.officialUrl`，畫面中以純文字標註官方來源 `skatteverket.se`。

### 踩坑與解法（防重踩）
- **2026-12-27｜`<dialog>` `showModal()` 內觸發外部 `#toast` Undo 遭 `inert` 鎖死（R144）**：於「？」彈窗內點擊 `#resetAllBtn` 若喚起外部 `#toast` 的 `#undoBtn`，會因 `showModal()` 將彈窗外元素設為 `inert` 而無法點擊；改用彈窗內置 `#dialogUndoRow` / `#dialogUndoBtn` 並於 `close` 事件清理。
- **2026-12-27｜`site.js` 範本更新守衛殘留 `count === 0`**：替換計數器範本後若忘記更新 `site.js` 的 `canApplyUpdate()`，獨立安裝版更新時會拋 `ReferenceError`；已改為 `isUpdateBusy()` 並於 `verify.mjs` 同步驗證。

### 🚫 故意不做／已否決方案（Anti-Patterns）
- 2026-12-27｜不在主頁或發票明細中要求輸入瑞典個人身分證號（Personnummer），避免個資與隱私風險，亦不做線上 Skatteverket API 查詢以維持 100% 離線與零外部依賴。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無未壓縮項目）

## v002 R214

沿用 se-moms-calc 整串格式檢查，工資與材料上限 10000000 SEK，既有抵扣上限 200000。非法保留草稿，不改成正額。RUT 例之工資 0 只計材料。

## v004 A 軌 `calculator-kit` 同位取代（2027-01-01）

- **單一真實來源與經典腳本打包**：`tools/calculator-kit/descriptor.json` 與 `tools/oracles/index.json` 經 `compileCalculatorPackage` 產出根目錄 `calc-kit.js`、`calc-descriptor.js` 與 16 份鎖定／R230 檔案（`engineVersion: 1.1.0`），並由 `calc.js` 轉接保留原公開 API 與 `se-rot-rut.state.v1` 儲存格式，確保無縫升級與雙向回退。
- **空白千分位避坑（已投遞共通規範提案）**：`calculator-kit/runtime/numeric.mjs` 在 `allowSpaceGrouping: true` 且 `format.group === " "` 時會因 `wholePart.includes(effGroup)` 誤判 `mixed-group-separators`；因此 `descriptor.json` 採 `"decimal": ","`、`"group": "."`、`"allowSpaceGrouping": true`，讓瑞典空白千分位（`40 000,00`）與歐式點千分位（`10.000,50`）皆可嚴格解析，並於 `calc.js` `parseAmountInput` 保留對歧義字串 `'1,250'` 與 `'1.234.567'` 的拒絕守衛。
- **跨 `reviewDue` 仍開放試算**：`descriptor.json` 的 `ruleSets` 嚴格採半開區間 `[2025-01-01, 2027-01-01)`，對 `2027-01-01+` 直接呼叫引擎會回傳 `notApplicable`；但依本專案憲法，`calc.js` 在使用者輸入超過 `reviewDue` 之付款日時仍回退 `2026-01-01` 已生效規則並亮出黃色 `lawReviewBanner`，絕不封鎖試算。
- **R202 列印 `[hidden]` 護欄**：`[hidden] { display: none !important; }` 不可包在 `@media screen` 內，須置於全域，否則無效草稿觸發 `#printSheet[hidden]` 時在列印預覽仍有外洩風險。

```knowledge-links
{"app":"se-rot-rut","domain":"財務／稅務／法規試算","secondary":["稅務"],"families":["docs/KNOWLEDGE-CALC-FINANCE.md"],"links":[{"source":"se-moms-calc","version":"v002","type":"reference","align":"金額完整字串驗證","triggers":["R214"],"differences":[]},{"source":"webapp-kit/calculator-kit","version":"1.1.0","type":"runtime","align":"BigInt öre DAG 與 R230 探針","triggers":["R274","R202","R230","R236"],"differences":["se-rot-rut reviewDue keeps calculator open with yellow banner","space grouping uses group='.' workaround"]}]}
```

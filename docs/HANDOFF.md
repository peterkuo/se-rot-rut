# se-rot-rut 接手紀錄

## 專案定位與地區分類

- **Slug**：`se-rot-rut`
- **顯示名稱**：`SE ROT & RUT Tax Deduction`（中文：瑞典家裝 ROT 與家政 RUT 退稅）
- **版本標記**：`v001 · Beta`（`version.js` 為 `v001`，頁首純文字 `v001 · Beta by TaiOne`）
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，`data-region="SE"`（Sweden · Skatteverket）
- **雙語策略（Beta）**：支援雙語 `[sv, en]`，首選不支援時一律回退 `en`；`#language` 依 R127 收折於「？」頂端；摘除 `Beta` 轉正前須補齊全 18 語系 UI 與過 `PERSONA-QA.md`。
- **發布狀態**：**已完成本機 `main` 提交與 `catalog.mjs` 登記，待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 `directory-queue`**（依 R162 / R181 本對話未執行 `gh repo create` 或 `git push`）。

## 驗收與評審團 2.1 紀錄（2026-12-27）

- **硬防線（最後一次編輯後全綠重跑）**：
  - `node tools/prepare-preview.mjs`：編版 `v001` 並重建同步 `offline.html`
  - `node --test tools/verify.mjs`：20/20 通過（含 `LAW_META`、整數 öre 運算零尾差、`Date.UTC()`、雙語回退、18 語 `directory-names.json`、離線白名單、SW 一致性、孤兒控件）
  - `node ../webapp-kit/tools/stability-lint.mjs . --strict`：0 error / 0 warning
  - `node ../webapp-kit/tools/stability-smoke.mjs se-rot-rut`：8/8 關通過
- **獨立唯讀「評審團 2.1」實機截圖審查**：
  - 第 1 輪（86/100）：抓出 `site.js` `canApplyUpdate()` 殘留 `count` 與 `<dialog>` 內 `#resetAllBtn` 觸發外部 `#toast` 受 `showModal()` `inert` 阻擋兩項 P1，以及 3 項 P2。
  - 第 2 輪複驗（**94 / 100**）：零 P0 / 零 P1，R105 / R110 / R099 / R053 / R127 / R130 / R144 / R170 / R203 全數 Pass；已順手補齊剩餘 P2 微調（`.toast-undo::after` 44px 熱區與 `calc.js` 精簡）並重跑全套硬防線全綠。
- **雙端實機截圖摘要**：
  - 桌機 `1280×800`：左右雙欄一屏收盡（`shRatio = 1`），`headerHeight = 44px`，0 水平溢位。
  - 手機 `390×844`：`<header>` 單行 `44px`（≤ 56px），兩語意分頁（`Calculator` / `Cap & Print`）搭即時結果條（`shRatio = 1.11` / `1`），0 水平溢位。

## 公開清單 18 語系一句話簡介草稿（R040）

| 語系 | 公開名稱 (`tools/directory-names.json`) | 一句話簡介草稿 |
| --- | --- | --- |
| `en` | Sweden ROT & RUT Deduction (SE) | Calculate Swedish Skatteverket ROT (30%, max 50k SEK) and RUT (50%, max 75k SEK combined) invoice deductions offline. |
| `zh-TW` | 瑞典 ROT 與 RUT 退稅試算（瑞典） | 離線試算瑞典 Skatteverket 家裝 ROT（30%、上限 5 萬克朗）與家政 RUT（50%、合併上限 7.5 萬克朗）發票扣抵。 |
| `zh-CN` | 瑞典 ROT 与 RUT 退税计算（瑞典） | 离线计算瑞典 Skatteverket 家装 ROT（30%、上限 5 万克朗）与家政 RUT（50%、合并上限 7.5 万克朗）发票减免。 |
| `ja` | スウェーデン ROT・RUT 税控除（SE） | スウェーデン国税庁の ROT（30%・上限5万SEK）と RUT（50%・合算上限7.5万SEK）の請求書控除をオフライン計算。 |
| `ko` | 스웨덴 ROT·RUT 세액공제 계산기 (SE) | 스웨덴 국세청 ROT(30%, 연 5만 크로나 한도) 및 RUT(50%, 합산 7.5만 크로나 한도) 청구서 공제액을 오프라인으로 계산합니다. |
| `es` | Deducción ROT y RUT (Suecia) | Calcula sin conexión las deducciones suecas de Skatteverket ROT (30%, máx. 50 000 SEK) y RUT (50%, máx. 75 000 SEK combinados). |
| `pt` | Dedução ROT e RUT (Suécia) | Calcule offline as deduções suecas ROT (30%, máx. 50 mil SEK) e RUT (50%, máx. 75 mil SEK combinados) da Skatteverket. |
| `fr` | Déduction ROT & RUT (Suède) | Calculez hors ligne les déductions suédoises Skatteverket ROT (30 %, max 50 000 SEK) et RUT (50 %, max 75 000 SEK cumulés). |
| `de` | Schweden ROT & RUT Steuerabzug (SE) | Berechnen Sie schwedische Skatteverket-Abzüge für ROT (30 %, max. 50.000 SEK) und RUT (50 %, max. 75.000 SEK gesamt) offline. |
| `it` | Detrazione ROT e RUT (Svezia) | Calcola offline le detrazioni svedesi Skatteverket ROT (30%, max 50.000 SEK) e RUT (50%, max 75.000 SEK complessivi). |
| `ru` | Налоговый вычет ROT и RUT (Швеция) | Офлайн-расчёт шведских налоговых вычетов Skatteverket ROT (30%, до 50 000 SEK) и RUT (50%, до 75 000 SEK суммарно). |
| `tr` | İsveç ROT & RUT Vergi İndirimi (SE) | İsveç Skatteverket ROT (%30, maks. 50 bin SEK) ve RUT (%50, toplam maks. 75 bin SEK) fatura indirimlerini çevrimdışı hesaplayın. |
| `ar` | خصم ROT وRUT الضريبي (السويد) | احسب دون اتصال خصومات فواتير ROT (%30 بحد أقصى 50 ألف كرونة) وRUT (%50 بحد إجمالي 75 ألف كرونة) وفق قواعد Skatteverket السويدية. |
| `hi` | स्वीडन ROT और RUT कर कटौती (SE) | स्वीडन के Skatteverket ROT (30%, अधिकतम 50,000 SEK) और RUT (50%, संयुक्त 75,000 SEK) बिल कटौती की ऑफ़लाइन गणना करें। |
| `bn` | সুইডেন ROT ও RUT কর ছাড় (SE) | সুইডেনের Skatteverket ROT (৩০%, সর্বোচ্চ ৫০ হাজার SEK) ও RUT (৫০%, মোট ৭৫ হাজার SEK) ইনভয়েস কর ছাড় অফলাইনে হিসাব করুন। |
| `id` | Potongan Pajak ROT & RUT Swedia (SE) | Hitung potongan faktur Skatteverket Swedia ROT (30%, maks. 50 ribu SEK) dan RUT (50%, maks. 75 ribu SEK gabungan) secara offline. |
| `vi` | Khấu trừ thuế ROT & RUT Thụy Điển (SE) | Tính ngoại tuyến mức khấu trừ hóa đơn Skatteverket Thụy Điển ROT (30%, tối đa 50.000 SEK) và RUT (50%, gộp tối đa 75.000 SEK). |
| `th` | คำนวณลดหย่อนภาษี ROT & RUT สวีเดน (SE) | คำนวณส่วนลดภาษี Skatteverket ของสวีเดน ROT (30% สูงสุด 50,000 SEK) และ RUT (50% รวมสูงสุด 75,000 SEK) แบบออฟไลน์ |

## 歷次標準機制備忘

- **預覽編號**：以 `node tools/prepare-preview.mjs` 產製 `v001` 與 `offline.html`。
- **歷史版本**：首發 `v001`，`history/index.json` 為空陣列，`tools/blocked-versions.json` 為空陣列。
- **正式站瀏覽統計**：限 `https://peterkuo.github.io/webApps/` → `/se-rot-rut/`（`site.js` 已由 `verify.mjs` 驗證參數隔離）。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T15:32:35.359Z
- **GitHub 儲存庫**：https://github.com/peterkuo/se-rot-rut（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/se-rot-rut/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs se-rot-rut --sync --queue` 投遞至 `webApps` 待合批收錄。

## v002

負號、錯誤格式及超限保留草稿並停止結果、列印及複製。既有已轉成正額的舊稿無法回推。

## v003 回歸檢查

補足含稅與未稅切換鍵的 44px 點擊範圍，驗證按鈕中心與四向邊緣。

## v004｜A 軌 `calculator-kit` 同位取代完成（2027-01-01）

- **版本與發布狀態**：`v004 · Beta`（依 `prepare-preview.mjs` 自 `origin/main` `v003` 進版；`history/v003.html` 已封存），以 `calculator-kit` v1.1.0 確定性 BigInt öre DAG 引擎同位取代既有 `calc.js` 內部運算，保留同一 slug、同一 `se-rot-rut.state.v1` 儲存鍵與全部既有介面／賣點。
- **Parity Matrix（零功能閹割）**：
  - `preserved`：ROT 30%（50k/人）、RUT 50%、合併上限 75k/人、1/2 人 *delägare* 整數 öre 餘數分配、含／未稅 25% moms 轉換、2025-05-12～2025-12-31 臨時 50% ROT 開關與付款日同步、年度已用額度扣除、`#extraDetails` 選填欄位、A4 *Fakturaunderlag* 列印、`loadSampleBtn`/`resetBtn` Toast Undo、彈窗內 `#dialogUndoBtn`、`copySummaryBtn`、`[sv, en]` 雙語回退、`parseAmountInput` 嚴格字串驗證與 `invalidDrafts` 暫停機制、44px 觸控熱區、`reviewDue`（`2027-01-01`）黃色警示條（維持開放試算）。
  - `improved`：`calc.js` 委派 `calc-kit.js` + `calc-descriptor.js`（單一來源 `LAW_META` 與 62 節點 BigInt DAG）；`app.js` `renderPrintSheet()` 直接讀取引擎輸出的 `labourExclOre`/`labourVatOre`/`materialExclOre`/`materialVatOre`，移除最後一處內聯 `Math.round`；`style.css` 桌面 `--top-gap` 收斂使 `2027-01-01` 黃條顯示時仍維持 `1280×800` 一屏零捲軸（`shRatio = 1.00`）。
  - `corrected`：`style.css` 將 `[hidden] { display: none !important; }` 移出 `@media screen`，修復 R202 `css-print-hidden-guard`（實測無效草稿於 `media: print` 下 `#printSheet` 為 `display: none`）。
- **驗證證據（全綠）**：
  - `check-law-spec.mjs se-rot-rut --require-r0-verified`：`R0-VERIFIED`（2 官方來源、5 筆獨立抽驗、0 error/warn）
  - 三方對拍（舊 `calc.js` × 新 `calculator-kit` × 12 獨立 Oracle）：**1,252 / 1,252 一致**、**6,260 / 6,260 不變量通過**、0 退步 / 0 未決差異；`parseAmountInput` 23/23 一致；8/8 應用級突變全數攔截；雙向狀態遷移與回退演練通過（含損毀 JSON 保護）
  - `node --test tools/verify.mjs`：**22 / 22 通過**
  - `verify-calc-app.mjs se-rot-rut --require-law-spec --smoke`：`ok: true`、`oracleCount: 12`、`r230Checks: 5`、`stability-lint: 0 error(s), 0 warn(s)`、`stability-smoke: 8/8 gates`
  - 雙端截圖與離線 `file://` 自評（評審團 2.1）：**95 / 100**（0 P0 / 0 P1 / 3 項輕微 P2：手機輸入頁捲動 `1042px`、切換語系未同步重譯已開啟 Toast、待獨立複核 2027 年度 Skatteverket 費率）
- **法規覆核提醒**：本次同位取代未自動順延 `reviewDue`（維持 `2027-01-01`），因當日已達 `reviewDue`，畫面正常顯示黃色覆核警示條並保持開放試算；後續請另案查證 Skatteverket 2027 年度最新規定。

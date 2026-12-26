# ca-rent-increase 專案知識庫

> 最後壓縮日期：2026-12-26
> 本檔為 `ca-rent-increase` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 讓加拿大（Ontario、British Columbia、Quebec）房客與房東在 15 秒內於本機離線驗證年度租金漲幅上限、豁免資格與書面通知期限，免帳號、零上傳、不踩無效通知地雷。

### 🏛️ 不可動憲法原則
1. **地區歸屬 (A) 類硬地區限定**：地區代碼 `CA`（`data-region="CA"`），嚴格對應加拿大省級住宅租賃法規（ON / BC / QC）。
2. **純本機零上傳**：所有租金數字、日期與租約條件僅在本機運算並選填存於 `localStorage`，絕不上傳至伺服器或統計端點；分享連結僅編碼無個資參數至 `#hash`。
3. **法規免責與來源標示**：結果區與「？」說明頁必備「僅供本機試算參考，非正式法律意見」與省級官方依據（ON LTB、BC RTB、QC TAL）。
4. **80/20 無印極簡品味**：低彩度、等寬數字防抖動、無廉價 emoji 按鈕、離線單檔 `offline.html` 完整可用。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- `2026-12-26`：「Verifies Ontario, BC, and Quebec annual rent increase guidelines, exemptions, and 90-day written notice rules for tenants and landlords.」
- `2026-12-26`：「介面語系：僅提供目標地區英文（`en`，符合 CA 當地拼字與術語，例如 en-CA 加拿大英文，可選附法文 fr），免硬翻 18 語 UI。」

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- **日期計算全面採 UTC 年月日**：JavaScript 本地 `Date` 遇跨日光節約時間（DST）加減天數或月份容易誤差 ±1 天，導致 ON 90 天或 BC 3 個整月邊界判斷出錯；本專案 `rules.js` 一律使用 `Date.UTC` 計算。
- **BC 無條件禁止進位**：BC RTB 規定核准上限不可向上進位到整數分超過法定百分比（例如 `$1,855 × 2.3% = $1,897.665` 不可進位成 `$1,897.67`），故 `maxAllowableRent` 對 BC 採 `Math.floor(val * 100 + 1e-9) / 100`。
- **Quebec 無硬性上限但有拒絕權**：QC TAL 的 3.1%（2026）屬基準指數，非 ON/BC 式硬性天花板；但只要不是 5 年內新屋 Section F 豁免，房客可在收到通知 1 個月內拒絕並續住，由房東向 TAL 舉證調租。
- **Beta 期雙語與 18 語目錄分離**：UI `locales.js` 僅提供 `en` 與 `fr`，但 `tools/directory-names.json` 仍補齊 18 語簡短名稱，確保後續 GH 發布員收錄 `webApps` 不會卡關。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-26`｜法規運算純函式抽離至 `rules.js`｜便於 `tools/verify.mjs` 直接以 `node --test` 跑省級法規邊界單元測試，並透過 `<script defer src="./rules.js">` 自動編入 `offline.html`｜捨棄把規則寫死在 `app.js` DOM 事件內。
- `2026-12-26`｜ON/BC/QC 採條件顯隱表單欄位｜選擇省份時只顯示該省相關的豁免與表單欄位，維持 80/20 低心智負擔｜捨棄三省欄位全攤平造成表單過長。

### 踩坑與解法（防重踩）
- `2026-12-26`｜移除範本 `count` 計數器時須同步更新 `site.js` 的 `canApplyUpdate()`｜否則安裝版按檢查更新時會因 `count is not defined` 拋錯，且 `verify.mjs` 對應模擬測試也要同步調整。

### 🚫 故意不做／已否決方案（Anti-Patterns）
- `2026-12-26`｜不實作 Quebec TAL 多項稅務／保險／修繕（CapEx）細算表單｜該表單需十餘項房東帳務數據，遠超 80/20 快速檢核範圍，易讓一般租客無所適從。
- `2026-12-26`｜不在 Beta 期翻譯 18 語 UI｜依 (A) 類 CA 地區限定規格先做 `en` + `fr` 加拿大雙語，避免過早翻譯消耗 Token。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無）

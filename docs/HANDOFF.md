# ca-rent-increase 接手紀錄

> **發布狀態：待 GH 發布員統一建倉發布**
> - **目標遠端**：`peterkuo/ca-rent-increase`（公開儲存庫，GitHub Pages `main` 根目錄，正式網址 `https://peterkuo.github.io/ca-rent-increase/`）
> - **地區分類**：**(A) 硬法規／硬格式地區限定 App**，地區代碼 `CA`，公開清單須標記 **`data-region="CA"`**
> - **當前版本**：`v002 · Beta`

## 施工前查核與適用條件

- **查核日期**：2026-12-26
- **規範依據**：已完整讀取 `webapp-kit/AGENTS.md`、`design.md`、`languages.md`、`legal.md`、`publishing.md`、`docs/TASTE.md`、`docs/KNOWLEDGE.md`。
- **適用條件與專案例外**：
  - 裝置類型：一般全裝置工具（桌機雙欄＋手機單欄，行動優先觸控 ≥ 44px）。
  - (A) 類硬地區限定（`CA` / `data-region="CA"`）：Beta 期介面語系依授權採加拿大雙語 `en`（預設）與 `fr`，未啟用全 18 語系 UI（轉正移除 Beta 標記前須補齊 18 語並通過 Persona QA）。
  - 公開清單 `tools/directory-names.json`：已補齊 18 語系簡短名稱與地區標記。
  - 分享分類（R053）：帶參數／結果型檢核工具，故「複製摘要」與「分享連結」置於結果卡片底部（僅編碼純試算參數進 `#hash`，不含個資）。

## 預覽編號

- 本輪執行 `node tools/prepare-preview.mjs` 預先編號為 `v001`（介面顯示 `v001 · Beta by TaiOne`），並同步產生 `offline.html`。

## 歷史版本

- 「？」→「歷史版本」按需讀取 `history/index.json`（首版為空陣列 `[]`）。

## 正式站瀏覽統計

- 使用 `taione` 的 GoatCounter，限定正式站 `/ca-rent-increase/` 及其 `index.html`。
- 離線、本機預覽與其他路徑不送出統計。

## 共用測試清單

- 已透過 `node C:\projects\webApp\webapp-kit\tools\catalog.mjs --add ca-rent-increase` 登記至 `webapp-kit/catalog.local` 本機測試清單。

## GitHub 公開目錄與頂端驗收

- **待 GH 發布員統一建倉發布**：尚未執行 `gh repo create`、`git push`、Pages 啟用或 `publish-app.mjs --publish`。
- 發布時請 GH 發布員依 `peterkuo/ca-rent-increase` 建倉推送 `main`、啟用 Pages，並在 `webApps` 公開清單列加上 `data-region="CA"` 與低調 `Beta` 標籤。
- `tools/directory-names.json` 18 語系名稱已填齊並通過 `validateDirectoryNames`。

## 本機預覽、測試、建置及發布指令

```powershell
# 產生圖示與離線單檔
node tools/icons.mjs
node tools/prepare-preview.mjs

# 靜態與單元驗收
node --test tools/verify.mjs
node ..\webapp-kit\tools\stability-lint.mjs ca-rent-increase

# 無頭瀏覽器煙霧測試（搭配 concurrency-gate）
node ..\webapp-kit\tools\stability-smoke.mjs ca-rent-increase
node tools/smoke.mjs
```

## 已測項目與結果、實機待測項目

- **已測項目**：
  - `node tools/prepare-preview.mjs`：建置 `v001` 離線單檔 `offline.html` 通過。
  - `node --test tools/verify.mjs`：21/21 PASS（含 ON/BC/QC 規則單元測試、18 語清單名稱校驗、GoatCounter 隔離、SW 快取一致性、離線單檔一致性與零孤兒控件）。
  - `node ..\webapp-kit\tools\stability-lint.mjs ca-rent-increase`：PASS（0 error(s), 0 warn(s)）。
  - `node ..\webapp-kit\tools\stability-smoke.mjs ca-rent-increase`（5 關通用混沌測試）：PASS（5/5 gates）。
  - 自訂無頭 Chromium/Edge CDP 冒煙測試（桌機 `1280x800` 23 控件與手機 `390x844` 24 控件 Hit-Test、手機按鈕 `>= 44px`、ON/BC/QC 流程切換、Reset/Undo、`fr`/`en` 切換、`localStorage` 重整還原、`file://offline.html` 互動）：PASS，0 筆錯誤與水平溢位。
  - `node tools/smoke.mjs`：專案已附 Playwright 煙霧測試腳本（供 CI GitHub Actions 執行，本機無全域 `playwright` 套件故改以原生 CDP 腳本實測通過）。
- **實機待測項目**：
  - iPhone Safari / Android Chrome 實機「加入主畫面」圖示名稱與頂端安全區留白。
  - 正式站 `https://peterkuo.github.io/ca-rent-increase/` 上線後線上冒煙測試（待 GH 發布員發布後執行）。

## 已知限制與下一步

- **已知限制**：
  - 本工具僅供本機試算參考，非正式法律意見；Ontario AGI、Quebec 稅費／重大修繕（CapEx）細算與市政短期租賃條例須另洽省級租務委員會。
  - 2027 年 Quebec TAL 基準指數尚未公布，暫以 2026 年 3.1% 作對照參考並於畫面標註。
- **下一步**：
  - 由 **GH 發布員** 單線建倉 `peterkuo/ca-rent-increase`、推送 `main`、啟用 Pages 並以 `data-region="CA"` 收錄至 `webApps`（標記 `Beta`）。
  - 日後轉正移除 `Beta` 標記前：補齊全 18 語系 UI 並通過 5 角色黑盒假人驗貨（Persona QA）。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T11:40:09.319Z
- **GitHub 儲存庫**：https://github.com/peterkuo/ca-rent-increase（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/ca-rent-increase/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs ca-rent-increase --sync --queue` 投遞至 `webApps` 待合批收錄。

## Wave 2 修繕紀錄（v002）
- 修復 `rules.js` 漲幅百分比少乘 100 之 Bug（`$2000→$2042` 由誤顯 `+0.02%` 修正為 `+2.10%`），並於 `tools/verify.mjs` 補上 `increaseDollar` / `increasePct` 斷言。
- 補上全域 `[hidden] { display: none !important; }`（R105）與 `#toast:not(:popover-open):not(.show) { display: none; }`（R154）。
- 於「？」說明彈窗 `<footer>`（`<!-- web:install -->` 之外）補上 R110 `#moreApps` 連結，同步補齊 `en` / `fr` `moreApps` 字串，並更新 `tools/history.mjs` 與 `tools/verify.mjs` 白名單。
- 升版至 `v002`、重建 `offline.html`、封存 `history/v001.html`；`verify.mjs` 21/21、`stability-lint` 0 error、`stability-smoke` 通過。

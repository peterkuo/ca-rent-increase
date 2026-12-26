# ca-rent-increase 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 每次施工先依共用開工流程檢查規範更新。已登記時從共用庫執行 `node tools/audit.mjs changes ca-rent-increase`，核對收件匣和適用範圍。無可靠基準時重讀完整原文。再按固定順序查本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（**必先完整讀完第一層「願景／憲法／真人原話」與第二層「給人看的技術真相」，絕不擅改真人原話與憲法**）、`docs/RIGHTS.md` 和 Git 工作區；預設嚴格隔離不讀其他專案。保留既有修改。討論定案、出現隱性技術取捨、解坑或換題時依共用庫 `docs/KNOWLEDGE.md` 自動記錄重點並定期壓縮；使用者說「`收尾`」時依共用庫標準收尾 SOP 一次完成交接、知識更新、未提交盤點、釋鎖與共通規範建議。新偏好依共用流程維護，不在多個專案重複改寫。
- App 交付內容修改後先核對 `origin/main`，第一次預覽前執行 `node tools/prepare-preview.mjs` 編下一版並建置單檔，再跑 `node --test tools/verify.mjs` 及產品測試，確認離線檔與來源同步。

## 本專案特有需求與類別歸屬

- **地區類別歸屬**：**(A) 硬法規／硬格式地區限定 App**
  - **ISO 3166-1 alpha-2 地區代碼**：`CA`（`data-region="CA"`）
  - **分類依據**：綁定加拿大各省住宅租賃法規（Ontario RTA / LTB Form N1、British Columbia RTA / RTB-7、Quebec Civil Code / TAL & Section F / Bill 31）。
  - **Beta 期語系例外**：目前處於 `v001 · Beta` 試作階段，依授權與 `languages.md` (A) 類規定，產品內文 UI 僅提供加拿大官方雙語（`en` 加拿大英文預設、`fr` 加拿大法文），免硬翻 18 語 UI；待日後拍板轉正前，再補齊全 18 語系 UI 並通過 5 角色黑盒假人驗貨（Persona QA）。
  - **公開清單名稱**：`tools/directory-names.json` 已填齊 18 語系簡短名稱並註明適用地區（Canada / 加拿大），供公開目錄 `webApps` 標記 `data-region="CA"` 收錄。
  - **法規免責底線**：結果區與「？」說明頁一律明示「僅供本機試算參考，非正式法律意見」及官方參考法源與年度常數年份。

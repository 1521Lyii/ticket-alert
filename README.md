# 釋票通知
只偵測與通知，不自動搶票。

## 設定
1. Firebase 建立專案與 Firestore，將 `firestore.rules` 貼到「規則」並發布。
2. 新增「網頁應用程式」，把設定貼到 `docs/config.js`。
3. 「專案設定 → 服務帳戶」產生私密金鑰，存成 `serviceAccount.json`（**不可上傳 GitHub**）。
4. Firestore 新增集合 `targets`，每份文件欄位（皆為字串）：
   - `name`：活動名稱
   - `url`：購票頁 https 網址
   - `mustContain`：頁面上一定會有的字（如活動名稱）
   - `soldOutText`：售完時顯示的字（如「已售完」）；頁面上任何一處有這個字就視為無票
   - `availableText`：（選填，優先）有票時才會出現的字
5. （手機通知）向 Telegram 的 @BotFather 建立機器人，先傳一則訊息給它，
   再開 `https://api.telegram.org/bot<TOKEN>/getUpdates` 找 chat id。

## 執行
    npm install
    TELEGRAM_TOKEN=xxx TELEGRAM_CHAT_ID=123 npm start

預設每 30 秒檢查（`INTERVAL_SEC`，最低 20）。上面是 macOS/Linux 寫法。

## GitHub
- Settings → Pages：分支 main、資料夾 `/docs`。
- 若要用 Actions 代跑：在 Settings → Secrets 加入 `FIREBASE_SERVICE_ACCOUNT`（整份 JSON）、
  `TELEGRAM_TOKEN`、`TELEGRAM_CHAT_ID`。排程最短 5 分鐘且可能延遲，要即時請用 `npm start`。

## 限制
- 只讀得到原始 HTML；由 JavaScript 載入票況或有驗證機制（Cloudflare、CAPTCHA）的網站會抓不到。
- 請遵守售票網站服務條款，勿調高頻率。

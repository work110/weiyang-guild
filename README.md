# 未央城 · 公會網站

可獨立上傳至 GitHub 的版本，包含繁體中文、英文首頁、回憶相冊、每週精彩與照片分享。GitHub 儲存程式與原始照片，GitHub Actions 自動建置並部署 GitHub Pages。

- 公開倉庫：[work110/weiyang-guild](https://github.com/work110/weiyang-guild)
- 網站域名：[guild.owoj3.com](https://guild.owoj3.com/)
- 每週維護位置：[content/未央每週精彩](https://github.com/work110/weiyang-guild/tree/main/content/未央每週精彩)
- 發布狀態：[GitHub Actions](https://github.com/work110/weiyang-guild/actions)

## 每週只要上傳照片

在 GitHub 倉庫新增日期資料夾並上傳照片，完成 Commit changes 後就會自動更新：

```text
content/
  未央每週精彩/
    20261130/
      0.jpg
      1.jpg
    20261207/
      0.jpg
      1.jpg
```

1. 開啟 `content/未央每週精彩`，選擇 Add file → Upload files。
2. 將本週日期資料夾（包含照片）拖入上傳區，確認預覽路徑有日期那一層。
3. 選擇 Commit changes，提交到 `main`。若改走 Pull Request，合併到 `main` 後才會更新正式網站。
4. 到 Actions 查看「Build and deploy guild website」，等候綠色成功標記。無須修改 HTML 或手動編輯相冊 JSON。

首頁每週精彩預覽、每週相冊、最新封面背景和英文版會一起更新。請上傳到 `content`，不要上傳到 `src` 或 `dist`。

日期支援 `YYYYMMDD` 與 `YYYY-MM-DD`，同一日期只使用其中一個格式。第一張依檔名（不含副檔名）自然排序的照片作為封面（例如 `0.jpg`）；`0.png` 會排在 `0-1.png`、`0-2.png` 前面。週次按日期由新至舊排列。空資料夾不顯示，日期無效或重複會停止發布並顯示錯誤。

照片格式：PNG、JPG、JPEG、WebP、AVIF、GIF。建置自動產生 WebP 縮圖與顯示圖，原圖仍可查看。動畫 GIF 的縮圖為靜態預覽，原圖保留原始檔案。

## 照片分享與刪除

每張照片都有分享與複製連結功能，連結包含週次與照片識別，直接開啟會放大指定照片。新增照片不會改變既有識別。

已分享的照片應保留日期資料夾與期內相對檔名。改名、搬動或刪除會讓舊分享連結失去定位；頁面會顯示提示，並可繼續瀏覽其他照片。

在 `content` 刪除照片並提交後，下一次成功建置會移除對應的舊原圖、縮圖與大圖輸出。公開 GitHub 倉庫的歷史提交仍可能保留原始照片，這與移除正式網站檔案是兩件事。

## 原本的回憶相冊

放在 `content/回憶相冊`、`content/建築照片`。也可在 `content` 新增其他分類資料夾。這些分類不會混入每週精彩。`site.config.json` 設定來源為專案內的 `./content`。

## 首頁每週日程

首頁提供完整每週日程及右下角可收合的今日活動窗，手機版也可展開查看。日程自 `2026-12-28` 起生效，原定時間使用公會時間 **UTC+8**；啟用 JavaScript 後，預設換算成訪客裝置時區，也可切回公會時間。跨日或夏令時間差異會反映在星期與開始時間上。

今天與下一場活動會依所選時區自動更新，同時開始的活動會一起標示。日程只提供開始時間，因此不推定活動何時結束。JavaScript 無法執行時，仍可查看 UTC+8 的完整週表。

維護活動請編輯 `src/schedule-data.js` 中的 `WEEKLY_SCHEDULE`，保留公會 UTC+8 時間並同步更新中英文名稱；`src/schedule.js` 控制自動時區、標示及浮動窗，`src/schedule.css` 控制版型。建置會將同一份資料產生中英文靜態週表，無須重複編輯 HTML。

## 本機使用

需要 Node.js 22 以上與 Python 3.13（GitHub Actions 使用 Node.js 24 與 Python 3.13）。圖片工具版本固定在 `requirements.txt`。

```sh
python -m pip install -r requirements.txt
npm run check
npm test
npm run build
npm start
```

本機網址為 http://127.0.0.1:4173/ 。Windows 可雙擊「啟動網站.cmd」，並保持視窗開啟。請勿直接雙擊 HTML，否則瀏覽器無法讀取相冊資料。

沒有 JavaScript 套件依賴，因此不需要 `npm install`。建置產物 `dist/` 已被 Git 忽略，不要提交。若 Python/Pillow 缺少或照片損壞，建置會停止；不會默默發布缺圖版本。

## GitHub Pages 首次設定

1. 建立公開 GitHub 倉庫 `weiyang-guild`，預設分支為 `main`。
2. 將本資料夾的內容放在倉庫根目錄。`.github/workflows/pages.yml` 必須一併上傳；GitHub 網頁上傳可能略過隱藏檔案，首次建議使用 Git 推送完整專案。
3. 倉庫 Settings → Pages → Build and deployment → Source 選擇 GitHub Actions。
4. 至 Actions 執行「Build and deploy guild website」。首次提交若在啟用 Pages 前失敗，完成設定後選擇 Re-run all jobs。
5. 先開啟 GitHub 提供的 Pages 測試網址，確認首頁、相冊、照片分享與兩種語言都正常，再切換自己的域名。

正式發布只由 `main` 的 push 或手動工作流程觸發；Pull Request 只執行檢查，不發布。建置與部署分開執行，只有部署階段取得 Pages 寫入權限；不需要在程式內放 GitHub Token。

## 沿用 guild.owoj3.com

此倉庫已啟用 GitHub Pages，網站已綁定 `guild.owoj3.com`，DNS 的 `guild` CNAME 目標為 `work110.github.io`。HTTPS 憑證與 Enforce HTTPS 狀態可在倉庫 Settings → Pages 查看。

以下保留域名重新綁定或日後遷移時的順序：

1. 確認新的 GitHub Pages 測試網址正常。
2. 在 Pages 設定填入 `guild.owoj3.com`，完成 GitHub 要求的域名驗證。
3. 將 GoDaddy 中 `guild` 的 CNAME 從 `custom-domains.chatgpt.site` 改成 GitHub 所指定的 `<GitHub帳號>.github.io`，不要包含倉庫名稱或 `https://`。
4. 等待 GitHub DNS 檢查與 HTTPS 憑證成功，啟用 Enforce HTTPS，再以域名確認頁面。

在新站成功前，保留原本 Sites 網站與 DNS 設定。若要退回舊站，將 `guild` 的 CNAME 改回 `custom-domains.chatgpt.site`，並確認 Sites 自訂域名綁定仍有效。

網站保留 `.html` 正式頁面，並產生 `/weekly/`、`/weekly-en/`、`/en/` 的轉接頁，保留舊書籤的參數與指定照片。所有資源使用相對路徑，同時支援 GitHub 倉庫子路徑和自訂域名。

## 維護位置

| 內容 | 檔案 |
| --- | --- |
| 中文首頁與區域順序 | `src/index.html` |
| 中文每週精彩頁面 | `src/weekly.html` |
| 英文文案對照 | `src/en-translations.json` |
| 首頁互動與分類英文名稱 | `src/app.js` |
| 週相冊與分享 | `src/weekly.js`、`src/weekly-ui.js` |
| 每週日程、時區與今日活動窗 | `src/schedule-data.js`、`src/schedule.js`、`src/schedule.css` |
| Discord 與 PV 連結、照片來源 | `site.config.json` |
| 版型 | `src/style.css`、`src/weekly.css` |
| 發布流程 | `.github/workflows/pages.yml` |

每次建置會替 CSS 與 JavaScript 加版本參數，減少訪客看到舊版介面的情況。變更中文文案時，請同步更新英文對照；新增分類時，可在 `src/app.js` 補上英文分類名稱。

網站目前約 92 MiB。照片量持續增加時需留意 GitHub Pages 的 1 GB 成品限制；不適合永久無上限地堆放原圖，日後可接獨立圖片儲存空間。

## 官方參考

- [GitHub Pages 自訂 Actions 工作流程](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
- [自訂域名](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)
- [容量限制](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)

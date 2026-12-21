# 論劍長歌

原創繁體中文武俠論劍網頁遊戲。玩家在互動江湖城鎮行走，以九宮配招編排武學，登上華山擂台與五十位高手對決，並可助威押注、查看戰鬥解析。

線上遊玩（合併至 `main` 並啟用 GitHub Pages 後）：[https://qq15155415-max.github.io/lunjian-changge/](https://qq15155415-max.github.io/lunjian-changge/)

## 遊玩

```bash
npm install
npm run dev
```

支援電腦與手機直向畫面。進度與人物外觀會自動存於瀏覽器本機。

## 系統

- 互動江湖城鎮：地標、十八形貌遊俠、茶樓動態與江湖互動
- 六格配招（出招外功 4、身法輕功 1、運功內功 1）、武庫、六階武學品階與一百五十級動態武學
- Lv.1 開局僅持白／綠入門武學，其後經章節、門派、開服慶典與藏經閣逐步取得藍紫金紅與自創神功
- 易容創角：俠名、稱號、頭像庫、十八種全身形貌、真氣與頭像框
- 手繪國風全身戰鬥立繪，左右對陣自動面向彼此；戰鬥中以 12 格序列幀演出近戰揮砍與內功結印，待機仍用完整立繪
- 六章江湖歷練主線五十關，並有離線掛機歷練收益
- 經脈衝穴、十二大門派、背包開箱與裝備強化
- 華山論劍、助威押注與戰鬥解析

## GitHub Pages

Vite 使用相對路徑 `base: './'`，可部署於子路徑 `/lunjian-changge/`。推送到 `main` 後，`.github/workflows/deploy.yml` 會建置並以 `actions/upload-pages-artifact@v3` 與 `actions/deploy-pages@v4` 發佈 `dist/`。

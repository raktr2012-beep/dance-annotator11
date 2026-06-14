# ダンス解説メーカー 🎬♪

ダンスの動画にわかりやすい解説をつけるアプリです。

## 機能
- 📁 スマホから動画を選んで読み込み
- 📝 テキスト解説（矢印つき）を好きな位置に配置
- ⭕ 人物をまる・しかくで囲んでハイライト
- 👩‍🏫👧 人物ごとの色分け（先生・むすめ・おともだち）
- 🐢 0.25倍速〜1倍速の速度調整・コマ送り
- 📺 2画面比較モード（おてほん vs じぶん）
- 💾 解説データの自動保存（localStorage）

## デプロイ手順

### 1. GitHubにリポジトリを作る
1. GitHub（github.com）にログイン
2. 右上の「+」→「New repository」
3. Repository name: `dance-annotator`
4. 「Create repository」をクリック

### 2. コードをプッシュ
```bash
cd dance-annotator
git init
git add .
git commit -m "initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/dance-annotator.git
git push -u origin main
```

### 3. Vercelにデプロイ
1. vercel.com にログイン
2. 「Add New Project」
3. GitHubから `dance-annotator` を選択
4. そのまま「Deploy」
5. 完了！URLが発行されます

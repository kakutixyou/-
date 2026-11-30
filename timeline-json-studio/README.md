# Timeline JSON Studio

`my-video-editor` 本体から完全独立した、JSONイベント生成専用ツール。

## セットアップ

```bash
cd timeline-json-studio
npm install
npm run dev
```

ブラウザで `http://localhost:5173` を開く。

## 使い方

1. 左ペインのタブから編集したい種別を選ぶ（字幕 / 演出 / マスク / スポンサー）
2. フォームに入力 → **「＋ タイムラインに追加」** を押す
3. 右ペインのJSONがリアルタイムで更新される
4. **「DOWNLOAD JSON」** でファイルを保存
5. 保存したファイルを本体の `projects/<project-id>/timeline-events.json` に配置

## ディレクトリ構成

```
timeline-json-studio/
├── src/
│   ├── types/
│   │   └── timeline-events.types.ts  ← 本体と共有予定の型（仮置き）
│   ├── editors/
│   │   ├── CaptionEditor.tsx   字幕・フォント・アニメーション設定
│   │   ├── EffectEditor.tsx    パーティクル・オーバーレイ・映像エフェクト
│   │   ├── MaskEditor.tsx      ドラッグ＆ドロップでマスク座標を配置
│   │   └── SponsorEditor.tsx   スポンサー表示時間管理
│   ├── preview/
│   │   └── JsonPreview.tsx     シンタックスハイライト付きJSONプレビュー
│   ├── simulator/
│   │   └── EffectSimulator.tsx 演出プレビュー（準備中）
│   └── export/
│       └── ExportButton.tsx    JSONダウンロード / クリップボードコピー
├── package.json
├── vite.config.ts
└── tsconfig.json
```

## 本体との型共有（将来）

現在は `src/types/timeline-events.types.ts` に型を仮置きしている。
将来はモノレポ構成にして `shared/types/` から直接インポートする予定。

```
my-video-editor/
├── shared/types/timeline-events.types.ts  ← Single Source of Truth
├── editor-app/     ← 本体
└── json-studio/    ← このツール
```

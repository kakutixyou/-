# Blender Character Studio

ブラウザー上でキャラクターの基本設定を編集し、Blender連携用のJSONとして書き出すための小さなスタジオです。設定は `src/types/character.types.ts` の型を基準にしています。

## 起動

```bash
cd blender-character-studio
npm install
npm run dev
```

## 現在の機能

- 外見、体格、表情、ポーズの編集
- CSSベースのキャラクタープレビュー（入力に応じて即時更新）
- 現在のキャラクター設定を整形済みJSONとしてダウンロード

`blender/` の生成・リグ・アニメーション処理との接続は次の開発ステップです。ブラウザ側のJSONをBlenderスクリプトへ渡す共通スキーマとして拡張できます。

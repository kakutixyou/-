# Blender Character Studio

動画編集用キャラクターを、既存アプリとは独立したツールとして立体化するための最小構成です。
ブラウザはJSONを編集し、BlenderはそのJSONを読み取ってシンプルなキャラクターを生成します。

## 現在の範囲

- 体格・肌・髪・服・表情・ポーズをJSONで管理
- Blenderでプリミティブから簡易キャラクターを生成
- JSONサンプルを読み込むスクリプトを提供
- 動画編集アプリ本体への統合は行わない

## フォルダー構成

```text
blender-character-studio/
├── README.md
├── examples/
│   └── character.json
└── blender/
    └── generate_character.py
```

## 使用方法

Blenderのテキストエディターでスクリプトを開きます。

```python
CHARACTER_JSON = "/absolute/path/to/examples/character.json"
```

`CHARACTER_JSON` を環境に合わせて変更し、スクリプトを実行してください。
`name`、色、表情、ポーズが反映された簡易キャラクターがシーンに作成されます。

## 次に追加するもの

- JSONのブラウザ編集画面
- 表情用シェイプキー
- ポーズ用ボーンまたはArmature
- GLB/FBX/.blendへの書き出し
- 動画解析結果からの自動設定

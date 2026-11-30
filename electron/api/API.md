# Timeline Events API

Electronが起動すると **http://localhost:3001** でHTTPサーバーが立ち上がります。

UIが壊れても、アプリがクラッシュしても（サーバーが生きていれば）
`curl` や Postman でデータを直接救出・編集できます。

---

## エンドポイント一覧

### 生存確認
```
GET http://localhost:3001/healthz
```
```json
{ "ok": true, "data": { "status": "ok", "port": 3001 } }
```

---

### 全イベント取得
```
GET http://localhost:3001/api/events/{projectId}
```
```bash
curl http://localhost:3001/api/events/my-first-project
```

---

### 全イベント上書き保存
```
PUT http://localhost:3001/api/events/{projectId}
Content-Type: application/json
```
```bash
curl -X PUT http://localhost:3001/api/events/my-first-project \
  -H "Content-Type: application/json" \
  -d @timeline-events.json
```

---

### 1イベント追加
```
POST http://localhost:3001/api/events/{projectId}/event
```
```bash
# 字幕を追加する例
curl -X POST http://localhost:3001/api/events/my-first-project/event \
  -H "Content-Type: application/json" \
  -d '{
    "kind":     "caption",
    "id":       "cap-new-001",
    "at":       12.5,
    "duration": 3.0,
    "text":     "緊急で追加したテロップ",
    "style": {
      "fontSize": 36,
      "color":    "#ff0000",
      "position": "top",
      "animation":"fade"
    }
  }'
```

---

### 1イベント更新
```
PUT http://localhost:3001/api/events/{projectId}/event/{eventId}
```
```bash
# テロップのテキストだけ変更
curl -X PUT http://localhost:3001/api/events/my-first-project/event/cap-001 \
  -H "Content-Type: application/json" \
  -d '{ "text": "修正後のテキスト", "at": 3.0 }'
```

---

### 1イベント削除
```
DELETE http://localhost:3001/api/events/{projectId}/event/{eventId}
```
```bash
curl -X DELETE http://localhost:3001/api/events/my-first-project/event/cap-001
```

---

### 指定秒にアクティブなイベントを取得
```
GET http://localhost:3001/api/events/{projectId}/at/{sec}
```
```bash
# 動画の12.5秒時点のイベントを確認
curl http://localhost:3001/api/events/my-first-project/at/12.5
```
```json
{
  "ok": true,
  "data": {
    "at": 12.5,
    "events": [
      { "kind": "caption", "id": "cap-001", "at": 10.0, "duration": 4.0, "text": "..." }
    ]
  }
}
```

---

## イベントの種類（`kind` フィールド）

| kind | 説明 | 必須フィールド |
|---|---|---|
| `caption` | 字幕テロップ | `id, at, duration, text` |
| `effect`  | 映像演出     | `id, at, effect`         |
| `chapter` | チャプター区切り | `id, at, title`       |
| `sponsor` | スポンサーバナー | `id, at, duration, name` |

## effect の種類（`effect` フィールド）

| 値 | 説明 |
|---|---|
| `fade-in` / `fade-out` | フェード |
| `zoom`         | ズームイン/アウト (`params.scale`) |
| `shake`        | 画面シェイク |
| `flash`        | フラッシュ |
| `blur`         | ブラー (`params.intensity`) |
| `color-grade`  | カラーグレード (`params.saturation`, `params.contrast`) |
| `glitch`       | グリッチノイズ |
| `bgm-change`   | BGM切り替え (`params.path`, `params.fadeMs`) |
| `layout-change`| レイアウト変更 (`params.layout: 'grid-2'` 等) |
| `lower-third`  | ニュース風テロップバー |
| `sponsor-show` / `sponsor-hide` | スポンサーバナーON/OFF |
| `blender-render` | Blender合成 |
| `unity-params` | Unityへパラメータ送信 (`params.lightIntensity` 等) |
| `custom`       | 自由定義（`params`を自由に使う） |

---

## トラブル時の救出手順

### 1. アプリのUIが固まった・クラッシュした
```bash
# サーバーが生きているか確認
curl http://localhost:3001/healthz

# 生きていればデータをローカルに保存
curl http://localhost:3001/api/events/my-first-project > backup.json
```

### 2. 誤ったデータを流し込んでしまった
```bash
# バックアップから復元
curl -X PUT http://localhost:3001/api/events/my-first-project \
  -H "Content-Type: application/json" \
  -d @backup.json
```

### 3. 特定のイベントだけ緊急修正
```bash
# まず全イベントを確認して id を探す
curl http://localhost:3001/api/events/my-first-project | python3 -m json.tool

# 該当イベントを修正
curl -X PUT http://localhost:3001/api/events/my-first-project/event/{id} \
  -H "Content-Type: application/json" \
  -d '{ "at": 5.0, "text": "修正後" }'
```

// ============================================================
// src/types/timeline-events.types.ts
// 本体アプリ（my-video-editor）と共有予定の型定義
// 現在はここに仮置き → 将来 shared/types/ から import に移行
// ============================================================

export type EffectType =
  | 'cut' | 'fade-in' | 'fade-out' | 'zoom' | 'shake' | 'flash'
  | 'blur' | 'color-grade' | 'glitch' | 'sound-effect' | 'bgm-change'
  | 'layout-change' | 'lower-third' | 'sponsor-show' | 'sponsor-hide'
  | 'blender-render' | 'unity-params' | 'custom'
  | 'particle' | 'mask' | 'color-overlay' | 'css-filter'
  | 'speed-ramp'      // スピードランプ（滑らかな再生速度変化）
  | 'color-grading'   // 高度なカラーグレーディング
  | 'transition'      // クリップ間トランジション

// ---- スピードランプ専用 params 型 ----
export type EasingType = 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out' | 'cubic-bezier'

export interface SpeedRampParams {
  startSpeed:  number      // 開始速度倍率 (例: 1.0)
  endSpeed:    number      // 到達速度倍率 (例: 0.2)
  easing:      EasingType
  bezierX1?:   number      // cubic-bezier 用
  bezierY1?:   number
  bezierX2?:   number
  bezierY2?:   number
}

// ---- カラーグレーディング専用 params 型 ----
export interface ColorGradingParams {
  temperature:  number   // 色温度   -100 〜 +100 (default 0)
  tint:         number   // 色合い   -100 〜 +100 (default 0)
  exposure:     number   // 露出     -5.0 〜 +5.0 (default 0)
  contrast:     number   // コントラスト -100 〜 +100 (default 0)
  highlights:   number   // ハイライト   -100 〜 +100 (default 0)
  shadows:      number   // シャドウ     -100 〜 +100 (default 0)
  whites:       number   // ホワイト     -100 〜 +100 (default 0)
  blacks:       number   // ブラック     -100 〜 +100 (default 0)
  saturation:   number   // 彩度     -100 〜 +100 (default 0)
  vibrance:     number   // 自然な彩度 -100 〜 +100 (default 0)
  sharpness:    number   // シャープネス 0 〜 100 (default 0)
}

// ---- トランジション専用 params 型 ----
export type TransitionType =
  | 'crossfade'
  | 'wipe-left' | 'wipe-right' | 'wipe-up' | 'wipe-down'
  | 'zoom-in'   | 'zoom-out'
  | 'slide-left'| 'slide-right'
  | 'dissolve'
  | 'flash'
  | 'spin'
  | 'glitch-cut'

export interface TransitionParams {
  type:          TransitionType
  durationMs:    number    // トランジション時間（ミリ秒）
  easing:        EasingType
  fromClipId?:   string
  toClipId?:     string
}

export type ParticleShape = 'diamond' | 'circle' | 'star' | 'sakura' | 'heart'

export interface CaptionStyle {
  fontFamily?: string
  fontSize?: number
  color?: string
  backgroundColor?: string
  position?: 'top' | 'center' | 'bottom'
  animation?: 'fade' | 'slide' | 'typewriter' | 'none'
}

export interface CaptionEvent {
  kind: 'caption'
  id: string
  at: number
  duration: number
  text: string
  style?: CaptionStyle
}

export interface EffectEvent {
  kind: 'effect'
  id: string
  at: number
  duration?: number
  effect: EffectType
  params?: Record<string, string | number | boolean>
}

export interface ChapterEvent {
  kind: 'chapter'
  id: string
  at: number
  title: string
  color?: string
}

export interface SponsorEvent {
  kind: 'sponsor'
  id: string
  at: number
  duration: number
  name: string
  logoPath?: string
  position?: 'top' | 'bottom' | 'corner-tl' | 'corner-tr' | 'corner-bl' | 'corner-br'
  opacity?: number
}

export type TimelineEvent =
  | CaptionEvent
  | EffectEvent
  | ChapterEvent
  | SponsorEvent

export interface TimelineEventsFile {
  version: '1.0'
  projectId: string
  updatedAt: string
  events: TimelineEvent[]
}

// ============================================================
// 追加型定義: TextAnimation / BeatSync / Camera3D
// ============================================================

// ---- EffectType 拡張 (EffectTypeに追記が必要 → 下記参照) ----
// 'text-animation' | 'beat-sync' | 'camera-3d'

// ---- テキストアニメーション ----
export type TAPresetType =
  | 'typewriter'       // 1文字ずつ表示
  | 'bounce-drop'      // バウンドしながら落下
  | 'random-fade'      // ランダムな順でフェード
  | 'wave'             // 波のように揺れながら登場
  | 'spin-in'          // 各文字がスピンしながら登場
  | 'slide-up'         // 下から滑り上がる
  | 'scatter'          // バラバラな位置から集まる
  | 'glitch-reveal'    // グリッチノイズから現れる

export interface TACharEvent {
  charIndex:   number   // 何文字目か（0始まり）
  char:        string   // 文字そのもの
  delay:       number   // 登場遅延（秒）
  duration:    number   // この文字のアニメ時間（秒）
  startX:      number   // 開始X offset (px)
  startY:      number   // 開始Y offset (px)
  startRot:    number   // 開始回転角（度）
  startScale:  number   // 開始スケール
  startOpacity:number   // 開始不透明度 0〜1
  easing:      EasingType
}

export interface TextAnimationParams {
  text:         string
  preset:       TAPresetType
  fontFamily?:  string
  fontSize?:    number
  color?:       string
  position?:    'top' | 'center' | 'bottom'
  charDuration: number   // 1文字あたりのアニメ時間（秒）
  stagger:      number   // 文字間の時間差（秒）
  spread?:      number   // scatter/bounce用: 登場前の散らばり量（px）
  bounce?:      number   // bounce-drop用: バウンド高さ
  chars:        TACharEvent[]   // 自動生成されたキャラデータ配列
}

// ---- 音ハメ（BeatSync） ----
export type BeatDivision = '4beat' | '8beat' | '16beat' | 'offbeat' | 'custom'
export type BeatEffectType = 'zoom' | 'shake' | 'flash' | 'cut' | 'color-flash' | 'blur-pulse'

export interface BeatEvent {
  beat:      number   // 何拍目か（1始まり）
  at:        number   // 絶対時刻（秒）
  barIndex:  number   // 何小節目
  beatIndex: number   // 小節内での拍位置
  strong:    boolean  // 強拍かどうか
}

export interface BeatSyncParams {
  bpm:          number
  startAt:      number
  bars:         number         // 何小節分生成するか
  division:     BeatDivision
  effect:       BeatEffectType
  strongEffect: BeatEffectType  // 強拍（1拍目）専用エフェクト
  customBeats?: number[]        // custom時の拍オフセット配列
  beats:        BeatEvent[]     // 自動生成された拍タイミング配列
}

// ---- 3Dカメラ制御 ----
export type CameraPreset =
  | 'push-in'          // 被写体にゆっくり寄る
  | 'pull-out'         // 引いてシーン全体を見せる
  | 'orbit-right'      // 被写体を右回りで周回
  | 'orbit-left'       // 左回り周回
  | 'crane-up'         // 低い位置から上昇
  | 'crane-down'       // 上から下降
  | 'dutch-tilt'       // カメラを傾けながら移動
  | 'helicopter'       // 真上から鳥瞰
  | 'whip-pan'         // 激速パン
  | 'dolly-zoom'       // ドリーズーム（ヒッチコック効果）
  | 'custom'

export interface Vec3 {
  x: number
  y: number
  z: number
}

export interface CameraKeyframe {
  time:       number   // 0〜1（正規化時刻）
  position:   Vec3     // カメラ位置
  target:     Vec3     // 注視点
  roll:       number   // ロール角（度）
  fov:        number   // 画角（度）
  easing:     EasingType
}

export interface Camera3DParams {
  preset:      CameraPreset
  duration:    number            // カメラワーク全体の時間（秒）
  easing:      EasingType
  keyframes:   CameraKeyframe[]  // 自動生成されたキーフレーム配列
  blenderExport?: boolean        // Blender向け形式で出力するか
}

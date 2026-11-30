// ============================================================
// shared/types/timeline-events.types.ts
// ★ Single Source of Truth — studio / renderer 両方がここを参照
// ============================================================

// ============================================================
// EffectType — 全エフェクト種別
// ============================================================
export type EffectType =
  | 'cut' | 'fade-in' | 'fade-out' | 'zoom' | 'shake' | 'flash'
  | 'blur' | 'color-grade' | 'glitch' | 'sound-effect' | 'bgm-change'
  | 'layout-change' | 'lower-third' | 'sponsor-show' | 'sponsor-hide'
  | 'blender-render' | 'unity-params' | 'custom'
  | 'particle' | 'mask' | 'color-overlay' | 'css-filter'
  | 'speed-ramp'
  | 'color-grading'
  | 'transition'
  | 'text-animation'
  | 'beat-sync'
  | 'color-flash'
  | 'blur-pulse'
  | 'camera-3d'

// ============================================================
// ★ NEW: CaptionEffect — 字幕エフェクト
// ============================================================
export type CaptionEffectType = 'wind' | 'glow' | 'wave' | 'gradient' | 'blur' | 'shadow' | 'particles' | 'shimmer'

export interface CaptionEffect {
  id: string
  type: CaptionEffectType
  startTime: number      // キャプション内での相対時間（秒）
  duration: number       // エフェクト継続時間（秒）
  intensity: number      // 0-1の強度
  color?: string         // エフェクトカラー
  params?: Record<string, string | number | boolean> // タイプ別パラメータ
}

// ============================================================
// 共通ユーティリティ型
// ============================================================
export type EasingType = 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out' | 'cubic-bezier'

// ============================================================
// イベント本体
// ============================================================
export interface CaptionStyle {
  fontFamily?:      string
  fontSize?:        number
  color?:           string
  backgroundColor?: string
  position?:        'top' | 'center' | 'bottom'
  animation?:       'fade' | 'slide' | 'typewriter' | 'none'
  effects?:         CaptionEffect[]  // ★ 字幕エフェクト追加
}

// shared/types/timeline-events.types.ts 内の CaptionEvent
export interface CaptionEvent {
  kind: 'caption'
  id: string
  at: number       // 開始時間 (秒)
  duration: number // 表示時間 (秒)
  text: string
  style?: CaptionStyle
  isAutoDuration?: boolean
}

export interface EffectEvent {
  kind:      'effect'
  id:        string
  at:        number
  duration?: number
  effect:    EffectType
  params?:   Record<string, string | number | boolean>
}

export interface ChapterEvent {
  kind:   'chapter'
  id:     string
  at:     number
  title:  string
  color?: string
}

export interface SponsorEvent {
  kind:      'sponsor'
  id:        string
  at:        number
  duration:  number
  name:      string
  logoPath?: string
  position?: 'top' | 'bottom' | 'corner-tl' | 'corner-tr' | 'corner-bl' | 'corner-br'
  opacity?:  number
}

// ============================================================
// ★ NEW: AudioEvent（BGMフェード / SE / ボイスオーバー / 音量オートメーション）
// ============================================================
export type AudioTrackType = 'bgm' | 'se' | 'voice' | 'automation'

export interface AudioBgmParams {
  src:         string
  volume:      number
  fadeInMs:    number
  fadeOutMs:   number
  loop?:       boolean
  startOffsetMs?: number
}

export interface AudioSeParams {
  src:      string
  volume:   number
  pitch?:   number
}

export interface AudioVoiceParams {
  src:       string
  volume:    number
  fadeInMs?: number
  fadeOutMs?: number
  transcript?: string
}

export interface AudioVolumeKeyframe {
  t:      number
  volume: number
  easing: EasingType
}

export interface AudioAutomationParams {
  trackId:   string
  keyframes: AudioVolumeKeyframe[]
}

export type AudioParams =
  | ({ type: 'bgm' }         & AudioBgmParams)
  | ({ type: 'se' }          & AudioSeParams)
  | ({ type: 'voice' }       & AudioVoiceParams)
  | ({ type: 'automation' }  & AudioAutomationParams)

export interface AudioEvent {
  kind:     'audio'
  id:       string
  at:       number
  duration: number
  audio:    AudioParams
}

// ============================================================
// TimelineEvent union（AudioEvent追加）
// ============================================================
export type TimelineEvent =
  | CaptionEvent
  | EffectEvent
  | ChapterEvent
  | SponsorEvent
  | AudioEvent

export interface TimelineEventsFile {
  version:   '1.0'
  projectId: string
  updatedAt: string
  events:    TimelineEvent[]
}

// ============================================================
// SpeedRamp params
// ============================================================
export interface SpeedRampParams {
  startSpeed: number
  endSpeed:   number
  easing:     EasingType
  bezierX1?:  number
  bezierY1?:  number
  bezierX2?:  number
  bezierY2?:  number
}

// ============================================================
// ColorGrading params
// ============================================================
export interface ColorGradingParams {
  temperature: number
  tint:        number
  exposure:    number
  contrast:    number
  highlights:  number
  shadows:     number
  whites:      number
  blacks:      number
  saturation:  number
  vibrance:    number
  sharpness:   number
}

// ============================================================
// Transition params
// ============================================================
export type TransitionType =
  | 'crossfade'
  | 'wipe-left' | 'wipe-right' | 'wipe-up' | 'wipe-down'
  | 'zoom-in'   | 'zoom-out'
  | 'slide-left'| 'slide-right'
  | 'dissolve'  | 'flash'
  | 'spin'      | 'glitch-cut'

export interface TransitionParams {
  type:        TransitionType
  durationMs:  number
  easing:      EasingType
  fromClipId?: string
  toClipId?:   string
}

// ============================================================
// TextAnimation params
// ============================================================
export type TAPresetType =
  | 'typewriter' | 'bounce-drop' | 'random-fade' | 'wave'
  | 'spin-in'    | 'slide-up'    | 'scatter'      | 'glitch-reveal'

export interface TACharEvent {
  charIndex:    number
  char:         string
  delay:        number
  duration:     number
  startX:       number
  startY:       number
  startRot:     number
  startScale:   number
  startOpacity: number
  easing:       EasingType
}

export interface TextAnimationParams {
  text:         string
  preset:       TAPresetType
  fontFamily?:  string
  fontSize?:    number
  color?:       string
  position?:    'top' | 'center' | 'bottom'
  charDuration: number
  stagger:      number
  spread?:      number
  bounce?:      number
  chars:        TACharEvent[]
}

// ============================================================
// BeatSync params
// ============================================================
export type BeatDivision   = '4beat' | '8beat' | '16beat' | 'offbeat' | 'custom'
export type BeatEffectType = 'zoom' | 'shake' | 'flash' | 'cut' | 'color-flash' | 'blur-pulse'

export interface BeatEvent {
  beat:      number
  at:        number
  barIndex:  number
  beatIndex: number
  strong:    boolean
}

export interface BeatSyncParams {
  bpm:          number
  startAt:      number
  bars:         number
  division:     BeatDivision
  effect:       BeatEffectType
  strongEffect: BeatEffectType
  customBeats?: number[]
  beats:        BeatEvent[]
}

// ============================================================
// Camera3D params
// ============================================================
export type CameraPreset =
  | 'push-in' | 'pull-out'
  | 'orbit-right' | 'orbit-left'
  | 'crane-up'    | 'crane-down'
  | 'dutch-tilt'  | 'helicopter'
  | 'whip-pan'    | 'dolly-zoom'
  | 'custom'

export interface Vec3 { x: number; y: number; z: number }

export interface CameraKeyframe {
  time:     number
  position: Vec3
  target:   Vec3
  roll:     number
  fov:      number
  easing:   EasingType
}

export interface Camera3DParams {
  preset:         CameraPreset
  duration:       number
  easing:         EasingType
  keyframes:      CameraKeyframe[]
  blenderExport?: boolean
}

// ============================================================
// Particle params
// ============================================================
export type ParticleShape = 'diamond' | 'circle' | 'star' | 'sakura' | 'heart'

export interface ParticleParams {
  shape:         ParticleShape
  count:         number
  color:         string | string[]
  size:          number
  sizeVariance?: number
  spread?:       'top' | 'bottom' | 'left' | 'right' | 'center' | 'random'
  velocityX?:    number
  velocityY?:    number
  gravity?:      number
  wind?:         number
  rotate?:       boolean
  fadeOut?:      boolean
}

// ============================================================
// Mask params
// ============================================================
export interface MaskParams {
  x:             number
  y:             number
  width:         number
  height:        number
  unit:          'px' | '%'
  color?:        string
  blur?:         number
  borderRadius?: number
  label?:        string
}

export interface SubtitleEvent {
  id: string;
  type: 'caption';
  text: string;
  start: number;
  end: number;
  duration: number;
  style?: {
    fontSize: number;
    color: string;
  };
}
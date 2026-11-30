// ============================================================
// shared/types/ipc.types.ts
// IPC通信の引数・戻り値を型で縛る
// preload.ts / ipc/*.handler.ts / electron.d.ts の3箇所で参照
// ============================================================

import type { Project, Asset, Caption } from './project.types'

// 汎用レスポンス
export interface IPCResult<T = void> {
  ok: boolean
  data?: T
  error?: string
}

// ---- ファイル ----
export interface OpenDialogResult {
  canceled: boolean
  filePaths: string[]
}

export interface SaveProjectArgs {
  project: Project
  outputPath: string
}

// ---- FFmpeg書き出し ----
export type ExportFormat = 'mp4' | 'mov' | 'webm' | 'gif'

export interface ExportArgs {
  project: Project
  outputPath: string
  format: ExportFormat
  resolution: { width: number; height: number }
  fps: number
  bitrate: string   // 例: '8M'
}

export interface ExportProgress {
  percent: number       // 0〜100
  currentTime: number   // 現在の書き出し時間（秒）
  totalTime: number     // 総尺（秒）
  fps: number
  speed: string         // 例: '2.4x'
}

// ---- Python / AI ----
export interface TranscribeArgs {
  audioPath: string
  language?: string          // 'ja' | 'en' など
  model?: 'tiny' | 'base' | 'small' | 'medium' | 'large'
}

export interface TranscribeSegment {
  start: number
  end: number
  text: string
}

export interface TranscribeResult {
  segments: TranscribeSegment[]
}

export interface SceneDetectResult {
  timestamps: number[]       // シーン切り替わりの秒数リスト
}

export interface BlenderRenderArgs {
  scenePath: string
  outputPath: string
  frameStart: number
  frameEnd: number
  params: {
    color?: string
    intensity?: number
    cameraAngle?: number
    [key: string]: unknown
  }
}

export interface BlenderProgress {
  frame: number
  totalFrames: number
  percent: number
}

// ---- Unity ----
export interface UnityParams {
  particleAmount?: number
  lightIntensity?: number
  cameraAngle?: number
  [key: string]: number | string | boolean | undefined
}

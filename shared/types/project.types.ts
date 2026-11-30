// ============================================================
// shared/types/project.types.ts
// ElectronとReact両方から参照される「共通言語」
// ============================================================
// import { create } from 'zustand';
// import { produce } from 'immer';
// import { ProjectState } from '../types/project.types';
export type AssetType = 'video' | 'audio' | 'image'

export interface Asset {
  id: string
  name: string
  type: AssetType
  path: string
  duration?: number
  width?: number
  height?: number
  thumbnail?: string
  createdAt: string
  
}

export interface TimelineClip {
  id: string
  assetId: string
  trackIndex: number
  startTime: number
  endTime: number
  trimStart: number
  trimEnd: number
  volume: number
  opacity: number
}

// 💡 ここから追加: Trackの明確なルールを定義
export type TrackType = 'video' | 'audio' | 'caption' | 'overlay'

export interface Track {
  id: string
  name: string
  type: TrackType
  clips: TimelineClip[]
}
export interface CaptionStyle {
  fontFamily: string
  fontSize: number
  color: string
  backgroundColor?: string
  position: 'top' | 'center' | 'bottom'
  animation?: 'fade' | 'slide' | 'typewriter' | 'none'
}

export interface Caption {
  id: string
  text: string
  startTime: number
  endTime: number
  style: CaptionStyle
}

export interface Chapter {
  id: string
  title: string
  startTime: number
  color?: string
}

export interface SponsorBanner {
  id: string
  name: string
  logoPath?: string
  url?: string
  startTime: number
  endTime: number
  position: 'top' | 'bottom' | 'corner-tl' | 'corner-tr' | 'corner-bl' | 'corner-br'
  opacity: number
}

export type LayoutType = 'single' | 'grid-2' | 'grid-4' | 'pip' | 'manga'

export interface LayoutConfig {
  type: LayoutType
  clipPaths?: string[]
  gridTemplate?: string
}

export interface ProjectSettings {
  resolution: { width: number; height: number }
  fps: number
  sampleRate: number
  theme: 'dark' | 'light'
  fontFamily: string
  accentColor: string
  videoPath?:  string;
  name: string;

}

export interface Project {
  id: string
  name: string
  createdAt: string
  updatedAt: string
  settings: ProjectSettings
  assets: Asset[]
  tracks: Track[]          // 💡 修正: TimelineClip[][] から Track[] に変更
  captions: Caption[]
  chapters: Chapter[]
  sponsors: SponsorBanner[]
  layout: LayoutConfig
  totalDuration: number
}


// // renderer/src/store/project.store.ts
// import { create } from 'zustand';
// import { produce } from 'immer';
// import { Project, Caption, Track } from '../../shared/types/project.types'; // パスは適宜調整してください

// // 1. Storeの型定義（データであるProject型に、更新用の関数＝アクションを追加）
// interface ProjectStore extends Project {
//   // --- Actions ---
//   updateProjectName: (name: string) => void;
//   updateCaptionText: (captionId: string, newText: string) => void;
//   updateTrackOpacity: (trackId: string, clipId: string, opacity: number) => void;
//   // 必要に応じてアクションを追加していきます
// }

// // 2. Zustandストアの作成
// export const useProjectStore = create<ProjectStore>((set) => ({
//   // --- 初期状態 (Project型の必須プロパティをすべて埋める) ---
//   id: crypto.randomUUID(), // 新規作成時のID生成
//   name: '新しいプロジェクト',
//   createdAt: new Date().toISOString(),
//   updatedAt: new Date().toISOString(),
//   settings: {
//     resolution: { width: 1920, height: 1080 },
//     fps: 60,
//     sampleRate: 48000,
//     theme: 'dark',
//     fontFamily: 'dela',
//     accentColor: '#ff3c5a',
//     name: '新しいプロジェクト',
//   },
//   assets: [],
//   tracks: [],
//   captions: [],
//   chapters: [],
//   sponsors: [],
//   layout: { type: 'single' },
//   totalDuration: 0,

//   // --- 更新関数 (Actions) ---
//   // Immerの `produce` を使うことで、直接代入するような直感的な書き方ができます

//   updateProjectName: (name) =>
//     set(produce((state: ProjectStore) => {
//       state.name = name;
//       state.settings.name = name;
//       state.updatedAt = new Date().toISOString(); // 更新日時も自動で書き換える
//     })),

//   // 💡 字幕の更新が非常にシンプルに書けます
//   updateCaptionText: (captionId, newText) =>
//     set(produce((state: ProjectStore) => {
//       const caption = state.captions.find(c => c.id === captionId);
//       if (caption) {
//         caption.text = newText;
//         state.updatedAt = new Date().toISOString();
//       }
//     })),

//   // 💡 ネストが深い Track 内の Clip の更新も Immer なら簡単です
//   updateTrackOpacity: (trackId, clipId, opacity) =>
//     set(produce((state: ProjectStore) => {
//       const track = state.tracks.find(t => t.id === trackId);
//       if (track) {
//         const clip = track.clips.find(c => c.id === clipId);
//         if (clip) {
//           clip.opacity = Math.max(0, Math.min(1, opacity)); // 0~1の範囲に収める安全対策
//           state.updatedAt = new Date().toISOString();
//         }
//       }
//     }))
// }));
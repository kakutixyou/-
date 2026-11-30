// ============================================================
// electron/preload.ts
// ============================================================
import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '../shared/constants/ipc-channels'
import type {
  OpenDialogResult,
  SaveProjectArgs,
  ExportArgs,
  ExportProgress,
  TranscribeArgs,
  TranscribeResult,
  SceneDetectResult,
  BlenderRenderArgs,
  BlenderProgress,
  UnityParams,
  IPCResult,
} from '../shared/types/ipc.types'
import type { Project, Asset } from '../shared/types/project.types'
import type { TimelineEventsFile, TimelineEvent } from '../shared/types/timeline-events.types'

interface FileFilter {
  name: string
  extensions: string[]
}

// ★ timeline-json-studio の引数型を定義
interface TimelineJsonStudioArgs {
  projectId: string
  eventId: string
  eventKind: string
  eventData: TimelineEvent
}

contextBridge.exposeInMainWorld('api', {
  // ============================================================
  // 📂 FILE API
  // ============================================================
  file: {
    openDialog: (filters?: FileFilter[]): Promise<OpenDialogResult> =>
      ipcRenderer.invoke(IPC.FILE.OPEN_DIALOG, filters),

    loadProject: async (filePath: string): Promise<IPCResult<Project>> => {
      console.log(`🌉 [Preload] 🚀 IPC_INVOKE: FILE.LOAD_PROJECT | Path: ${filePath}`)
      const result = await ipcRenderer.invoke(IPC.FILE.LOAD_PROJECT, filePath)
      console.log(`🌉 [Preload] 📥 IPC_RESULT: FILE.LOAD_PROJECT | Success: ${result.ok}`)
      return result
    },

    saveProject: async (args: SaveProjectArgs): Promise<IPCResult> => {
      console.log(`🌉 [Preload] 🚀 IPC_INVOKE: FILE.SAVE_PROJECT | To: ${args.outputPath}`)
      const result = await ipcRenderer.invoke(IPC.FILE.SAVE_PROJECT, args)
      console.log(`🌉 [Preload] 📥 IPC_RESULT: FILE.SAVE_PROJECT | Success: ${result.ok}`)
      return result
    },

    getAssetInfo: (filePath: string): Promise<IPCResult<Asset>> =>
      ipcRenderer.invoke(IPC.FILE.GET_ASSET_INFO, filePath),

    generateThumbnail: (filePath: string, timeSec?: number): Promise<IPCResult<string>> =>
      ipcRenderer.invoke(IPC.FILE.GENERATE_THUMBNAIL, filePath, timeSec ?? 1),
  },

  // ============================================================
  // 🎬 FFMPEG API
  // ============================================================
  ffmpeg: {
    export: (args: ExportArgs): Promise<IPCResult> =>
      ipcRenderer.invoke(IPC.FFMPEG.EXPORT, args),

    trim: (args: { inputPath: string; outputPath: string; start: number; end: number }): Promise<IPCResult> =>
      ipcRenderer.invoke(IPC.FFMPEG.TRIM, args),

    merge: (clips: string[], outputPath: string): Promise<IPCResult<string>> =>
      ipcRenderer.invoke(IPC.FFMPEG.MERGE, clips, outputPath),

    cancel: (): Promise<void> =>
      ipcRenderer.invoke(IPC.FFMPEG.CANCEL),

    convertForPreview: (inputPath: string, projectId: string): Promise<IPCResult<string>> =>
      ipcRenderer.invoke(IPC.FFMPEG.CONVERT_FOR_PREVIEW, inputPath, projectId),

    onProgress: (cb: (p: ExportProgress) => void): (() => void) => {
      const handler = (_: Electron.IpcRendererEvent, p: ExportProgress) => cb(p)
      ipcRenderer.on(IPC.FFMPEG.PROGRESS, handler)
      return () => ipcRenderer.off(IPC.FFMPEG.PROGRESS, handler)
    },

    onPreviewProgress: (cb: (text: string) => void): (() => void) => {
      const handler = (_: Electron.IpcRendererEvent, text: string) => cb(text)
      ipcRenderer.on(IPC.FFMPEG.PREVIEW_PROGRESS, handler)
      return () => ipcRenderer.off(IPC.FFMPEG.PREVIEW_PROGRESS, handler)
    },
  },

  // ============================================================
  // 🐍 PYTHON API
  // ============================================================
  python: {
    transcribe: (args: TranscribeArgs): Promise<IPCResult<TranscribeResult>> =>
      ipcRenderer.invoke(IPC.PYTHON.TRANSCRIBE, args),

    sceneDetect: (videoPath: string): Promise<IPCResult<SceneDetectResult>> =>
      ipcRenderer.invoke(IPC.PYTHON.SCENE_DETECT, videoPath),

    aiSuggest: (prompt: string): Promise<IPCResult<string>> =>
      ipcRenderer.invoke(IPC.PYTHON.AI_SUGGEST, prompt),

    blenderRender: (args: BlenderRenderArgs): Promise<IPCResult<string>> =>
      ipcRenderer.invoke(IPC.PYTHON.BLENDER_RENDER, args),

    onBlenderProgress: (cb: (p: BlenderProgress) => void): (() => void) => {
      const handler = (_: Electron.IpcRendererEvent, p: BlenderProgress) => cb(p)
      ipcRenderer.on(IPC.PYTHON.BLENDER_PROGRESS, handler)
      return () => ipcRenderer.off(IPC.PYTHON.BLENDER_PROGRESS, handler)
    },

    onLog: (cb: (line: string) => void): (() => void) => {
      const handler = (_: Electron.IpcRendererEvent, line: string) => cb(line)
      ipcRenderer.on(IPC.PYTHON.LOG, handler)
      return () => ipcRenderer.off(IPC.PYTHON.LOG, handler)
    },
  },

  // ============================================================
  // ⏱️ EVENTS API
  // ============================================================
  events: {
    getAll: async (projectId: string): Promise<IPCResult<TimelineEventsFile>> => {
      console.log(`🌉 [Preload] 🚀 IPC_INVOKE: EVENTS.GET_ALL | Project: ${projectId}`)
      const result = await ipcRenderer.invoke(IPC.EVENTS.GET_ALL, projectId)

      if (result.ok) {
        console.log(`🌉 [Preload] ✅ Data Received: ${result.data?.events?.length ?? 0} events found.`)
      } else {
        console.error(`🌉 [Preload] ❌ Failed to get events:`, result.error)
      }
      return result
    },

    saveAll: async (data: TimelineEventsFile): Promise<IPCResult> => {
      console.log(`🌉 [Preload] 🚀 IPC_INVOKE: EVENTS.SAVE_ALL | Events: ${data.events.length}`)
      const result = await ipcRenderer.invoke(IPC.EVENTS.SAVE_ALL, data)
      console.log(`🌉 [Preload] 📥 IPC_RESULT: EVENTS.SAVE_ALL | Success: ${result.ok}`)
      return result
    },

    add: async (projectId: string, event: TimelineEvent): Promise<IPCResult<TimelineEvent>> => {
      console.log(`🌉 [Preload] ➕ IPC_INVOKE: EVENTS.ADD | Kind: ${event.kind}`)
      const result = await ipcRenderer.invoke(IPC.EVENTS.ADD, projectId, event)
      console.log(`🌉 [Preload] ✅ IPC_RESULT: EVENTS.ADD | Success: ${result.ok}`)
      return result
    },

    update: (projectId: string, id: string, patch: Partial<TimelineEvent>): Promise<IPCResult<TimelineEvent>> =>
      ipcRenderer.invoke(IPC.EVENTS.UPDATE, projectId, id, patch),

    remove: (projectId: string, id: string): Promise<IPCResult> =>
      ipcRenderer.invoke(IPC.EVENTS.DELETE, projectId, id),

    at: (projectId: string, sec: number): Promise<IPCResult<TimelineEvent[]>> =>
      ipcRenderer.invoke(IPC.EVENTS.AT, projectId, sec),

    onChange: (cb: (file: TimelineEventsFile) => void): (() => void) => {
      const handler = (_: Electron.IpcRendererEvent, f: TimelineEventsFile) => cb(f)
      ipcRenderer.on(IPC.EVENTS.CHANGED, handler)
      return () => ipcRenderer.off(IPC.EVENTS.CHANGED, handler)
    },
  },

  // ============================================================
  // 🎮 UNITY API
  // ============================================================
  unity: {
    connect: (port?: number): Promise<IPCResult> =>
      ipcRenderer.invoke(IPC.UNITY.CONNECT, port),

    disconnect: (): Promise<void> =>
      ipcRenderer.invoke(IPC.UNITY.DISCONNECT),

    sendParams: (params: UnityParams): Promise<IPCResult> =>
      ipcRenderer.invoke(IPC.UNITY.SEND_PARAMS, params),

    startRecord: (): Promise<IPCResult> =>
      ipcRenderer.invoke(IPC.UNITY.START_RECORD),

    stopRecord: (): Promise<IPCResult<string>> =>
      ipcRenderer.invoke(IPC.UNITY.STOP_RECORD),

    getStatus: (): Promise<'connected' | 'disconnected'> =>
      ipcRenderer.invoke(IPC.UNITY.STATUS),
  },

  // ============================================================
  // 🎨 APP API
  // ============================================================
  app: {
    getVersion: (): Promise<string> =>
      ipcRenderer.invoke('app:getVersion'),

    openExternalEditor: (projectId: string, eventId: string, kind: string): Promise<IPCResult> =>
      ipcRenderer.invoke('app:open-external-editor', projectId, eventId, kind),

    openTimelineJsonStudio: async (args: TimelineJsonStudioArgs): Promise<IPCResult> => {
      console.log(`🌉 [Preload] 🚀 IPC_INVOKE: openTimelineJsonStudio | EventId: ${args.eventId}`)
      const result = await ipcRenderer.invoke('app:openTimelineJsonStudio', args)
      console.log(`🌉 [Preload] 📥 IPC_RESULT: openTimelineJsonStudio | Success: ${result.ok}`)
      return result
    },
  },
})
// ============================================================
// electron/ipc/python.handler.ts
// Pythonスクリプトの呼び出し管理
// ログはリアルタイムでrendererへプッシュ
// ============================================================
import { IpcMain, BrowserWindow, app } from 'electron'
import { spawn } from 'child_process'
import path from 'path'
import { IPC } from '../../shared/constants/ipc-channels'
import type {
  IPCResult, TranscribeArgs, TranscribeResult,
  SceneDetectResult, BlenderRenderArgs, BlenderProgress,
} from '../../shared/types/ipc.types'

export function registerPythonHandlers(ipcMain: IpcMain, getWin: () => BrowserWindow | null) {

  // ---- Whisper 音声認識 ----
  ipcMain.handle(IPC.PYTHON.TRANSCRIBE, async (_, args: TranscribeArgs): Promise<IPCResult<TranscribeResult>> => {
    try {
      const out = await runPython('ai/whisper_transcribe.py', [JSON.stringify(args)], getWin)
      return { ok: true, data: JSON.parse(out) }
    } catch (e) {
      return { ok: false, error: String(e) }
    }
  })

  // ---- シーン自動検出 ----
  ipcMain.handle(IPC.PYTHON.SCENE_DETECT, async (_, videoPath: string): Promise<IPCResult<SceneDetectResult>> => {
    try {
      const out = await runPython('ai/scene_detector.py', [videoPath], getWin)
      return { ok: true, data: { timestamps: JSON.parse(out) } }
    } catch (e) {
      return { ok: false, error: String(e) }
    }
  })

  // ---- ローカルLLM（Gemma）で提案 ----
  ipcMain.handle(IPC.PYTHON.AI_SUGGEST, async (_, prompt: string): Promise<IPCResult<string>> => {
    try {
      const out = await runPython('ai/gemma_inference.py', [prompt], getWin)
      return { ok: true, data: out.trim() }
    } catch (e) {
      return { ok: false, error: String(e) }
    }
  })

  // ---- Blenderレンダリング（進捗をリアルタイム送信） ----
  ipcMain.handle(IPC.PYTHON.BLENDER_RENDER, async (_, args: BlenderRenderArgs): Promise<IPCResult<string>> => {
    try {
      const out = await runPythonWithProgress(
        'blender/blender_controller.py',
        [JSON.stringify(args)],
        getWin,
        (line) => {
          try {
            const progress: BlenderProgress = JSON.parse(line)
            if (typeof progress.percent === 'number') {
              getWin()?.webContents.send(IPC.PYTHON.BLENDER_PROGRESS, progress)
            }
          } catch { /* JSONでない行は無視 */ }
        }
      )
      return { ok: true, data: args.outputPath }
    } catch (e) {
      return { ok: false, error: String(e) }
    }
  })
}

// ============================================================
// Pythonスクリプトを実行しstdoutを返す
// stderrはログとしてrendererへリアルタイム送信
// ============================================================
function runPython(
  scriptRelPath: string,
  args: string[],
  getWin: () => BrowserWindow | null,
): Promise<string> {
  return runPythonWithProgress(scriptRelPath, args, getWin, () => {})
}

function runPythonWithProgress(
  scriptRelPath: string,
  args: string[],
  getWin: () => BrowserWindow | null,
  onStdoutLine: (line: string) => void,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const pythonBin = process.platform === 'win32' ? 'python' : 'python3'
    const scriptPath = app.isPackaged
      ? path.join(process.resourcesPath, 'python', scriptRelPath)
      : path.join(app.getAppPath(), 'python', scriptRelPath)

    const proc = spawn(pythonBin, [scriptPath, ...args])
    let stdout = ''
    let stderr = ''

    proc.stdout.on('data', (buf: Buffer) => {
      const text = buf.toString()
      stdout += text
      // 1行ごとにコールバック（Blender進捗用）
      text.split('\n').filter(Boolean).forEach(onStdoutLine)
    })

    proc.stderr.on('data', (buf: Buffer) => {
      const line = buf.toString()
      stderr += line
      // stderrはUIのログパネルへリアルタイム転送
      getWin()?.webContents.send(IPC.PYTHON.LOG, line)
    })

    proc.on('close', code =>
      code === 0 ? resolve(stdout.trim()) : reject(new Error(stderr || `exit code ${code}`))
    )
    proc.on('error', err => reject(new Error(`Python起動失敗: ${err.message}`)))
  })
}

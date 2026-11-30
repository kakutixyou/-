// ============================================================
// electron/ipc/ffmpeg.handler.ts
// ============================================================
import { IpcMain, BrowserWindow } from 'electron'
import { spawn, ChildProcess } from 'child_process'
import fs   from 'fs'
import path from 'path'
import { IPC } from '../../shared/constants/ipc-channels'
import type { ExportArgs, ExportProgress, IPCResult } from '../../shared/types/ipc.types'

let currentExport: ChildProcess | null = null

export function registerFFmpegHandlers(ipcMain: IpcMain, getWin: () => BrowserWindow | null) {

  // ---- プレビュー用WebM変換（新規追加） ----
  ipcMain.handle(IPC.FFMPEG.CONVERT_FOR_PREVIEW, async (
    _, inputPath: string, projectId: string
  ): Promise<IPCResult<string>> => {
    try {
      const outDir  = path.join(process.cwd(), 'projects', projectId, 'assets')
      fs.mkdirSync(outDir, { recursive: true })
      const outPath = path.join(outDir, 'preview.webm')

      // 古い変換済みファイルは削除して再変換
      if (fs.existsSync(outPath)) fs.unlinkSync(outPath)

      await runFFmpeg([
        '-y',
        '-i', inputPath,
        '-c:v', 'libvpx-vp9',   // VP9はChromium/Electronで確実に再生可能
        '-crf', '33',
        '-b:v', '0',
        '-c:a', 'libopus',
        '-b:a', '128k',
        '-deadline', 'realtime', // 変換速度優先
        '-cpu-used', '8',
        outPath,
      ], (text) => {
        // 変換進捗をRendererに送信
        getWin()?.webContents.send(IPC.FFMPEG.PREVIEW_PROGRESS, text)
      })

      // file:// URL に変換して返す
      const normalized = outPath.replace(/\\/g, '/')
      const fileUrl = normalized.startsWith('/')
        ? `file://${normalized}`
        : `file:///${normalized}`

      return { ok: true, data: fileUrl }
    } catch (e) {
      return { ok: false, error: String(e) }
    }
  })

  // ---- 最終書き出し ----
  ipcMain.handle(IPC.FFMPEG.EXPORT, async (_, args: ExportArgs): Promise<IPCResult> => {
    try {
      const ffArgs = buildExportArgs(args)
      return await new Promise<IPCResult>((resolve) => {
        currentExport = spawn('ffmpeg', ffArgs)
        currentExport.stderr?.on('data', (buf: Buffer) => {
          const progress = parseProgress(buf.toString(), args.project.totalDuration)
          if (progress) getWin()?.webContents.send(IPC.FFMPEG.PROGRESS, progress)
        })
        currentExport.on('close', code => {
          currentExport = null
          resolve(code === 0 ? { ok: true } : { ok: false, error: `FFmpeg exit ${code}` })
        })
        currentExport.on('error', err => {
          currentExport = null
          resolve({ ok: false, error: err.message })
        })
      })
    } catch (e) {
      return { ok: false, error: String(e) }
    }
  })

  // ---- トリミング ----
  ipcMain.handle(IPC.FFMPEG.TRIM, async (_, args: {
    inputPath: string; outputPath: string; start: number; end: number
  }): Promise<IPCResult> => {
    try {
      await runFFmpeg([
        '-y', '-ss', String(args.start), '-i', args.inputPath,
        '-t', String(args.end - args.start), '-c', 'copy', args.outputPath,
      ])
      return { ok: true }
    } catch (e) {
      return { ok: false, error: String(e) }
    }
  })

  // ---- 結合 ----
  ipcMain.handle(IPC.FFMPEG.MERGE, async (_, clips: string[], outputPath: string): Promise<IPCResult<string>> => {
    try {
      const listPath = path.join(path.dirname(outputPath), '_concat.txt')
      fs.writeFileSync(listPath, clips.map(c => `file '${c}'`).join('\n'))
      await runFFmpeg(['-y', '-f', 'concat', '-safe', '0', '-i', listPath, '-c', 'copy', outputPath])
      fs.unlinkSync(listPath)
      return { ok: true, data: outputPath }
    } catch (e) {
      return { ok: false, error: String(e) }
    }
  })

  // ---- キャンセル ----
  ipcMain.handle(IPC.FFMPEG.CANCEL, () => {
    currentExport?.kill('SIGTERM')
    currentExport = null
  })
}

// ============================================================
// ヘルパー
// ============================================================
function runFFmpeg(args: string[], onStderr?: (text: string) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn('ffmpeg', args)
    let stderr = ''
    proc.stderr?.on('data', (b: Buffer) => {
      const text = b.toString()
      stderr += text
      onStderr?.(text)
    })
    proc.on('close', code => code === 0 ? resolve() : reject(new Error(stderr.slice(-500))))
    proc.on('error', (e) => reject(new Error(`ffmpeg が見つかりません: ${e.message}`)))
  })
}

function buildExportArgs(args: ExportArgs): string[] {
  const { project, outputPath, format, resolution, fps, bitrate } = args
  const { width, height } = resolution
const videoClips = project.tracks[0]?.clips ?? []
  if (videoClips.length === 0) {
    return ['-y', '-f', 'lavfi', '-i', `color=black:${width}x${height}`, '-t', '1', outputPath]
  }
  const inputArgs: string[] = []
  videoClips.forEach(clip => {
    const asset = project.assets.find(a => a.id === clip.assetId)
    if (asset) inputArgs.push('-ss', String(clip.trimStart), '-t', String(clip.trimEnd - clip.trimStart), '-i', asset.path)
  })
  const filterParts   = videoClips.map((_, i) => `[${i}:v][${i}:a]`).join('')
  const filterComplex = `${filterParts}concat=n=${videoClips.length}:v=1:a=1[vout][aout]`
  const codecArgs = format === 'gif'
    ? ['-vf', `scale=${width}:-1,fps=${fps}`, '-loop', '0']
    : ['-c:v', 'libx264', '-preset', 'medium', '-b:v', bitrate, '-c:a', 'aac', '-b:a', '192k']
  return [
    '-y', ...inputArgs,
    '-filter_complex', filterComplex,
    '-map', '[vout]', '-map', '[aout]',
    '-s', `${width}x${height}`, '-r', String(fps),
    ...codecArgs, outputPath,
  ]
}

function parseProgress(text: string, totalDuration: number): ExportProgress | null {
  const timeMatch  = text.match(/time=(\d{2}):(\d{2}):(\d{2})\.(\d{2})/)
  const fpsMatch   = text.match(/fps=\s*(\d+\.?\d*)/)
  const speedMatch = text.match(/speed=\s*(\S+)/)
  if (!timeMatch) return null
  const currentTime = parseInt(timeMatch[1]) * 3600 + parseInt(timeMatch[2]) * 60 + parseInt(timeMatch[3])
  return {
    percent:     totalDuration > 0 ? Math.min(Math.round((currentTime / totalDuration) * 100), 99) : 0,
    currentTime,
    totalTime:   totalDuration,
    fps:         fpsMatch   ? parseFloat(fpsMatch[1]) : 0,
    speed:       speedMatch ? speedMatch[1]           : '0x',
  }
}
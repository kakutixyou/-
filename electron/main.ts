// ============================================================
// electron/main.ts
// ============================================================
import { app, BrowserWindow, ipcMain, protocol } from 'electron'
import path from 'path'
import fs from 'fs'
import { registerFileHandlers }   from './ipc/file.handler'
import { registerFFmpegHandlers } from './ipc/ffmpeg.handler'
import { registerPythonHandlers } from './ipc/python.handler'
import { registerUnityHandlers }  from './ipc/unity.handler'
import { registerEventsHandlers, setProjectsRoot as setEventsRoot } from './ipc/events.handler'
import { startEventsServer, stopEventsServer, setProjectsRoot as setServerRoot } from './api/events-server'
import { IPC } from '../shared/constants/ipc-channels'

const isDev = !app.isPackaged
let win: BrowserWindow | null = null

function createWindow() {
  console.log("🖥️ [Main] Creating main window...")
  win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    backgroundColor: '#0f0f1a',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webSecurity: false,
    },
  })

  win.once('ready-to-show', () => {
    console.log("✨ [Main] Main window is ready to show!")
    win?.show()
  })

  if (isDev) {
    console.log("🚀 [Main] Loading Dev Server (http://localhost:5173)...")
    win.loadURL('http://localhost:5173')
    // win.webContents.openDevTools()
  } else {
    console.log("📦 [Main] Loading Production Build...")
    win.loadFile(path.join(__dirname, '../renderer/index.html'))
  }

  win.on('closed', () => { win = null })
}

// ============================================================
// 起動オプション（動画再生のための設定）
// ============================================================
app.commandLine.appendSwitch('--autoplay-policy', 'no-user-gesture-required')
app.commandLine.appendSwitch('--enable-features', 'PlatformHEVCDecoderSupport')
app.commandLine.appendSwitch('ignore-certificate-errors')

// ============================================================
// アプリケーション起動時の処理
// ============================================================
app.whenReady().then(async () => {
  console.log("==========================================")
  console.log("🟢 [Main] Application System Booting...")
  console.log("==========================================")

  // 💡 【重要】動画を安全に表示するためのカスタムプロトコル
  protocol.registerFileProtocol('local-video', (request, callback) => {
    const url = request.url.replace('local-video://', '')
    try {
      return callback(decodeURIComponent(url))
    } catch (error) {
      console.error("❌ [Main:Protocol] Video Load Error:", error)
      return callback("404")
    }
  })
  console.log("🔒 [Main] Registered 'local-video://' protocol")

  // プロジェクトルートの設定
  const projectsRoot = isDev
    ? path.join(process.cwd(), 'projects')
    : path.join(app.getPath('userData'), 'projects')

  setEventsRoot(projectsRoot)
  setServerRoot(projectsRoot)
  console.log(`📂 [Main] Projects Root set to: ${projectsRoot}`)

  // イベントサーバーの起動
  console.log("🔌 [Main] Starting Events Server...")
  await startEventsServer()

  // メインウィンドウの作成
  createWindow()

  // IPC ハンドラーの登録
  console.log("⚙️ [Main] Registering IPC Handlers...")
  registerFileHandlers(ipcMain)
  registerFFmpegHandlers(ipcMain, () => win)
  registerPythonHandlers(ipcMain, () => win)
  registerUnityHandlers(ipcMain, () => win)
  registerEventsHandlers(ipcMain, () => win)

  // ============================================================
  // 🎵 APP IPC ハンドラー
  // ============================================================

  // ★ アプリバージョン取得
  ipcMain.handle(IPC.APP.GET_VERSION, () => app.getVersion())

  // ★ 外部エディタ（JSON Studio）を開く
  ipcMain.handle('app:open-external-editor', async (_, projectId: string, eventId: string, kind: string) => {
    console.log(`🎨 [Main:IPC] openExternalEditor requested | project: ${projectId} | event: ${eventId} | kind: ${kind}`)

    try {
      const studioWin = new BrowserWindow({
        width: 1000,
        height: 700,
        title: `詳細エディタ - ${eventId}`,
        autoHideMenuBar: true,
        backgroundColor: '#06060a',
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true,
          preload: path.join(__dirname, 'preload.js'),
        }
      })

      if (isDev) {
        const devUrl = `http://localhost:5174?projectId=${projectId}&eventId=${eventId}&kind=${kind}`
        console.log(`🚀 [Main:Studio] Loading Dev URL: ${devUrl}`)
        await studioWin.loadURL(devUrl)
      } else {
        const studioDir = path.join(process.cwd(), 'timeline-json-studio')
        const indexPath = path.join(studioDir, 'dist', 'index.html')

        console.log(`🔍 [Main:Studio] Looking for production index at: ${indexPath}`)

        if (!fs.existsSync(indexPath)) {
          console.error(`❌ [Main:Studio] Studio index.html not found at: ${indexPath}`)
          studioWin.loadURL(`data:text/html;charset=utf-8,<h2>Studio Error</h2><p>Could not find timeline-json-studio at: ${indexPath}</p>`)
          return { ok: false, error: "Studio index not found" }
        }

        console.log(`📦 [Main:Studio] Loading Production HTML with query parameters...`)
        const fileUrl = new URL(`file:///${indexPath.replace(/\\/g, '/')}`)
        fileUrl.searchParams.append('projectId', projectId)
        fileUrl.searchParams.append('eventId', eventId)
        fileUrl.searchParams.append('kind', kind)

        await studioWin.loadURL(fileUrl.href)
      }

      console.log(`✅ [Main:Studio] Studio Window opened successfully.`)
      return { ok: true }

    } catch (error) {
      console.error(`❌ [Main:Studio] Failed to open Studio Window:`, error)
      return { ok: false, error: String(error) }
    }
  })

  // ★ 【新規】timeline-json-studio を起動
  ipcMain.handle('app:openTimelineJsonStudio', async (_, args: any) => {
    console.log(`🎨 [Main:IPC] openTimelineJsonStudio requested | event: ${args.eventId} | kind: ${args.eventKind}`)

    try {
      const studioWin = new BrowserWindow({
        width: 1200,
        height: 800,
        title: `Timeline Editor - ${args.eventId}`,
        autoHideMenuBar: true,
        backgroundColor: '#06060a',
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true,
          preload: path.join(__dirname, 'preload.js'),
        }
      })

      if (isDev) {
        // 開発環境：timeline-json-studio の Vite サーバー
        const devUrl = `http://localhost:5174?projectId=${args.projectId}&eventId=${args.eventId}&eventKind=${args.eventKind}`
        console.log(`🚀 [Main:Studio] Loading Dev URL: ${devUrl}`)
        await studioWin.loadURL(devUrl)
      } else {
        // 本番環境：パッケージ化された timeline-json-studio/dist
        const studioDir = path.join(process.cwd(), 'timeline-json-studio')
        const indexPath = path.join(studioDir, 'dist', 'index.html')

        console.log(`🔍 [Main:Studio] Looking for production index at: ${indexPath}`)

        if (!fs.existsSync(indexPath)) {
          console.error(`❌ [Main:Studio] Studio index.html not found at: ${indexPath}`)
          studioWin.loadURL(`data:text/html;charset=utf-8,<h2>Studio Error</h2><p>Could not find timeline-json-studio at: ${indexPath}</p>`)
          return { ok: false, error: "Studio index not found" }
        }

        console.log(`📦 [Main:Studio] Loading Production HTML with query parameters...`)
        const fileUrl = new URL(`file:///${indexPath.replace(/\\/g, '/')}`)
        fileUrl.searchParams.append('projectId', args.projectId)
        fileUrl.searchParams.append('eventId', args.eventId)
        fileUrl.searchParams.append('eventKind', args.eventKind)

        await studioWin.loadURL(fileUrl.href)
      }

      console.log(`✅ [Main:Studio] timeline-json-studio Window opened successfully`)
      return { ok: true }

    } catch (error) {
      console.error(`❌ [Main:Studio] Failed to open timeline-json-studio:`, error)
      return { ok: false, error: String(error) }
    }
  })

  console.log("✅ [Main] All systems operational.")
})

// ============================================================
// ウィンドウ全て閉じられたときの処理
// ============================================================
app.on('window-all-closed', () => {
  console.log("🛑 [Main] Shutting down...")
  stopEventsServer()
  if (process.platform !== 'darwin') app.quit()
})

// ============================================================
// macOS specific: アプリケーションアイコンクリックで再度起動
// ============================================================
app.on('activate', () => {
  if (win === null) {
    createWindow()
  }
})
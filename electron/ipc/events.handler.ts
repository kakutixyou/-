// ============================================================
// electron/ipc/events.handler.ts
//
// React（Renderer）からIPCで timeline-events.json を操作する窓口
// HTTPサーバーと同じファイルを読み書きするので常に同期している
// ============================================================
import { IpcMain, BrowserWindow } from 'electron' // 💡 BrowserWindow をインポート
import fs   from 'fs'
import path from 'path'
import { spawn } from 'child_process'
import { IPC } from '../../shared/constants/ipc-channels'
import type {
  TimelineEventsFile,
  TimelineEvent,
} from '../../shared/types/timeline-events.types'
import type { IPCResult } from '../../shared/types/ipc.types'

let projectsRoot = path.join(process.cwd(), 'projects')
export function setProjectsRoot(dir: string) { projectsRoot = dir }

const STUDIO_DIR = path.join(process.cwd(), 'timeline-json-studio');
const STUDIO_PORT = 5174

// ============================================================
// ファイルI/O ＆ ウォッチャー
// ============================================================
function eventsPath(projectId: string) {
  return path.join(projectsRoot, projectId, 'timeline-events.json')
}

// 💡 NEW: 外部からのファイル変更を監視してRendererに通知する仕組み
let currentWatcher: fs.FSWatcher | null = null;
let currentWatchProject: string | null = null;
let currentWindow: BrowserWindow | null = null;
let debounceTimer: NodeJS.Timeout | null = null;

// Renderer側から監視開始を指示された時に呼ぶ（今回は使いませんが、一応用意）
export function setupWatcher(win: BrowserWindow) {
    currentWindow = win;
}

function startWatching(projectId: string) {
    if (!currentWindow) return; // 送信先がない場合は監視しない
    
    // 既に同じプロジェクトを監視中なら何もしない
    if (currentWatchProject === projectId && currentWatcher) return;

    // 前の監視があれば解除
    if (currentWatcher) {
        currentWatcher.close();
    }

    const fp = eventsPath(projectId);
    
    // ファイルが存在しない場合は監視を開始できないのでスキップ
    if (!fs.existsSync(fp)) return;

    console.log(`👁️ [Main:Watcher] Started watching: ${fp}`);
    currentWatchProject = projectId;

    currentWatcher = fs.watch(fp, (eventType) => {
        if (eventType === 'change') {
            // デバウンス処理: 連続して変更通知が来ても、最後の変更から少し待ってから実行する
            if (debounceTimer) clearTimeout(debounceTimer);
            
            debounceTimer = setTimeout(() => {
                console.log(`🔄 [Main:Watcher] File changed: ${fp}`);
                try {
                    // ここでファイルを読み込む（書き込み途中のエラーを防ぐため try-catch）
                    const data = read(projectId);
                    // Renderer (React) 側へ IPC で新しいデータを送信！
                    currentWindow?.webContents.send(IPC.EVENTS.CHANGED, data);
                    console.log(`📤 [Main:Watcher] Sent updated data to Renderer.`);
                } catch (err) {
                    console.error(`❌ [Main:Watcher] Failed to read after change:`, err);
                }
            }, 300); // 300ミリ秒待つ（安全マージン）
        }
    });
}


function read(projectId: string): TimelineEventsFile {
  const fp = eventsPath(projectId)
  if (!fs.existsSync(fp)) {
    console.log(`ℹ️ [Main:IO] No file found for [${projectId}]. Creating initial state.`)
    return { version: '1.0', projectId, updatedAt: new Date().toISOString(), events: [] }
  }
  try {
    const raw  = fs.readFileSync(fp, 'utf-8')
    const data = JSON.parse(raw) as TimelineEventsFile
    console.log(`📖 [Main:IO] JSON Read: [${projectId}] | ${data.events.length} events found.`)
    return data
  } catch (e) {
    console.error(`❌ [Main:IO] Critical Error reading JSON:`, e)
    throw e
  }
}

function write(data: TimelineEventsFile): void {
  const fp = eventsPath(data.projectId)
  console.log(`📝 [Main:IO] Writing to Disk: [${data.projectId}]...`)
  fs.mkdirSync(path.dirname(fp), { recursive: true })
  data.updatedAt = new Date().toISOString()
  fs.writeFileSync(fp, JSON.stringify(data, null, 2), 'utf-8')
  console.log(`✅ [Main:IO] Write Success. UpdatedAt: ${data.updatedAt}`)
}


// ============================================================
// IPCハンドラー登録
// ============================================================
// 💡 引数に getWin を追加して、Rendererへの送信口を確保
export function registerEventsHandlers(ipcMain: IpcMain, getWin?: () => BrowserWindow | null) {

  // 全イベント取得
  ipcMain.handle(IPC.EVENTS.GET_ALL, async (_, projectId: string): Promise<IPCResult<TimelineEventsFile>> => {
    console.log(`🔌 [Main:IPC] GET_ALL requested for project: ${projectId}`)
    try   {
      const data = read(projectId)
      
      // 💡 GET_ALLされたタイミングで、そのプロジェクトの監視を開始する
      if (getWin) {
          currentWindow = getWin();
          startWatching(projectId);
      }
      
      return { ok: true, data }
    } catch (e) {
      return { ok: false, error: '読み込みに失敗しました' }
    }
  })

  // 1イベント追加
  ipcMain.handle(IPC.EVENTS.ADD, async (_, projectId: string, event: TimelineEvent): Promise<IPCResult<TimelineEvent>> => {
    console.log(`🔌 [Main:IPC] ADD event kind: [${event.kind}] at ${event.at}s`)
    try {
      const file = read(projectId)
      file.events.push(event)
      file.events.sort((a, b) => a.at - b.at)
      write(file)
      return { ok: true, data: event }
    } catch (e) { return { ok: false, error: String(e) } }
  })

  // 1イベント更新
  ipcMain.handle(IPC.EVENTS.UPDATE, async (
    _, projectId: string, eventId: string, patch: Partial<TimelineEvent>
  ): Promise<IPCResult<TimelineEvent>> => {
    console.log(`🔌 [Main:IPC] UPDATE event ID: ${eventId}`)
    try {
      const file = read(projectId)
      const idx  = file.events.findIndex(e => e.id === eventId)
      if (idx === -1) {
        console.warn(`⚠️ [Main:IPC] Update target ID not found: ${eventId}`)
        return { ok: false, error: 'イベントが見つかりません' }
      }
      file.events[idx] = { ...file.events[idx], ...patch, id: eventId } as TimelineEvent
      file.events.sort((a, b) => a.at - b.at)
      write(file)
      return { ok: true, data: file.events[idx] }
    } catch (e) { return { ok: false, error: String(e) } }
  })

  // 1イベント削除
  ipcMain.handle(IPC.EVENTS.DELETE, async (_, projectId: string, eventId: string): Promise<IPCResult> => {
    console.log(`🔌 [Main:IPC] DELETE event ID: ${eventId}`)
    try {
      const file = read(projectId)
      const originalCount = file.events.length
      file.events = file.events.filter(e => e.id !== eventId)
      console.log(`   └ Items: ${originalCount} -> ${file.events.length}`)
      write(file)
      return { ok: true }
    } catch (e) { return { ok: false, error: String(e) } }
  })

  // ============================================================
  // ★ NEW: timeline-json-studio を外部エディターとして起動
  // ============================================================
  let studioProcess: ReturnType<typeof spawn> | null = null

  ipcMain.handle('app:openExternalEditor', async (_, projectId: string, eventId: string): Promise<void> => {
    console.log(`🔌 [Main:IPC] openExternalEditor | project: ${projectId} | event: ${eventId}`)

    const studioUrl = `http://localhost:${STUDIO_PORT}/?projectId=${projectId}&eventId=${eventId}`

    const isAlive = await fetch(studioUrl).then(() => true).catch(() => false)

    if (isAlive) {
      console.log(`♻️ [Main] Studio already running. Opening URL: ${studioUrl}`)
      const { shell } = await import('electron')
      await shell.openExternal(studioUrl)
      return
    }

    if (!fs.existsSync(STUDIO_DIR)) {
      console.error(`❌ [Main] Studio dir not found: ${STUDIO_DIR}`)
      return
    }

    console.log(`🚀 [Main] Spawning studio at: ${STUDIO_DIR}`)

    studioProcess = spawn('cmd.exe', ['/c', 'npm', 'run', 'dev', '--', '--port', String(STUDIO_PORT)], {
      cwd:   STUDIO_DIR,
      detached: true,
      stdio: 'ignore',
    })

    studioProcess.unref()

    studioProcess.on('error', (err) => {
      console.error(`❌ [Main] Studio spawn error:`, err)
      studioProcess = null
    })

    await new Promise<void>(resolve => setTimeout(resolve, 2000))

    const { shell } = await import('electron')
    await shell.openExternal(studioUrl)

    console.log(`✅ [Main] Studio launched → ${studioUrl}`)
  })
}
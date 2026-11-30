// ============================================================
// electron/api/events-server.ts
//
// Electronの中に立つ軽量HTTPサーバー（port 3001）
//
// 目的：
//   Electronが起動していれば http://localhost:3001 で
//   timeline-events.json を直接読み書きできる。
//   →クラッシュ・UI障害時でも curl 一発でデータを救出・修正可能。
//
// エンドポイント一覧：
//   GET  /api/events/:projectId          全イベント取得
//   PUT  /api/events/:projectId          全イベント上書き保存
//   POST /api/events/:projectId/event    1イベント追加
//   PUT  /api/events/:projectId/event/:id   1イベント更新
//   DELETE /api/events/:projectId/event/:id 1イベント削除
//   GET  /api/events/:projectId/at/:sec  指定秒のイベント一覧
//   GET  /healthz                        生存確認
// ============================================================
import http from 'http'
import fs   from 'fs'
import path from 'path'
import type {
  TimelineEventsFile,
  TimelineEvent,
  // EventsApiResponse,
} from '../../shared/types/timeline-events.types'

const PORT = 3001

// プロジェクトファイルの格納ディレクトリ
// 本番ではapp.getPath('userData')等を使う
let projectsRoot = path.join(process.cwd(), 'projects')

export function setProjectsRoot(dir: string) {
  projectsRoot = dir
}

// ============================================================
// ファイルI/O ヘルパー
// ============================================================
function eventsFilePath(projectId: string): string {
  return path.join(projectsRoot, projectId, 'timeline-events.json')
}

function readEvents(projectId: string): TimelineEventsFile {
  const fp = eventsFilePath(projectId)
  if (!fs.existsSync(fp)) {
    return {
      version:   '1.0',
      projectId,
      updatedAt: new Date().toISOString(),
      events:    [],
    }
  }
  return JSON.parse(fs.readFileSync(fp, 'utf-8'))
}

function writeEvents(data: TimelineEventsFile): void {
  const fp  = eventsFilePath(data.projectId)
  const dir = path.dirname(fp)
  fs.mkdirSync(dir, { recursive: true })
  data.updatedAt = new Date().toISOString()
  fs.writeFileSync(fp, JSON.stringify(data, null, 2), 'utf-8')
}

// ============================================================
// HTTPリクエストのbodyをJSONでパース
// ============================================================
function readBody(req: http.IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let body = ''
    req.on('data', chunk => { body += chunk.toString() })
    req.on('end',  () => {
      try   { resolve(body ? JSON.parse(body) : {}) }
      catch { reject(new Error('Invalid JSON')) }
    })
  })
}

// ============================================================
// レスポンスヘルパー
// ============================================================
// function json<T>(res: http.ServerResponse, status: number, payload: EventsApiResponse<T>) {
function json<T>(res: http.ServerResponse, status: number, payload: any) {
  res.writeHead(status, {
    'Content-Type':                'application/json',
    'Access-Control-Allow-Origin': '*',   // 外部ツールからも叩けるように
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  })
  res.end(JSON.stringify({ ...payload, timestamp: new Date().toISOString() }))
}

function ok<T>(res: http.ServerResponse, data: T, status = 200) {
  json(res, status, { ok: true, data, timestamp: '' })
}

function err(res: http.ServerResponse, message: string, status = 400) {
  json(res, status, { ok: false, error: message, timestamp: '' })
}

// ============================================================
// ルーティング
// ============================================================
function route(req: http.IncomingMessage, res: http.ServerResponse) {
  const method = req.method ?? 'GET'
  const url    = req.url ?? '/'

  // CORS preflight
  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin':  '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    })
    res.end()
    return
  }

  // ヘルスチェック
  if (url === '/healthz' && method === 'GET') {
    ok(res, { status: 'ok', port: PORT })
    return
  }

  // /api/events/:projectId
  const eventsBase = url.match(/^\/api\/events\/([^/]+)$/)
  if (eventsBase) {
    const projectId = decodeURIComponent(eventsBase[1])
    handleEventsBase(method, projectId, req, res)
    return
  }

  // /api/events/:projectId/event
  const eventCreate = url.match(/^\/api\/events\/([^/]+)\/event$/)
  if (eventCreate && method === 'POST') {
    handleEventCreate(decodeURIComponent(eventCreate[1]), req, res)
    return
  }

  // /api/events/:projectId/event/:id
  const eventById = url.match(/^\/api\/events\/([^/]+)\/event\/([^/]+)$/)
  if (eventById) {
    handleEventById(method, decodeURIComponent(eventById[1]), decodeURIComponent(eventById[2]), req, res)
    return
  }

  // /api/events/:projectId/at/:sec
  const atSec = url.match(/^\/api\/events\/([^/]+)\/at\/([\d.]+)$/)
  if (atSec && method === 'GET') {
    handleAtSec(decodeURIComponent(atSec[1]), parseFloat(atSec[2]), res)
    return
  }

  err(res, 'Not found', 404)
}

// GET / PUT /api/events/:projectId
async function handleEventsBase(
  method: string,
  projectId: string,
  req: http.IncomingMessage,
  res: http.ServerResponse,
) {
  if (method === 'GET') {
    ok(res, readEvents(projectId))
    return
  }
  if (method === 'PUT') {
    try {
      const body = await readBody(req) as TimelineEventsFile
      if (!body.events || !Array.isArray(body.events)) {
        err(res, 'events フィールドが配列でありません')
        return
      }
      writeEvents({ ...body, projectId })
      ok(res, readEvents(projectId))
    } catch (e) {
      err(res, String(e))
    }
    return
  }
  err(res, 'Method not allowed', 405)
}

// POST /api/events/:projectId/event  — 1イベントを追加
async function handleEventCreate(
  projectId: string,
  req: http.IncomingMessage,
  res: http.ServerResponse,
) {
  try {
    const event = await readBody(req) as TimelineEvent
    if (!event.id || !event.kind || event.at == null) {
      err(res, 'id / kind / at は必須フィールドです')
      return
    }
    const file = readEvents(projectId)
    file.events.push(event)
    file.events.sort((a, b) => a.at - b.at)
    writeEvents(file)
    ok(res, event, 201)
  } catch (e) {
    err(res, String(e))
  }
}

// PUT / DELETE /api/events/:projectId/event/:id
async function handleEventById(
  method: string,
  projectId: string,
  eventId: string,
  req: http.IncomingMessage,
  res: http.ServerResponse,
) {
  const file = readEvents(projectId)
  const idx  = file.events.findIndex(e => e.id === eventId)

  if (idx === -1) {
    err(res, `イベント "${eventId}" が見つかりません`, 404)
    return
  }

  if (method === 'PUT') {
    try {
      const patch = await readBody(req) as Partial<TimelineEvent>
      file.events[idx] = { ...file.events[idx], ...patch, id: eventId } as TimelineEvent
      file.events.sort((a, b) => a.at - b.at)
      writeEvents(file)
      ok(res, file.events[idx])
    } catch (e) {
      err(res, String(e))
    }
    return
  }

  if (method === 'DELETE') {
    const removed = file.events.splice(idx, 1)[0]
    writeEvents(file)
    ok(res, removed)
    return
  }

  err(res, 'Method not allowed', 405)
}

// GET /api/events/:projectId/at/:sec — 指定秒に有効なイベントを返す
function handleAtSec(projectId: string, sec: number, res: http.ServerResponse) {
  const file   = readEvents(projectId)
  const active = file.events.filter(e => {
    const end = e.at + (('duration' in e && e.duration) ? e.duration : 0)
    return e.at <= sec && (end >= sec || !('duration' in e))
  })
  ok(res, { at: sec, events: active })
}

// ============================================================
// サーバー起動
// ============================================================
let server: http.Server | null = null

export function startEventsServer(): Promise<void> {
  return new Promise((resolve, reject) => {
    server = http.createServer(route)
    server.listen(PORT, '127.0.0.1', () => {
      console.log(`[EventsServer] http://localhost:${PORT} で起動`)
      resolve()
    })
    server.on('error', (e) => {
      // ポートが既に使われている場合はスキップ（開発中の再起動）
      if ((e as NodeJS.ErrnoException).code === 'EADDRINUSE') {
        console.warn(`[EventsServer] port ${PORT} already in use, skipping`)
        resolve()
      } else {
        reject(e)
      }
    })
  })
}

export function stopEventsServer(): void {
  server?.close()
  server = null
}

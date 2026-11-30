// ============================================================
// electron/ipc/unity.handler.ts
// UnityエディタとWebSocketで双方向通信
// ============================================================
import { IpcMain, BrowserWindow } from 'electron'
import { WebSocket } from 'ws'
import { IPC } from '../../shared/constants/ipc-channels'
import type { IPCResult, UnityParams } from '../../shared/types/ipc.types'

const DEFAULT_PORT = 7777
let socket: WebSocket | null = null

export function registerUnityHandlers(ipcMain: IpcMain, getWin: () => BrowserWindow | null) {

  ipcMain.handle(IPC.UNITY.CONNECT, async (_, port = DEFAULT_PORT): Promise<IPCResult> => {
    return new Promise(resolve => {
      socket = new WebSocket(`ws://localhost:${port}`)
      socket.on('open',  () => resolve({ ok: true }))
      socket.on('error', e  => { socket = null; resolve({ ok: false, error: e.message }) })
      socket.on('close', ()  => { socket = null })
      socket.on('message', data => {
        try { getWin()?.webContents.send('unity:message', JSON.parse(data.toString())) } catch {}
      })
    })
  })

  ipcMain.handle(IPC.UNITY.DISCONNECT, () => {
    socket?.close(); socket = null
  })

  ipcMain.handle(IPC.UNITY.SEND_PARAMS, async (_, params: UnityParams): Promise<IPCResult> => {
    if (socket?.readyState !== WebSocket.OPEN) return { ok: false, error: 'Unity未接続' }
    socket.send(JSON.stringify({ type: 'params', data: params }))
    return { ok: true }
  })

  ipcMain.handle(IPC.UNITY.START_RECORD, async (): Promise<IPCResult> => {
    if (socket?.readyState !== WebSocket.OPEN) return { ok: false, error: 'Unity未接続' }
    socket.send(JSON.stringify({ type: 'command', action: 'startRecord' }))
    return { ok: true }
  })

  ipcMain.handle(IPC.UNITY.STOP_RECORD, async (): Promise<IPCResult<string>> => {
    if (socket?.readyState !== WebSocket.OPEN) return { ok: false, error: 'Unity未接続' }
    socket.send(JSON.stringify({ type: 'command', action: 'stopRecord' }))
    return { ok: true, data: '' }
  })

  ipcMain.handle(IPC.UNITY.STATUS, () =>
    socket?.readyState === WebSocket.OPEN ? 'connected' : 'disconnected'
  )
}

// timeline-json-studio/src/App.tsx
// 修正点:
//   1. fetch URL を /events/ → /api/events/ に修正（events-server.ts のルーティングに合わせる）
//   2. レスポンス構造を data.data.events に修正（ok<T> ラッパーの中身）
//   3. addEventAndSync で追加時に events-server へ POST して即時同期
//   4. サーバー接続状態インジケーターを追加
//   5. TypeScript (.tsx) 厳格モード対応（型ガード・イベント型定義・全角/ノーブレークスペース除去）

/** @jsxRuntime classic */

import React, { useState, useEffect } from 'react'
import CaptionEditor       from './editors/CaptionEditor'
import EffectEditor        from './editors/EffectEditor'
import MaskEditor          from './editors/MaskEditor'
import SponsorEditor       from './editors/SponsorEditor'
import SpeedRampEditor     from './editors/SpeedRampEditor'
import ColorGradeEditor    from './editors/ColorGradeEditor'
import TransitionEditor    from './editors/TransitionEditor'
import TextAnimationEditor from './editors/TextAnimationEditor'
import BeatSyncEditor      from './editors/BeatSyncEditor'
import Camera3DEditor      from './editors/Camera3DEditor'
import AudioEditor         from './editors/AudioEditor'
import JsonPreview         from './preview/JsonPreview'
import EffectSimulator     from './simulator/EffectSimulator'
import ExportButton        from './export/ExportButton'
import type { TimelineEvent, AudioEvent } from '../shared/types/timeline-events.types'

declare global {
  namespace JSX {
    interface IntrinsicElements {
      [elementName: string]: any
    }
  }
}

export type Tab =
  | 'caption'
  | 'effect'
  | 'mask'
  | 'sponsor'
  | 'speed'
  | 'grade'
  | 'transition'
  | 'ta'
  | 'beat'
  | 'cam'
  | 'audio'

interface TabItem {
  id: Tab
  label: string
  icon: string
  color: string
}

interface EffectEventParams {
  startSpeed?: number
  endSpeed?: number
  type?: string
  text?: string
  preset?: string
  keyframes?: unknown[]
  beat?: string | number
  [key: string]: unknown
}

type EffectEventLike = TimelineEvent & {
  kind: 'effect'
  effect?: string
  params?: EffectEventParams
}

type TextLikeEvent = TimelineEvent & {
  text?: string
  title?: string
  name?: string
}

interface EventsApiResponse {
  ok?: boolean
  data?: {
    version?: string
    projectId?: string
    updatedAt?: string
    events?: TimelineEvent[]
  }
  timestamp?: string
}

const TABS: TabItem[] = [
  { id: 'caption',    label: '字幕',       icon: '💬', color: '#c8fa5f' },
  { id: 'effect',     label: '演出',       icon: '✨', color: '#38bdf8' },
  { id: 'mask',       label: 'マスク',     icon: '⬛', color: '#f87171' },
  { id: 'sponsor',    label: 'スポンサー', icon: '🏷', color: '#a78bfa' },
  { id: 'speed',      label: '速度',       icon: '⚡', color: '#fde68a' },
  { id: 'grade',      label: '色調',       icon: '🎨', color: '#86efac' },
  { id: 'transition', label: '切替',       icon: '⟷', color: '#fb923c' },
  { id: 'ta',         label: 'TA',         icon: '✦', color: '#f9a8d4' },
  { id: 'beat',       label: '音ハメ',     icon: '♩', color: '#fde68a' },
  { id: 'cam',        label: '3Dカメラ',   icon: '📷', color: '#c8fa5f' },
  { id: 'audio',      label: '音声',       icon: '🎵', color: '#fde68a' },
]

const BEAT_EFFECTS = ['zoom', 'shake', 'flash', 'cut', 'color-flash', 'blur-pulse']

function isEffectEvent(ev: TimelineEvent): ev is EffectEventLike {
  return ev.kind === 'effect'
}

function isAudioEvent(ev: TimelineEvent): ev is AudioEvent {
  return ev.kind === 'audio'
}

function kindToTab(ev: TimelineEvent): Tab {
  if (ev.kind === 'audio')   return 'audio'
  if (ev.kind === 'caption') return 'caption'
  if (ev.kind === 'sponsor') return 'sponsor'
  if (ev.kind === 'chapter') return 'caption'
  if (isEffectEvent(ev)) {
    const eff = ev.effect ?? ''
    if (eff === 'speed-ramp')     return 'speed'
    if (eff === 'color-grading')  return 'grade'
    if (eff === 'transition')     return 'transition'
    if (eff === 'text-animation') return 'ta'
    if (eff === 'camera-3d')      return 'cam'
    if (eff === 'mask')           return 'mask'
    if (BEAT_EFFECTS.includes(eff)) return 'beat'
    return 'effect'
  }
  return 'effect'
}

// ★ events-server のベースURL
// electron/api/events-server.ts が port 3001 で起動、ルートは /api/events/
const EVENTS_SERVER = 'http://localhost:3001'

export default function App(): React.JSX.Element {
  const [events, setEvents]                 = useState<TimelineEvent[]>([])
  const [tab, setTab]                       = useState<Tab>('caption')
  const [projectId, setProjectId]           = useState<string>('my-first-project')
  const [showSim, setShowSim]               = useState<boolean>(false)
  const [focusedEventId, setFocusedEventId] = useState<string | null>(null)
  const [serverStatus, setServerStatus]     = useState<'unknown' | 'ok' | 'error'>('unknown')

  // URL params 読み取り → events-server からデータ取得
  useEffect(() => {
    const params     = new URLSearchParams(window.location.search)
    const urlProject = params.get('projectId')
    const urlEvent   = params.get('eventId')
    const target     = urlProject ?? 'my-first-project'

    setProjectId(target)
    console.log(`🔗 [Studio] projectId=${target} eventId=${urlEvent ?? 'none'}`)

    // ★ 正しいパス: /api/events/:projectId
    // レスポンス形式: { ok: true, data: TimelineEventsFile, timestamp: string }
    fetch(`${EVENTS_SERVER}/api/events/${encodeURIComponent(target)}`)
      .then(r => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json() as Promise<EventsApiResponse>
      })
      .then((res: EventsApiResponse) => {
        // events-server の ok<T> ラッパー: res.data が TimelineEventsFile
        const loaded: TimelineEvent[] = res.data?.events ?? []
        setEvents(loaded)
        setServerStatus('ok')
        console.log(`📖 [Studio] Loaded ${loaded.length} events from server`)

        if (urlEvent) {
          const found = loaded.find((e: TimelineEvent) => e.id === urlEvent)
          if (found) {
            const targetTab = kindToTab(found)
            setTab(targetTab)
            setFocusedEventId(urlEvent)
            console.log(`🎯 [Studio] Jumped to tab: ${targetTab} | event: ${urlEvent}`)
          } else {
            console.warn(`⚠️ [Studio] Event ${urlEvent} not found in loaded events`)
          }
        }
      })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : String(err)
        setServerStatus('error')
        console.warn(`⚠️ [Studio] Could not reach events-server: ${message}`)
        console.warn('   → スタンドアロンモードで動作します（DOWNLOAD JSONで手動保存）')
        if (urlEvent) setFocusedEventId(urlEvent)
      })
  }, [])

  const addEvents = (newEvents: TimelineEvent[]): void => {
    setEvents((prev: TimelineEvent[]) => [...prev, ...newEvents])
  }

  const addEvent = (event: TimelineEvent): void => {
    addEvents([event])
  }

  const removeEvent = (id: string): void => {
    setEvents((prev: TimelineEvent[]) => prev.filter((e: TimelineEvent) => e.id !== id))
  }

  // イベント追加 + events-server へ即時 POST 同期
  const addEventAndSync = (event: TimelineEvent): void => {
    addEvent(event)
    if (serverStatus === 'ok') {
      fetch(`${EVENTS_SERVER}/api/events/${encodeURIComponent(projectId)}/event`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(event),
      })
        .then(r => r.json())
        .then(() => console.log(`📤 [Studio] Synced event ${event.id} → server`))
        .catch((err: unknown) => {
          const message = err instanceof Error ? err.message : String(err)
          console.warn(`⚠️ [Studio] Sync failed: ${message}`)
        })
    }
  }

  const addEventsAndSync = (newEvents: TimelineEvent[]): void => {
    newEvents.forEach(addEventAndSync)
  }

  const removeEventAndSync = (id: string): void => {
    removeEvent(id) // まず画面から消す

    if (serverStatus === 'ok') {
      fetch(`${EVENTS_SERVER}/api/events/${encodeURIComponent(projectId)}/event/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      })
        .then(r => r.json())
        .then(() => console.log(`🗑️ [Studio] Deleted event ${id} from server`))
        .catch((err: unknown) => {
          const message = err instanceof Error ? err.message : String(err)
          console.warn(`⚠️ [Studio] Delete sync failed: ${message}`)
        })
    }
  }

  const getEventColor = (ev: TimelineEvent): string => {
    if (isAudioEvent(ev)) {
      const map: Record<string, string> = {
        bgm: '#fde68a',
        se: '#86efac',
        voice: '#93c5fd',
        automation: '#f9a8d4',
      }
      const audioType = ev.audio?.type ?? ''
      return map[audioType] ?? '#fde68a'
    }

    const matchedTab = TABS.find(t => (t.id as string) === (ev.kind as string))
    if (matchedTab) return matchedTab.color

    if (isEffectEvent(ev)) {
      const eff    = ev.effect ?? ''
      const effTab = TABS.find(t =>
        (t.id === 'speed'      && eff === 'speed-ramp') ||
        (t.id === 'grade'      && eff === 'color-grading') ||
        (t.id === 'transition' && eff === 'transition') ||
        (t.id === 'ta'         && eff === 'text-animation') ||
        (t.id === 'beat'       && BEAT_EFFECTS.includes(eff)) ||
        (t.id === 'cam'        && eff === 'camera-3d')
      )
      return effTab?.color ?? '#38bdf8'
    }
    return '#888'
  }

  const clearAllEventsAndSync = (): void => {
    // 誤操作防止の確認ダイアログ
    if (!window.confirm('⚠️ すべてのイベントを削除してリセットしますか？\n（この操作は元に戻せません）')) {
      return
    }

    setEvents([]) // 画面から一気に全部消す

    if (serverStatus === 'ok') {
      // 空っぽのデータを作成
      const emptyFile = {
        version: '1.0',
        projectId: projectId || 'my-project',
        updatedAt: new Date().toISOString(),
        events: [] as TimelineEvent[],
      }

      // 丸ごと上書き保存（PUT）して空にする
      fetch(`${EVENTS_SERVER}/api/events/${encodeURIComponent(projectId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(emptyFile),
      })
        .then(r => r.json())
        .then(() => console.log('💣 [Studio] Cleared all events from server'))
        .catch((err: unknown) => {
          const message = err instanceof Error ? err.message : String(err)
          console.warn(`⚠️ [Studio] Clear sync failed: ${message}`)
        })
    }
  }

  const getEventDesc = (ev: TimelineEvent): string => {
    if (isAudioEvent(ev)) {
      const a = ev.audio as {
        type?: string
        src?: string
        volume?: number
        pitch?: number
        trackId?: string
        keyframes?: unknown[]
      } | undefined

      if (!a) return 'Audio'
      if (a.type === 'bgm')        return `BGM: ${a.src || '(no src)'} vol=${a.volume ?? 1}`
      if (a.type === 'se')         return `SE: ${a.src || '(no src)'} pitch=${a.pitch ?? 1}x`
      if (a.type === 'voice')      return `Voice: ${a.src || '(no src)'}`
      if (a.type === 'automation') return `Auto → ${a.trackId ?? ''} (${a.keyframes?.length ?? 0}kf)`
    }

    if (isEffectEvent(ev)) {
      const eff = ev.effect ?? ''
      const p   = ev.params ?? {}
      if (eff === 'speed-ramp')     return `speed-ramp ${p.startSpeed ?? 1}x→${p.endSpeed ?? 1}x`
      if (eff === 'color-grading')  return 'color-grading'
      if (eff === 'transition')     return `transition: ${p.type ?? ''}`
      if (eff === 'text-animation') return `TA: "${p.text ?? ''}" / ${p.preset ?? ''}`
      if (eff === 'camera-3d')      return `cam: ${p.preset ?? ''} (${p.keyframes?.length ?? 0}kf)`
      return `${eff}${p.beat ? ` beat:${p.beat}` : ''}`
    }

    const textEv = ev as TextLikeEvent
    return textEv.text || textEv.title || textEv.name || ''
  }

  return (
    <div className="app-root">
      <header className="app-header">
        <div className="app-logo">
          <span className="app-logo-icon">◈</span>
          <span className="app-logo-text">TIMELINE JSON STUDIO</span>
          <span className="app-logo-sub">for my-video-editor</span>
        </div>

        {/* サーバー接続インジケーター */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11 }}>
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              display: 'inline-block',
              background:
                serverStatus === 'ok'
                  ? '#4ade80'
                  : serverStatus === 'error'
                    ? '#f87171'
                    : '#888',
            }}
          />
          <span style={{ color: '#666' }}>
            {serverStatus === 'ok'      && 'server:3001 ●'}
            {serverStatus === 'error'   && 'server:3001 ✕ スタンドアロン'}
            {serverStatus === 'unknown' && '接続確認中...'}
          </span>
        </div>

        {/* フォーカスイベントバナー */}
        {focusedEventId && (
          <div
            style={{
              background: '#1e3a2f',
              border: '1px solid #4ade80',
              borderRadius: 6,
              padding: '4px 12px',
              fontSize: 11,
              color: '#4ade80',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <span>🎯</span>
            <span>
              編集中: <code style={{ color: '#86efac' }}>{focusedEventId}</code>
            </span>
            <button
              type="button"
              onClick={() => setFocusedEventId(null)}
              style={{ background: 'none', border: 'none', color: '#666', cursor: 'pointer' }}
            >
              ✕
            </button>
          </div>
        )}

        <div className="app-header-center">
          <label className="field-label" style={{ margin: 0 }}>
            PROJECT ID
          </label>
          <input
            className="field-input project-id-input"
            value={projectId}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setProjectId(e.target.value)}
            placeholder="my-first-project"
          />
        </div>

        <div className="app-header-right">
          <span className="event-badge">{events.length} events</span>
          <button
            type="button"
            className="sim-toggle"
            onClick={() => setShowSim((s: boolean) => !s)}
          >
            {showSim ? '📝 エディター' : '🎬 シミュレーター'}
          </button>
        </div>
      </header>

      <div className="app-body">
        <div className="left-pane">
          <div className="tab-bar tab-bar-wrap">
            {TABS.map(t => (
              <button
                key={t.id}
                type="button"
                className={`tab-btn ${tab === t.id ? 'active' : ''}`}
                style={tab === t.id ? { borderBottomColor: t.color, color: t.color } : {}}
                onClick={() => setTab(t.id)}
              >
                <span>{t.icon}</span>
                <span>{t.label}</span>
              </button>
            ))}
          </div>

          <div className="editor-area">
            {tab === 'caption'    && <CaptionEditor       onAdd={addEventAndSync} />}
            {tab === 'effect'     && <EffectEditor        onAdd={addEventAndSync} />}
            {tab === 'mask'       && <MaskEditor          onAdd={addEventAndSync} />}
            {tab === 'sponsor'    && <SponsorEditor       onAdd={addEventAndSync} />}
            {tab === 'speed'      && <SpeedRampEditor     onAdd={addEventAndSync} />}
            {tab === 'grade'      && <ColorGradeEditor    onAdd={addEventAndSync} />}
            {tab === 'transition' && <TransitionEditor    onAdd={addEventAndSync} />}
            {tab === 'ta'         && <TextAnimationEditor onAdd={addEventsAndSync} />}
            {tab === 'beat'       && <BeatSyncEditor      onAdd={addEventsAndSync} />}
            {tab === 'cam'        && <Camera3DEditor      onAdd={addEventAndSync} />}
            {tab === 'audio'      && <AudioEditor         onAdd={addEventAndSync} />}
          </div>

          {events.length > 0 && (
            <div className="added-list">
              <div
                className="added-list-title"
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
              >
                <span>追加済み ({events.length})</span>
                <button
                  type="button"
                  onClick={clearAllEventsAndSync}
                  style={{
                    background: '#ef4444',
                    color: 'white',
                    border: 'none',
                    borderRadius: 4,
                    padding: '2px 8px',
                    fontSize: 10,
                    cursor: 'pointer',
                  }}
                >
                  全消し 💣
                </button>
              </div>
              {[...events]
                .sort((a, b) => a.at - b.at)
                .map(ev => (
                  <div
                    key={ev.id}
                    className="added-row"
                    style={
                      ev.id === focusedEventId
                        ? { background: '#1e3a2f', borderLeft: '3px solid #4ade80' }
                        : {}
                    }
                  >
                    <span className="added-kind" style={{ color: getEventColor(ev) }}>
                      {isEffectEvent(ev)
                        ? ev.effect
                        : isAudioEvent(ev)
                          ? `audio:${(ev as AudioEvent).audio?.type ?? 'unknown'}`
                          : (ev as { kind: string }).kind}
                    </span>
                    <span className="added-desc">{getEventDesc(ev)}</span>
                    <span className="added-time">{ev.at}s</span>
                    <button
                      type="button"
                      className="added-remove"
                      onClick={() => removeEventAndSync(ev.id)}
                    >
                      ✕
                    </button>
                  </div>
                ))}
            </div>
          )}
        </div>

        <div className="right-pane">
          {showSim ? (
            <EffectSimulator />
          ) : (
            <>
              <JsonPreview events={events} projectId={projectId} />
              <ExportButton events={events} projectId={projectId} />
            </>
          )}
        </div>
      </div>
    </div>
  )
}
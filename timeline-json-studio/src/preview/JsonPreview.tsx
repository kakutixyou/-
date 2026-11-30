// src/preview/JsonPreview.tsx
import React, { useState } from 'react'
import type { TimelineEvent, TimelineEventsFile } from '../types/timeline-events.types'

interface Props {
  events: TimelineEvent[]
  projectId: string
}

const KIND_COLORS: Record<string, string> = {
  caption: '#c8fa5f',
  effect:  '#38bdf8',
  chapter: '#fb923c',
  sponsor: '#a78bfa',
}

const KIND_ICONS: Record<string, string> = {
  caption: '💬',
  effect:  '✨',
  chapter: '📌',
  sponsor: '🏷',
}

function syntaxHighlight(json: string): string {
  return json
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g, (match) => {
      let cls = 'json-num'
      if (/^"/.test(match)) {
        cls = /:$/.test(match) ? 'json-key' : 'json-str'
      } else if (/true|false/.test(match)) {
        cls = 'json-bool'
      } else if (/null/.test(match)) {
        cls = 'json-null'
      }
      return `<span class="${cls}">${match}</span>`
    })
}

export default function JsonPreview({ events, projectId }: Props) {
  const [view, setView] = useState<'json' | 'list'>('json')

  const file: TimelineEventsFile = {
    version: '1.0',
    projectId: projectId || 'my-project',
    updatedAt: new Date().toISOString(),
    events: [...events].sort((a, b) => a.at - b.at),
  }

  const jsonStr = JSON.stringify(file, null, 2)
  const lineCount = jsonStr.split('\n').length

  return (
    <div className="preview-panel">
      <div className="preview-header">
        <div className="preview-title">
          <span className="preview-dot" />
          <span>timeline-events.json</span>
          <span className="preview-count">{events.length} events</span>
        </div>
        <div className="preview-tabs">
          <button className={`preview-tab ${view === 'json' ? 'active' : ''}`} onClick={() => setView('json')}>JSON</button>
          <button className={`preview-tab ${view === 'list' ? 'active' : ''}`} onClick={() => setView('list')}>LIST</button>
        </div>
      </div>

      {view === 'json' ? (
        <div className="json-wrap">
          {/* 行番号 */}
          <div className="line-numbers">
            {Array.from({ length: lineCount }, (_, i) => (
              <span key={i} className="line-num">{i + 1}</span>
            ))}
          </div>
          <pre
            className="json-content"
            dangerouslySetInnerHTML={{ __html: syntaxHighlight(jsonStr) }}
          />
        </div>
      ) : (
        <div className="event-list">
          {events.length === 0 && (
            <div className="event-list-empty">
              イベントはまだありません<br />
              <span>左のフォームから追加してください</span>
            </div>
          )}
          {[...events].sort((a, b) => a.at - b.at).map((ev, i) => (
            <div key={i} className="event-row" style={{ borderLeftColor: KIND_COLORS[ev.kind] }}>
              <span className="event-icon">{KIND_ICONS[ev.kind]}</span>
              <div className="event-info">
                <span className="event-kind" style={{ color: KIND_COLORS[ev.kind] }}>{ev.kind.toUpperCase()}</span>
                <span className="event-desc">
                  {ev.kind === 'caption'  && (ev as any).text}
                  {ev.kind === 'effect'   && (ev as any).effect}
                  {ev.kind === 'chapter'  && (ev as any).title}
                  {ev.kind === 'sponsor'  && (ev as any).name}
                </span>
              </div>
              <div className="event-time">
                <span>{ev.at}s</span>
                {(ev as any).duration && <span> +{(ev as any).duration}s</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

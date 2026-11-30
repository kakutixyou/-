// src/export/ExportButton.tsx
import React, { useState } from 'react'
import type { TimelineEvent, TimelineEventsFile } from '../types/timeline-events.types'

interface Props {
  events: TimelineEvent[]
  projectId: string
}

export default function ExportButton({ events, projectId }: Props) {
  const [exported, setExported] = useState(false)

  const handleExport = () => {
    const file: TimelineEventsFile = {
      version:   '1.0',
      projectId: projectId || 'my-project',
      updatedAt: new Date().toISOString(),
      events:    [...events].sort((a, b) => a.at - b.at),
    }
    const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href     = url
    a.download = 'timeline-events.json'
    a.click()
    URL.revokeObjectURL(url)

    setExported(true)
    setTimeout(() => setExported(false), 2000)
  }

  const handleCopy = async () => {
    const file: TimelineEventsFile = {
      version:   '1.0',
      projectId: projectId || 'my-project',
      updatedAt: new Date().toISOString(),
      events:    [...events].sort((a, b) => a.at - b.at),
    }
    await navigator.clipboard.writeText(JSON.stringify(file, null, 2))
    setExported(true)
    setTimeout(() => setExported(false), 1500)
  }

  return (
    <div className="export-panel">
      <div className="export-stats">
        <div className="stat-item">
          <span className="stat-num">{events.filter(e => e.kind === 'caption').length}</span>
          <span className="stat-label">字幕</span>
        </div>
        <div className="stat-item">
          <span className="stat-num">{events.filter(e => e.kind === 'effect').length}</span>
          <span className="stat-label">演出</span>
        </div>
        <div className="stat-item">
          <span className="stat-num">{events.filter(e => e.kind === 'chapter').length}</span>
          <span className="stat-label">チャプター</span>
        </div>
        <div className="stat-item">
          <span className="stat-num">{events.filter(e => e.kind === 'sponsor').length}</span>
          <span className="stat-label">スポンサー</span>
        </div>
      </div>

      <button
        className={`export-btn ${exported ? 'exported' : ''} ${events.length === 0 ? 'disabled' : ''}`}
        onClick={handleExport}
        disabled={events.length === 0}
      >
        {exported ? '✓ DOWNLOADED' : '⬇ DOWNLOAD JSON'}
      </button>

      <button
        className="copy-btn"
        onClick={handleCopy}
        disabled={events.length === 0}
      >
        📋 クリップボードにコピー
      </button>

      <div className="export-hint">
        <code>projects/[id]/timeline-events.json</code>
        <span>に配置してください</span>
      </div>
    </div>
  )
}

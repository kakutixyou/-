// src/editors/SponsorEditor.tsx
import React, { useState } from 'react'
import type { SponsorEvent } from '../types/timeline-events.types'

interface Props {
  onAdd: (event: SponsorEvent) => void
}

const POSITIONS: { value: SponsorEvent['position']; label: string; icon: string }[] = [
  { value: 'top',       label: '上部中央',  icon: '⬆' },
  { value: 'bottom',    label: '下部中央',  icon: '⬇' },
  { value: 'corner-tl', label: '左上',      icon: '↖' },
  { value: 'corner-tr', label: '右上',      icon: '↗' },
  { value: 'corner-bl', label: '左下',      icon: '↙' },
  { value: 'corner-br', label: '右下',      icon: '↘' },
]

export default function SponsorEditor({ onAdd }: Props) {
  const [name, setName]         = useState('')
  const [url, setUrl]           = useState('')
  const [at, setAt]             = useState(0)
  const [endTime, setEndTime]   = useState(10)
  const [position, setPosition] = useState<SponsorEvent['position']>('corner-br')
  const [opacity, setOpacity]   = useState(0.9)
  const [sponsors, setSponsors] = useState<{ name: string; start: number; end: number }[]>([])

  const handleAdd = () => {
    if (!name.trim()) return
    const event: SponsorEvent = {
      kind:     'sponsor',
      id:       `spo-${Date.now()}`,
      at:       Number(at),
      duration: Number(endTime) - Number(at),
      name:     name.trim(),
      logoPath: url || undefined,
      position,
      opacity,
    }
    onAdd(event)
    setSponsors(prev => [...prev, { name: name.trim(), start: Number(at), end: Number(endTime) }])
    setName('')
    setUrl('')
  }

  const totalDuration = Math.max(endTime, ...sponsors.map(s => s.end), 1)

  return (
    <div className="editor-card">
      <div className="editor-card-header">
        <span className="editor-badge sponsor">スポンサー</span>
        <span className="editor-card-title">SPONSOR</span>
      </div>

      <div className="field-group">
        <label className="field-label">スポンサー名</label>
        <input className="field-input" value={name} onChange={e => setName(e.target.value)}
          placeholder="株式会社〇〇" />
      </div>

      <div className="field-group">
        <label className="field-label">ロゴURL / ファイルパス (任意)</label>
        <input className="field-input" value={url} onChange={e => setUrl(e.target.value)}
          placeholder="/assets/images/sponsor-logo.png" />
      </div>

      <div className="field-row">
        <div className="field-group">
          <label className="field-label">開始 (秒)</label>
          <input className="field-input" type="number" min={0} step={0.1}
            value={at} onChange={e => setAt(Number(e.target.value))} />
        </div>
        <div className="field-group">
          <label className="field-label">終了 (秒)</label>
          <input className="field-input" type="number" min={0} step={0.1}
            value={endTime} onChange={e => setEndTime(Number(e.target.value))} />
        </div>
      </div>

      <div className="field-group">
        <label className="field-label">表示位置</label>
        <div className="pos-grid">
          {POSITIONS.map(p => (
            <button key={p.value} className={`pos-btn ${position === p.value ? 'active' : ''}`}
              onClick={() => setPosition(p.value)}>
              <span className="pos-icon">{p.icon}</span>
              <span className="pos-label">{p.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="field-group">
        <label className="field-label">不透明度 {Math.round(opacity * 100)}%</label>
        <input className="field-input range-input" type="range" min={0} max={1} step={0.05}
          value={opacity} onChange={e => setOpacity(Number(e.target.value))} />
      </div>

      {/* タイムラインバー */}
      {sponsors.length > 0 && (
        <div className="sponsor-timeline">
          <div className="sponsor-timeline-label">表示スケジュール</div>
          {sponsors.map((s, i) => (
            <div key={i} className="sponsor-bar-row">
              <span className="sponsor-bar-name">{s.name}</span>
              <div className="sponsor-bar-track">
                <div
                  className="sponsor-bar"
                  style={{
                    left: `${(s.start / totalDuration) * 100}%`,
                    width: `${((s.end - s.start) / totalDuration) * 100}%`,
                  }}
                />
              </div>
              <span className="sponsor-bar-time">{s.start}s→{s.end}s</span>
            </div>
          ))}
        </div>
      )}

      <button className="add-btn sponsor-btn" onClick={handleAdd} disabled={!name.trim() || endTime <= at}>
        + タイムラインに追加
      </button>
    </div>
  )
}

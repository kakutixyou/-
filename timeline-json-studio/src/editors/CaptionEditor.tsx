// src/editors/CaptionEditor.tsx
import React, { useState } from 'react'
import type { CaptionEvent, CaptionStyle } from '../types/timeline-events.types'

interface Props {
  onAdd: (event: CaptionEvent) => void
}

const FONTS = ['Noto Sans JP', 'M PLUS Rounded 1c', 'Zen Maru Gothic', 'Kosugi Maru', 'RocknRoll One']
const ANIMATIONS: CaptionStyle['animation'][] = ['none', 'fade', 'slide', 'typewriter']
const POSITIONS: CaptionStyle['position'][] = ['top', 'center', 'bottom']

export default function CaptionEditor({ onAdd }: Props) {
  const [text, setText]           = useState('')
  const [at, setAt]               = useState(0)
  const [duration, setDuration]   = useState(3)
  const [fontFamily, setFont]     = useState('Noto Sans JP')
  const [fontSize, setFontSize]   = useState(32)
  const [color, setColor]         = useState('#ffffff')
  const [bgColor, setBgColor]     = useState('')
  const [position, setPosition]   = useState<CaptionStyle['position']>('bottom')
  const [animation, setAnimation] = useState<CaptionStyle['animation']>('fade')

  const handleAdd = () => {
    if (!text.trim()) return
    const event: CaptionEvent = {
      kind: 'caption',
      id: `cap-${Date.now()}`,
      at: Number(at),
      duration: Number(duration),
      text: text.trim(),
      style: { fontFamily, fontSize, color, backgroundColor: bgColor || undefined, position, animation },
    }
    onAdd(event)
    setText('')
  }

  return (
    <div className="editor-card">
      <div className="editor-card-header">
        <span className="editor-badge caption">字幕</span>
        <span className="editor-card-title">CAPTION</span>
      </div>

      <div className="field-group">
        <label className="field-label">テキスト</label>
        <input
          className="field-input"
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="字幕テキストを入力..."
        />
      </div>

      <div className="field-row">
        <div className="field-group">
          <label className="field-label">開始 (秒)</label>
          <input className="field-input" type="number" min={0} step={0.1}
            value={at} onChange={e => setAt(Number(e.target.value))} />
        </div>
        <div className="field-group">
          <label className="field-label">表示時間 (秒)</label>
          <input className="field-input" type="number" min={0.1} step={0.1}
            value={duration} onChange={e => setDuration(Number(e.target.value))} />
        </div>
      </div>

      <div className="field-row">
        <div className="field-group">
          <label className="field-label">フォント</label>
          <select className="field-input" value={fontFamily} onChange={e => setFont(e.target.value)}>
            {FONTS.map(f => <option key={f} value={f}>{f}</option>)}
          </select>
        </div>
        <div className="field-group" style={{ maxWidth: 80 }}>
          <label className="field-label">サイズ</label>
          <input className="field-input" type="number" min={8} max={120}
            value={fontSize} onChange={e => setFontSize(Number(e.target.value))} />
        </div>
      </div>

      <div className="field-row">
        <div className="field-group">
          <label className="field-label">文字色</label>
          <div className="color-row">
            <input type="color" className="color-picker" value={color} onChange={e => setColor(e.target.value)} />
            <span className="color-value">{color}</span>
          </div>
        </div>
        <div className="field-group">
          <label className="field-label">背景色 (任意)</label>
          <div className="color-row">
            <input type="color" className="color-picker" value={bgColor || '#000000'} onChange={e => setBgColor(e.target.value)} />
            <button className="color-clear" onClick={() => setBgColor('')}>✕</button>
            <span className="color-value">{bgColor || '—'}</span>
          </div>
        </div>
      </div>

      <div className="field-row">
        <div className="field-group">
          <label className="field-label">位置</label>
          <div className="seg-group">
            {POSITIONS.map(p => (
              <button key={p} className={`seg-btn ${position === p ? 'active' : ''}`}
                onClick={() => setPosition(p)}>{p}</button>
            ))}
          </div>
        </div>
        <div className="field-group">
          <label className="field-label">アニメーション</label>
          <select className="field-input" value={animation} onChange={e => setAnimation(e.target.value as CaptionStyle['animation'])}>
            {ANIMATIONS.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
      </div>

      {/* プレビュー */}
      <div className="caption-preview" style={{ fontFamily, fontSize: Math.min(fontSize, 20), color, backgroundColor: bgColor || 'transparent' }}>
        {text || 'プレビュー...'}
      </div>

      <button className="add-btn" onClick={handleAdd} disabled={!text.trim()}>
        + タイムラインに追加
      </button>
    </div>
  )
}

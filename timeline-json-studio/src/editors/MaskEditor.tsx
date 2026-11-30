// src/editors/MaskEditor.tsx
import React, { useState, useRef } from 'react'
import type { EffectEvent } from '../types/timeline-events.types'

interface Props {
  onAdd: (event: EffectEvent) => void
}

interface MaskRect { x: number; y: number; w: number; h: number }

export default function MaskEditor({ onAdd }: Props) {
  const [at, setAt]             = useState(0)
  const [duration, setDuration] = useState(5)
  const [label, setLabel]       = useState('')
  const [color, setColor]       = useState('#000000')
  const [blur, setBlur]         = useState(0)
  const [unit, setUnit]         = useState<'%' | 'px'>('%')
  const [rect, setRect]         = useState<MaskRect>({ x: 20, y: 10, w: 40, h: 8 })
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart]   = useState({ x: 0, y: 0 })
  const [drawMode, setDrawMode]     = useState(false)
  const canvasRef = useRef<HTMLDivElement>(null)

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!drawMode) return
    const rect_ = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - rect_.left) / rect_.width) * 100
    const y = ((e.clientY - rect_.top)  / rect_.height) * 100
    setDragStart({ x, y })
    setIsDragging(true)
    setRect({ x, y, w: 0, h: 0 })
  }

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging || !drawMode) return
    const rect_ = e.currentTarget.getBoundingClientRect()
    const cx = ((e.clientX - rect_.left) / rect_.width) * 100
    const cy = ((e.clientY - rect_.top)  / rect_.height) * 100
    setRect({
      x: Math.min(dragStart.x, cx),
      y: Math.min(dragStart.y, cy),
      w: Math.abs(cx - dragStart.x),
      h: Math.abs(cy - dragStart.y),
    })
  }

  const handleCanvasMouseUp = () => {
    setIsDragging(false)
    setDrawMode(false)
  }

  const handleAdd = () => {
    const event: EffectEvent = {
      kind: 'effect',
      id: `mask-${Date.now()}`,
      at: Number(at),
      duration: Number(duration),
      effect: 'mask',
      params: {
        x: Math.round(rect.x * 10) / 10,
        y: Math.round(rect.y * 10) / 10,
        width: Math.round(rect.w * 10) / 10,
        height: Math.round(rect.h * 10) / 10,
        unit,
        color,
        blur,
        label: label || undefined as any,
      },
    }
    onAdd(event)
    setLabel('')
  }

  return (
    <div className="editor-card">
      <div className="editor-card-header">
        <span className="editor-badge mask">マスク</span>
        <span className="editor-card-title">MASK</span>
      </div>

      {/* ビジュアルキャンバス */}
      <div className="mask-canvas-wrap">
        <div className="mask-canvas-label">
          <span>16:9 プレビュー</span>
          <button className="draw-btn" onClick={() => setDrawMode(true)}>
            {drawMode ? '✏️ ドラッグして描画...' : '✏️ ドラッグで配置'}
          </button>
        </div>
        <div
          ref={canvasRef}
          className={`mask-canvas ${drawMode ? 'draw-mode' : ''}`}
          onMouseDown={handleCanvasMouseDown}
          onMouseMove={handleCanvasMouseMove}
          onMouseUp={handleCanvasMouseUp}
          onMouseLeave={handleCanvasMouseUp}
        >
          {/* グリッドライン */}
          <div className="mask-grid" />
          {/* マスク矩形 */}
          {rect.w > 0 && rect.h > 0 && (
            <div
              className="mask-rect"
              style={{
                left: `${rect.x}%`, top: `${rect.y}%`,
                width: `${rect.w}%`, height: `${rect.h}%`,
                background: blur ? 'transparent' : color,
                backdropFilter: blur ? `blur(${blur * 2}px)` : undefined,
                opacity: 0.85,
              }}
            >
              <span className="mask-rect-label">{label || 'MASK'}</span>
            </div>
          )}
        </div>
      </div>

      {/* 数値入力 */}
      <div className="field-row">
        <div className="field-group">
          <label className="field-label">X ({unit})</label>
          <input className="field-input" type="number" step={0.1}
            value={Math.round(rect.x * 10) / 10}
            onChange={e => setRect(r => ({ ...r, x: Number(e.target.value) }))} />
        </div>
        <div className="field-group">
          <label className="field-label">Y ({unit})</label>
          <input className="field-input" type="number" step={0.1}
            value={Math.round(rect.y * 10) / 10}
            onChange={e => setRect(r => ({ ...r, y: Number(e.target.value) }))} />
        </div>
        <div className="field-group">
          <label className="field-label">W ({unit})</label>
          <input className="field-input" type="number" step={0.1}
            value={Math.round(rect.w * 10) / 10}
            onChange={e => setRect(r => ({ ...r, w: Number(e.target.value) }))} />
        </div>
        <div className="field-group">
          <label className="field-label">H ({unit})</label>
          <input className="field-input" type="number" step={0.1}
            value={Math.round(rect.h * 10) / 10}
            onChange={e => setRect(r => ({ ...r, h: Number(e.target.value) }))} />
        </div>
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
          <label className="field-label">マスク色</label>
          <div className="color-row">
            <input type="color" className="color-picker" value={color} onChange={e => setColor(e.target.value)} />
            <span className="color-value">{color}</span>
          </div>
        </div>
        <div className="field-group">
          <label className="field-label">ぼかし (px)</label>
          <input className="field-input" type="number" min={0} max={50}
            value={blur} onChange={e => setBlur(Number(e.target.value))} />
        </div>
      </div>

      <div className="field-group">
        <label className="field-label">管理ラベル (任意)</label>
        <input className="field-input" value={label} onChange={e => setLabel(e.target.value)}
          placeholder="メールアドレス、電話番号など..." />
      </div>

      <button className="add-btn mask-btn" onClick={handleAdd} disabled={rect.w === 0}>
        + タイムラインに追加
      </button>
    </div>
  )
}

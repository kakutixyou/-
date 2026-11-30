// src/editors/SpeedRampEditor.tsx
// スピードランプ（滑らかな再生速度変化）エディター
import React, { useState, useRef, useEffect } from 'react'
import type { EffectEvent, EasingType, SpeedRampParams } from '../types/timeline-events.types'

interface Props {
  onAdd: (event: EffectEvent) => void
}

const EASINGS: { value: EasingType; label: string; desc: string }[] = [
  { value: 'linear',       label: 'Linear',       desc: '一定速度で変化' },
  { value: 'ease-in',      label: 'Ease In',      desc: 'ゆっくり始まり加速' },
  { value: 'ease-out',     label: 'Ease Out',      desc: '速く始まり減速' },
  { value: 'ease-in-out',  label: 'Ease In-Out',  desc: '両端がなめらか' },
  { value: 'cubic-bezier', label: 'Custom Bézier', desc: '自由にカーブを設定' },
]

// キャンバスにイージングカーブを描画するユーティリティ
function drawCurve(
  canvas: HTMLCanvasElement,
  easing: EasingType,
  bx1: number, by1: number, bx2: number, by2: number,
  startSpeed: number, endSpeed: number
) {
  const ctx = canvas.getContext('2d')!
  const w = canvas.width, h = canvas.height
  ctx.clearRect(0, 0, w, h)

  // グリッド
  ctx.strokeStyle = 'rgba(200,250,95,0.06)'
  ctx.lineWidth = 1
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath(); ctx.moveTo(i * w / 4, 0); ctx.lineTo(i * w / 4, h); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(0, i * h / 4); ctx.lineTo(w, i * h / 4); ctx.stroke()
  }

  // イージング関数
  const ease = (t: number): number => {
    switch (easing) {
      case 'linear':      return t
      case 'ease-in':     return t * t * t
      case 'ease-out':    return 1 - Math.pow(1 - t, 3)
      case 'ease-in-out': return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
      case 'cubic-bezier': {
        // シンプルな近似
        let lo = 0, hi = 1, mid = 0.5
        for (let i = 0; i < 20; i++) {
          const cx = 3 * bx1 * mid * (1 - mid) * (1 - mid) + 3 * bx2 * mid * mid * (1 - mid) + mid * mid * mid
          if (Math.abs(cx - t) < 0.0001) break
          if (cx < t) lo = mid; else hi = mid
          mid = (lo + hi) / 2
        }
        return 3 * by1 * mid * (1 - mid) * (1 - mid) + 3 * by2 * mid * mid * (1 - mid) + mid * mid * mid
      }
      default: return t
    }
  }

  const minS = Math.min(startSpeed, endSpeed)
  const maxS = Math.max(startSpeed, endSpeed)
  const range = maxS - minS || 1

  // カーブ描画
  ctx.beginPath()
  ctx.strokeStyle = '#c8fa5f'
  ctx.lineWidth = 2
  ctx.shadowColor = 'rgba(200,250,95,0.5)'
  ctx.shadowBlur = 6
  for (let px = 0; px <= w; px++) {
    const t = px / w
    const s = startSpeed + (endSpeed - startSpeed) * ease(t)
    const py = h - ((s - minS) / range) * h * 0.8 - h * 0.1
    px === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)
  }
  ctx.stroke()

  // 始点・終点ドット
  ctx.shadowBlur = 0
  ctx.fillStyle = '#c8fa5f'
  const sy = h - ((startSpeed - minS) / range) * h * 0.8 - h * 0.1
  const ey = h - ((endSpeed   - minS) / range) * h * 0.8 - h * 0.1
  ctx.beginPath(); ctx.arc(4,    sy, 4, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.arc(w - 4, ey, 4, 0, Math.PI * 2); ctx.fill()

  // ラベル
  ctx.fillStyle = 'rgba(200,250,95,0.5)'
  ctx.font = '10px JetBrains Mono, monospace'
  ctx.fillText(`${startSpeed}x`, 8, sy - 8)
  ctx.fillText(`${endSpeed}x`,   w - 32, ey - 8)
}

export default function SpeedRampEditor({ onAdd }: Props) {
  const [at, setAt]             = useState(5)
  const [duration, setDuration] = useState(2)
  const [startSpeed, setStart]  = useState(1.0)
  const [endSpeed, setEnd]      = useState(0.25)
  const [easing, setEasing]     = useState<EasingType>('ease-in-out')
  const [bx1, setBx1]           = useState(0.42)
  const [by1, setBy1]           = useState(0)
  const [bx2, setBx2]           = useState(0.58)
  const [by2, setBy2]           = useState(1)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (canvasRef.current) {
      drawCurve(canvasRef.current, easing, bx1, by1, bx2, by2, startSpeed, endSpeed)
    }
  }, [easing, bx1, by1, bx2, by2, startSpeed, endSpeed])

  const handleAdd = () => {
    const params: SpeedRampParams = {
      startSpeed, endSpeed, easing,
      ...(easing === 'cubic-bezier' ? { bezierX1: bx1, bezierY1: by1, bezierX2: bx2, bezierY2: by2 } : {})
    }
    const event: EffectEvent = {
      kind: 'effect',
      id: `spd-${Date.now()}`,
      at: Number(at),
      duration: Number(duration),
      effect: 'speed-ramp',
      params: params as unknown as Record<string, string | number | boolean>,
    }
    onAdd(event)
  }

  const presetRamps = [
    { label: '通常→スロー',  s: 1.0, e: 0.25, ease: 'ease-in'     as EasingType },
    { label: 'スロー→通常',  s: 0.25, e: 1.0,  ease: 'ease-out'    as EasingType },
    { label: '加速',          s: 1.0, e: 3.0,  ease: 'ease-in'     as EasingType },
    { label: '劇的スロー',    s: 1.0, e: 0.05, ease: 'ease-in-out' as EasingType },
  ]

  return (
    <div className="editor-card">
      <div className="editor-card-header">
        <span className="editor-badge speed">速度</span>
        <span className="editor-card-title">SPEED RAMP</span>
      </div>

      {/* プリセット */}
      <div className="field-group">
        <label className="field-label">プリセット</label>
        <div className="preset-grid">
          {presetRamps.map(p => (
            <button key={p.label} className="preset-btn"
              onClick={() => { setStart(p.s); setEnd(p.e); setEasing(p.ease) }}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* カーブビジュアライザー */}
      <div className="curve-wrap">
        <div className="curve-label">
          <span>速度カーブ</span>
          <span className="curve-formula">
            {startSpeed}x → {endSpeed}x ({duration}s)
          </span>
        </div>
        <canvas
          ref={canvasRef}
          width={380} height={120}
          className="curve-canvas"
        />
      </div>

      {/* 速度スライダー */}
      <div className="speed-sliders">
        <div className="speed-slider-row">
          <span className="speed-label start">START</span>
          <div className="speed-track">
            <input type="range" min={0.05} max={4} step={0.05}
              value={startSpeed}
              onChange={e => setStart(Number(e.target.value))}
              className="speed-range start-range"
            />
          </div>
          <div className="speed-input-wrap">
            <input type="number" min={0.05} max={4} step={0.05}
              value={startSpeed}
              onChange={e => setStart(Number(e.target.value))}
              className="speed-num-input"
            />
            <span className="speed-unit">×</span>
          </div>
        </div>

        <div className="speed-arrow">↓</div>

        <div className="speed-slider-row">
          <span className="speed-label end">END</span>
          <div className="speed-track">
            <input type="range" min={0.05} max={4} step={0.05}
              value={endSpeed}
              onChange={e => setEnd(Number(e.target.value))}
              className="speed-range end-range"
            />
          </div>
          <div className="speed-input-wrap">
            <input type="number" min={0.05} max={4} step={0.05}
              value={endSpeed}
              onChange={e => setEnd(Number(e.target.value))}
              className="speed-num-input"
            />
            <span className="speed-unit">×</span>
          </div>
        </div>
      </div>

      {/* タイミング */}
      <div className="field-row">
        <div className="field-group">
          <label className="field-label">開始時刻 (秒)</label>
          <input className="field-input" type="number" min={0} step={0.1}
            value={at} onChange={e => setAt(Number(e.target.value))} />
        </div>
        <div className="field-group">
          <label className="field-label">区間の長さ (秒)</label>
          <input className="field-input" type="number" min={0.1} step={0.1}
            value={duration} onChange={e => setDuration(Number(e.target.value))} />
        </div>
      </div>

      {/* イージング */}
      <div className="field-group">
        <label className="field-label">イージング</label>
        <div className="easing-grid">
          {EASINGS.map(e => (
            <button key={e.value}
              className={`easing-btn ${easing === e.value ? 'active' : ''}`}
              onClick={() => setEasing(e.value)}>
              <span className="easing-name">{e.label}</span>
              <span className="easing-desc">{e.desc}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Cubic Bezier カスタム */}
      {easing === 'cubic-bezier' && (
        <div className="params-box">
          <div className="params-title">Cubic Bézier カスタム値</div>
          <div className="bezier-hint">cubic-bezier({bx1}, {by1}, {bx2}, {by2})</div>
          <div className="field-row">
            {[
              { label: 'X1', val: bx1, set: setBx1, min: 0, max: 1 },
              { label: 'Y1', val: by1, set: setBy1, min: -2, max: 2 },
              { label: 'X2', val: bx2, set: setBx2, min: 0, max: 1 },
              { label: 'Y2', val: by2, set: setBy2, min: -2, max: 2 },
            ].map(f => (
              <div key={f.label} className="field-group">
                <label className="field-label">{f.label}</label>
                <input className="field-input" type="number"
                  min={f.min} max={f.max} step={0.01}
                  value={f.val} onChange={e => f.set(Number(e.target.value))} />
              </div>
            ))}
          </div>
        </div>
      )}

      <button className="add-btn speed-btn" onClick={handleAdd}>
        + タイムラインに追加
      </button>
    </div>
  )
}

// src/editors/TransitionEditor.tsx
// クリップ間トランジション設定エディター
import React, { useState, useEffect, useRef } from 'react'
import type { EffectEvent, TransitionType, EasingType, TransitionParams } from '../types/timeline-events.types'

interface Props {
  onAdd: (event: EffectEvent) => void
}

interface TransitionDef {
  type:    TransitionType
  label:   string
  icon:    string
  desc:    string
  color:   string
  preview: (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => void
}

// 各トランジションのcanvasプレビュー描画関数
const TRANSITIONS: TransitionDef[] = [
  {
    type: 'crossfade', label: 'Crossfade', icon: '◐', desc: 'ブレンドで切り替え', color: '#c8fa5f',
    preview: (ctx, t, w, h) => {
      ctx.fillStyle = `hsl(220, 60%, ${20 + t * 30}%)`
      ctx.fillRect(0, 0, w, h)
      ctx.globalAlpha = t
      ctx.fillStyle = `hsl(160, 60%, ${50}%)`
      ctx.fillRect(0, 0, w, h)
      ctx.globalAlpha = 1
    }
  },
  {
    type: 'wipe-left', label: 'Wipe Left', icon: '←', desc: '左から拭き取り', color: '#38bdf8',
    preview: (ctx, t, w, h) => {
      ctx.fillStyle = '#1e3a5f'; ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#0f4c3a'; ctx.fillRect(0, 0, t * w, h)
    }
  },
  {
    type: 'wipe-right', label: 'Wipe Right', icon: '→', desc: '右から拭き取り', color: '#38bdf8',
    preview: (ctx, t, w, h) => {
      ctx.fillStyle = '#0f4c3a'; ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#1e3a5f'; ctx.fillRect((1 - t) * w, 0, w, h)
    }
  },
  {
    type: 'wipe-up', label: 'Wipe Up', icon: '↑', desc: '上から拭き取り', color: '#38bdf8',
    preview: (ctx, t, w, h) => {
      ctx.fillStyle = '#1e3a5f'; ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#3a1e5f'; ctx.fillRect(0, 0, w, t * h)
    }
  },
  {
    type: 'wipe-down', label: 'Wipe Down', icon: '↓', desc: '下から拭き取り', color: '#38bdf8',
    preview: (ctx, t, w, h) => {
      ctx.fillStyle = '#3a1e5f'; ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#1e3a5f'; ctx.fillRect(0, (1 - t) * h, w, h)
    }
  },
  {
    type: 'zoom-in', label: 'Zoom In', icon: '⊕', desc: 'ズームイン切替', color: '#fb923c',
    preview: (ctx, t, w, h) => {
      ctx.fillStyle = '#1a0a00'; ctx.fillRect(0, 0, w, h)
      const s = t
      ctx.save()
      ctx.translate(w / 2, h / 2)
      ctx.scale(s, s)
      ctx.fillStyle = '#4a2a0a'
      ctx.fillRect(-w / 2, -h / 2, w, h)
      ctx.restore()
    }
  },
  {
    type: 'zoom-out', label: 'Zoom Out', icon: '⊖', desc: 'ズームアウト切替', color: '#fb923c',
    preview: (ctx, t, w, h) => {
      ctx.fillStyle = '#4a2a0a'; ctx.fillRect(0, 0, w, h)
      const s = 1 + (1 - t) * 1.5
      ctx.save()
      ctx.translate(w / 2, h / 2)
      ctx.scale(s, s)
      ctx.fillStyle = '#1a0a00'
      ctx.fillRect(-w / 2, -h / 2, w, h)
      ctx.restore()
    }
  },
  {
    type: 'slide-left', label: 'Slide Left', icon: '⟵', desc: 'スライドイン(左)', color: '#a78bfa',
    preview: (ctx, t, w, h) => {
      ctx.fillStyle = '#1e0a3a'; ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#3a1a6a'; ctx.fillRect((1 - t) * w, 0, w, h)
    }
  },
  {
    type: 'slide-right', label: 'Slide Right', icon: '⟶', desc: 'スライドイン(右)', color: '#a78bfa',
    preview: (ctx, t, w, h) => {
      ctx.fillStyle = '#3a1a6a'; ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#1e0a3a'; ctx.fillRect(-t * w, 0, w, h)
    }
  },
  {
    type: 'dissolve', label: 'Dissolve', icon: '✦', desc: 'ノイズ溶解', color: '#f9a8d4',
    preview: (ctx, t, w, h) => {
      ctx.fillStyle = '#1a0030'; ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 200 * t; i++) {
        ctx.fillStyle = `rgba(249,168,212,${Math.random() * 0.8})`
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2)
      }
    }
  },
  {
    type: 'flash', label: 'Flash', icon: '⚡', desc: 'フラッシュ切替', color: '#fde68a',
    preview: (ctx, t, w, h) => {
      const a = t < 0.5 ? t * 2 : (1 - t) * 2
      ctx.fillStyle = '#00001a'; ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = `rgba(255,255,200,${a})`; ctx.fillRect(0, 0, w, h)
    }
  },
  {
    type: 'spin', label: 'Spin', icon: '↻', desc: '回転しながら切替', color: '#86efac',
    preview: (ctx, t, w, h) => {
      ctx.fillStyle = '#0a1a00'; ctx.fillRect(0, 0, w, h)
      ctx.save()
      ctx.translate(w / 2, h / 2)
      ctx.rotate(t * Math.PI * 2)
      ctx.fillStyle = '#1a4a00'
      ctx.fillRect(-w / 2, -h / 2, w, h)
      ctx.restore()
    }
  },
  {
    type: 'glitch-cut', label: 'Glitch Cut', icon: '▓', desc: 'グリッチ切替', color: '#f87171',
    preview: (ctx, t, w, h) => {
      ctx.fillStyle = '#1a0000'; ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 5; i++) {
        const y = Math.random() * h
        const offset = (Math.random() - 0.5) * 20 * t
        ctx.fillStyle = `rgba(248,113,113,${t * 0.8})`
        ctx.fillRect(offset, y, w, h / 8)
      }
    }
  },
]

const EASINGS: EasingType[] = ['linear', 'ease-in', 'ease-out', 'ease-in-out']

// アニメーションプレビューcanvasコンポーネント
function TransitionCard({
  def, selected, onSelect
}: { def: TransitionDef; selected: boolean; onSelect: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animRef   = useRef<number>(0)
  const tRef      = useRef(0)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    const w = canvas.width, h = canvas.height

    const tick = () => {
      tRef.current = (tRef.current + 0.015) % 1
      ctx.clearRect(0, 0, w, h)
      def.preview(ctx, tRef.current, w, h)
      animRef.current = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(animRef.current)
  }, [def])

  return (
    <button
      className={`transition-card ${selected ? 'active' : ''}`}
      style={selected ? { borderColor: def.color, boxShadow: `0 0 8px ${def.color}44` } : {}}
      onClick={onSelect}
    >
      <canvas ref={canvasRef} width={72} height={40} className="transition-preview-canvas" />
      <div className="transition-card-info">
        <span className="transition-card-icon" style={{ color: def.color }}>{def.icon}</span>
        <span className="transition-card-label">{def.label}</span>
        <span className="transition-card-desc">{def.desc}</span>
      </div>
      {selected && <div className="transition-selected-dot" style={{ background: def.color }} />}
    </button>
  )
}

export default function TransitionEditor({ onAdd }: Props) {
  const [selected, setSelected]     = useState<TransitionType>('crossfade')
  const [durationMs, setDurationMs] = useState(500)
  const [easing, setEasing]         = useState<EasingType>('ease-in-out')
  const [at, setAt]                 = useState(10)
  const [fromClip, setFromClip]     = useState('')
  const [toClip, setToClip]         = useState('')

  const selectedDef = TRANSITIONS.find(t => t.type === selected)!

  const handleAdd = () => {
    const params: TransitionParams = {
      type: selected, durationMs, easing,
      fromClipId: fromClip || undefined,
      toClipId:   toClip   || undefined,
    }
    const event: EffectEvent = {
      kind: 'effect',
      id: `tr-${Date.now()}`,
      at: Number(at),
      duration: durationMs / 1000,
      effect: 'transition',
      params: params as unknown as Record<string, string | number | boolean>,
    }
    onAdd(event)
  }

  return (
    <div className="editor-card">
      <div className="editor-card-header">
        <span className="editor-badge transition">切替</span>
        <span className="editor-card-title">TRANSITION</span>
        {selectedDef && (
          <span className="transition-selected-name" style={{ color: selectedDef.color }}>
            {selectedDef.icon} {selectedDef.label}
          </span>
        )}
      </div>

      {/* トランジションカードグリッド */}
      <div className="field-group">
        <label className="field-label">トランジション種別（アニメーション付きプレビュー）</label>
        <div className="transition-grid">
          {TRANSITIONS.map(def => (
            <TransitionCard
              key={def.type}
              def={def}
              selected={selected === def.type}
              onSelect={() => setSelected(def.type)}
            />
          ))}
        </div>
      </div>

      {/* タイミング設定 */}
      <div className="field-row">
        <div className="field-group">
          <label className="field-label">発生時刻 (秒)</label>
          <input className="field-input" type="number" min={0} step={0.1}
            value={at} onChange={e => setAt(Number(e.target.value))} />
        </div>
        <div className="field-group">
          <label className="field-label">持続時間 (ms)</label>
          <div style={{ position: 'relative' }}>
            <input className="field-input" type="number" min={50} max={3000} step={50}
              value={durationMs} onChange={e => setDurationMs(Number(e.target.value))} />
          </div>
        </div>
      </div>

      {/* 持続時間スライダー */}
      <div className="field-group">
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
          <label className="field-label">持続時間</label>
          <span style={{ fontSize: 10, color: selectedDef.color }}>{durationMs}ms = {(durationMs / 1000).toFixed(2)}s</span>
        </div>
        <div className="duration-slider-wrap">
          {[100, 200, 300, 500, 700, 1000, 1500, 2000].map(ms => (
            <button key={ms}
              className={`duration-preset ${durationMs === ms ? 'active' : ''}`}
              style={durationMs === ms ? { borderColor: selectedDef.color, color: selectedDef.color } : {}}
              onClick={() => setDurationMs(ms)}>
              {ms < 1000 ? `${ms}ms` : `${ms / 1000}s`}
            </button>
          ))}
        </div>
        <input type="range" min={50} max={3000} step={50}
          value={durationMs}
          onChange={e => setDurationMs(Number(e.target.value))}
          className="grade-range"
          style={{ '--accent': selectedDef.color, '--pct': `${((durationMs - 50) / 2950) * 100}%` } as React.CSSProperties}
        />
      </div>

      {/* イージング */}
      <div className="field-group">
        <label className="field-label">イージング</label>
        <div className="seg-group">
          {EASINGS.map(e => (
            <button key={e}
              className={`seg-btn ${easing === e ? 'active' : ''}`}
              style={easing === e ? { borderColor: selectedDef.color, color: selectedDef.color, background: `${selectedDef.color}18` } : {}}
              onClick={() => setEasing(e)}>{e}</button>
          ))}
        </div>
      </div>

      {/* クリップID（任意） */}
      <div className="field-row">
        <div className="field-group">
          <label className="field-label">From Clip ID (任意)</label>
          <input className="field-input" value={fromClip} onChange={e => setFromClip(e.target.value)}
            placeholder="clip-001" />
        </div>
        <div className="field-group">
          <label className="field-label">To Clip ID (任意)</label>
          <input className="field-input" value={toClip} onChange={e => setToClip(e.target.value)}
            placeholder="clip-002" />
        </div>
      </div>

      <button className="add-btn transition-btn"
        style={{ background: selectedDef.color }}
        onClick={handleAdd}>
        + タイムラインに追加
      </button>
    </div>
  )
}

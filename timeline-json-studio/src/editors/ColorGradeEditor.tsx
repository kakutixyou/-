// src/editors/ColorGradeEditor.tsx
// Filmora風 高度なカラーグレーディングエディター
import React, { useState, useCallback } from 'react'
import type { EffectEvent, ColorGradingParams } from '../types/timeline-events.types'

interface Props {
  onAdd: (event: EffectEvent) => void
}

type ParamKey = keyof ColorGradingParams

interface ParamDef {
  key:      ParamKey
  label:    string
  min:      number
  max:      number
  step:     number
  unit:     string
  group:    'light' | 'color' | 'detail'
  accent:   string
}

const PARAMS: ParamDef[] = [
  // ---- Light ----
  { key: 'exposure',    label: 'Exposure',    min: -5,   max: 5,   step: 0.1,  unit: 'EV', group: 'light',  accent: '#fde68a' },
  { key: 'contrast',    label: 'Contrast',    min: -100, max: 100, step: 1,    unit: '',   group: 'light',  accent: '#fde68a' },
  { key: 'highlights',  label: 'Highlights',  min: -100, max: 100, step: 1,    unit: '',   group: 'light',  accent: '#e2e8f0' },
  { key: 'shadows',     label: 'Shadows',     min: -100, max: 100, step: 1,    unit: '',   group: 'light',  accent: '#94a3b8' },
  { key: 'whites',      label: 'Whites',      min: -100, max: 100, step: 1,    unit: '',   group: 'light',  accent: '#f8fafc' },
  { key: 'blacks',      label: 'Blacks',      min: -100, max: 100, step: 1,    unit: '',   group: 'light',  accent: '#1e293b' },
  // ---- Color ----
  { key: 'temperature', label: 'Temperature', min: -100, max: 100, step: 1,    unit: 'K',  group: 'color',  accent: '#7dd3fc' },
  { key: 'tint',        label: 'Tint',        min: -100, max: 100, step: 1,    unit: '',   group: 'color',  accent: '#86efac' },
  { key: 'saturation',  label: 'Saturation',  min: -100, max: 100, step: 1,    unit: '',   group: 'color',  accent: '#f9a8d4' },
  { key: 'vibrance',    label: 'Vibrance',    min: -100, max: 100, step: 1,    unit: '',   group: 'color',  accent: '#c4b5fd' },
  // ---- Detail ----
  { key: 'sharpness',   label: 'Sharpness',   min: 0,    max: 100, step: 1,    unit: '',   group: 'detail', accent: '#c8fa5f' },
]

const GROUP_LABELS = {
  light:  { label: 'LIGHT',  icon: '☀️' },
  color:  { label: 'COLOR',  icon: '🎨' },
  detail: { label: 'DETAIL', icon: '🔍' },
}

const DEFAULT_PARAMS: ColorGradingParams = {
  temperature: 0, tint: 0, exposure: 0, contrast: 0,
  highlights: 0, shadows: 0, whites: 0, blacks: 0,
  saturation: 0, vibrance: 0, sharpness: 0,
}

// LUT プリセット
const PRESETS: { label: string; params: Partial<ColorGradingParams> }[] = [
  { label: 'Cinematic',   params: { contrast: 20, highlights: -15, shadows: 10, saturation: -10, temperature: 5 } },
  { label: 'Warm Summer', params: { temperature: 30, tint: 5, exposure: 0.3, saturation: 15, vibrance: 20 } },
  { label: 'Cold Blue',   params: { temperature: -40, tint: -10, saturation: -5, shadows: -10 } },
  { label: 'Faded Matte', params: { contrast: -20, blacks: 20, whites: -10, saturation: -15 } },
  { label: 'Golden Hour', params: { temperature: 50, tint: 10, exposure: 0.5, highlights: -20, saturation: 20 } },
  { label: 'Moonlight',   params: { temperature: -60, exposure: -0.5, saturation: -20, contrast: 10 } },
]

export default function ColorGradeEditor({ onAdd }: Props) {
  const [params, setParams]     = useState<ColorGradingParams>({ ...DEFAULT_PARAMS })
  const [at, setAt]             = useState(0)
  const [duration, setDuration] = useState(0)  // 0 = 動画全体
  const [activeGroup, setActiveGroup] = useState<'light' | 'color' | 'detail'>('light')

  const update = useCallback((key: ParamKey, val: number) => {
    setParams(p => ({ ...p, [key]: val }))
  }, [])

  const applyPreset = (preset: Partial<ColorGradingParams>) => {
    setParams({ ...DEFAULT_PARAMS, ...preset })
  }

  const reset = () => setParams({ ...DEFAULT_PARAMS })

  const handleAdd = () => {
    const event: EffectEvent = {
      kind: 'effect',
      id: `cg-${Date.now()}`,
      at: Number(at),
      duration: Number(duration) || undefined,
      effect: 'color-grading',
      params: params as unknown as Record<string, string | number | boolean>,
    }
    onAdd(event)
  }

  const groupParams = PARAMS.filter(p => p.group === activeGroup)
  const hasChanges  = PARAMS.some(p => params[p.key] !== 0)

  // CSSフィルターをリアルタイムプレビュー用に計算
  const previewFilter = [
    `brightness(${1 + params.exposure * 0.1})`,
    `contrast(${1 + params.contrast * 0.005})`,
    `saturate(${1 + params.saturation * 0.01})`,
    `sepia(${Math.max(0, params.temperature) * 0.003})`,
    `hue-rotate(${params.tint * 0.5}deg)`,
  ].join(' ')

  return (
    <div className="editor-card">
      <div className="editor-card-header">
        <span className="editor-badge grade">色調</span>
        <span className="editor-card-title">COLOR GRADING</span>
        {hasChanges && (
          <button className="reset-btn" onClick={reset}>↺ Reset</button>
        )}
      </div>

      {/* プリセット */}
      <div className="field-group">
        <label className="field-label">LUT プリセット</label>
        <div className="preset-grid">
          {PRESETS.map(p => (
            <button key={p.label} className="preset-btn grade-preset"
              onClick={() => applyPreset(p.params)}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* カラープレビューバー */}
      <div className="grade-preview-bar" style={{ filter: previewFilter }}>
        <div className="grade-preview-gradient" />
        <span className="grade-preview-label">プレビュー</span>
      </div>

      {/* グループタブ */}
      <div className="grade-group-tabs">
        {(Object.keys(GROUP_LABELS) as Array<'light' | 'color' | 'detail'>).map(g => (
          <button key={g}
            className={`grade-group-tab ${activeGroup === g ? 'active' : ''}`}
            onClick={() => setActiveGroup(g)}>
            <span>{GROUP_LABELS[g].icon}</span>
            <span>{GROUP_LABELS[g].label}</span>
          </button>
        ))}
      </div>

      {/* スライダー群 */}
      <div className="grade-sliders">
        {groupParams.map(p => {
          const val     = params[p.key]
          const pct     = ((val - p.min) / (p.max - p.min)) * 100
          const isZero  = val === 0
          const isPos   = val > 0

          return (
            <div key={p.key} className="grade-row">
              <div className="grade-row-header">
                <span className="grade-param-label">{p.label}</span>
                <div className="grade-val-wrap">
                  <input
                    type="number"
                    className={`grade-num-input ${!isZero ? 'active' : ''}`}
                    style={!isZero ? { color: p.accent } : {}}
                    min={p.min} max={p.max} step={p.step}
                    value={val}
                    onChange={e => update(p.key, Number(e.target.value))}
                  />
                  {p.unit && <span className="grade-unit">{p.unit}</span>}
                </div>
              </div>

              <div className="grade-slider-wrap">
                {/* ゼロポイントライン */}
                <div className="grade-zero-line"
                  style={{ left: `${((0 - p.min) / (p.max - p.min)) * 100}%` }} />

                <input
                  type="range"
                  className="grade-range"
                  style={{ '--accent': p.accent, '--pct': `${pct}%` } as React.CSSProperties}
                  min={p.min} max={p.max} step={p.step}
                  value={val}
                  onChange={e => update(p.key, Number(e.target.value))}
                />

                {/* ゼロに戻すボタン */}
                {!isZero && (
                  <button className="grade-zero-btn" onClick={() => update(p.key, 0)}>○</button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* タイミング */}
      <div className="field-row">
        <div className="field-group">
          <label className="field-label">開始 (秒)</label>
          <input className="field-input" type="number" min={0} step={0.1}
            value={at} onChange={e => setAt(Number(e.target.value))} />
        </div>
        <div className="field-group">
          <label className="field-label">持続時間 (秒) 0=全体</label>
          <input className="field-input" type="number" min={0} step={0.1}
            value={duration} onChange={e => setDuration(Number(e.target.value))} />
        </div>
      </div>

      <button className="add-btn grade-btn" onClick={handleAdd}>
        + タイムラインに追加
      </button>
    </div>
  )
}

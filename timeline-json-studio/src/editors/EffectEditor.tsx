// src/editors/EffectEditor.tsx
import React, { useState } from 'react'
import type { EffectEvent, EffectType, ParticleShape } from '../types/timeline-events.types'

interface Props {
  onAdd: (event: EffectEvent) => void
}

type EffectGroup = { label: string; effects: { value: EffectType; label: string }[] }

const EFFECT_GROUPS: EffectGroup[] = [
  {
    label: '映像', effects: [
      { value: 'fade-in',     label: 'フェードイン' },
      { value: 'fade-out',    label: 'フェードアウト' },
      { value: 'zoom',        label: 'ズーム' },
      { value: 'shake',       label: 'シェイク' },
      { value: 'flash',       label: 'フラッシュ' },
      { value: 'blur',        label: 'ブラー' },
      { value: 'glitch',      label: 'グリッチ' },
      { value: 'color-grade', label: 'カラーグレーディング' },
    ]
  },
  {
    label: 'パーティクル・オーバーレイ', effects: [
      { value: 'particle',      label: 'パーティクル' },
      { value: 'color-overlay', label: 'カラーオーバーレイ' },
      { value: 'css-filter',    label: 'CSSフィルター' },
    ]
  },
  {
    label: '音声', effects: [
      { value: 'sound-effect', label: '効果音' },
      { value: 'bgm-change',   label: 'BGM切替' },
    ]
  },
  {
    label: 'システム', effects: [
      { value: 'layout-change', label: 'レイアウト変更' },
      { value: 'unity-params',  label: 'Unityパラメータ' },
      { value: 'blender-render',label: 'Blenderレンダー' },
    ]
  },
]

const SHAPES: { value: ParticleShape; label: string }[] = [
  { value: 'diamond', label: 'ひし形' },
  { value: 'circle',  label: '円' },
  { value: 'star',    label: '星' },
  { value: 'sakura',  label: '桜' },
  { value: 'heart',   label: 'ハート' },
]

const OVERLAYS = [
  { value: 'underwater', label: '水中' },
  { value: 'sunset',     label: '夕焼け' },
  { value: 'night',      label: '夜' },
  { value: 'warm',       label: '温かい' },
  { value: 'cold',       label: '冷たい' },
  { value: 'sepia',      label: 'セピア' },
]

export default function EffectEditor({ onAdd }: Props) {
  const [effect, setEffect]     = useState<EffectType>('zoom')
  const [at, setAt]             = useState(0)
  const [duration, setDuration] = useState(2)

  // Particle params
  const [shape, setShape]       = useState<ParticleShape>('diamond')
  const [count, setCount]       = useState(80)
  const [color, setColor]       = useState('#ff6b9d')
  const [pSize, setPSize]       = useState(20)
  const [gravity, setGravity]   = useState(0.3)
  const [wind, setWind]         = useState(0)

  // Color overlay params
  const [preset, setPreset]     = useState('underwater')
  const [customFilter, setCustomFilter] = useState('')

  // Zoom params
  const [scale, setScale]       = useState(1.5)

  const buildParams = (): Record<string, string | number | boolean> => {
    switch (effect) {
      case 'particle':
        return { shape, count, color, size: pSize, gravity, wind, rotate: true, fadeOut: true, spread: 'random' }
      case 'color-overlay':
        return customFilter ? { filter: customFilter } : { preset }
      case 'css-filter':
        return { filter: customFilter || 'sepia(0.5) brightness(0.9)' }
      case 'zoom':
        return { scale, easing: 'ease-out' }
      case 'shake':
        return { intensity: 8, frequency: 20 }
      case 'color-grade':
        return { saturation: 0.3, contrast: 1.2, brightness: 1.0 }
      default:
        return {}
    }
  }

  const handleAdd = () => {
    const event: EffectEvent = {
      kind: 'effect',
      id: `eff-${Date.now()}`,
      at: Number(at),
      duration: Number(duration),
      effect,
      params: buildParams(),
    }
    onAdd(event)
  }

  return (
    <div className="editor-card">
      <div className="editor-card-header">
        <span className="editor-badge effect">演出</span>
        <span className="editor-card-title">EFFECT</span>
      </div>

      <div className="field-group">
        <label className="field-label">エフェクト種別</label>
        <select className="field-input" value={effect} onChange={e => setEffect(e.target.value as EffectType)}>
          {EFFECT_GROUPS.map(g => (
            <optgroup key={g.label} label={g.label}>
              {g.effects.map(ef => <option key={ef.value} value={ef.value}>{ef.label}</option>)}
            </optgroup>
          ))}
        </select>
      </div>

      <div className="field-row">
        <div className="field-group">
          <label className="field-label">開始 (秒)</label>
          <input className="field-input" type="number" min={0} step={0.1}
            value={at} onChange={e => setAt(Number(e.target.value))} />
        </div>
        <div className="field-group">
          <label className="field-label">持続時間 (秒)</label>
          <input className="field-input" type="number" min={0} step={0.1}
            value={duration} onChange={e => setDuration(Number(e.target.value))} />
        </div>
      </div>

      {/* 動的パラメータ */}
      {effect === 'particle' && (
        <div className="params-box">
          <div className="params-title">パーティクル設定</div>
          <div className="field-row">
            <div className="field-group">
              <label className="field-label">形状</label>
              <select className="field-input" value={shape} onChange={e => setShape(e.target.value as ParticleShape)}>
                {SHAPES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div className="field-group">
              <label className="field-label">個数</label>
              <input className="field-input" type="number" min={1} max={500}
                value={count} onChange={e => setCount(Number(e.target.value))} />
            </div>
          </div>
          <div className="field-row">
            <div className="field-group">
              <label className="field-label">色</label>
              <div className="color-row">
                <input type="color" className="color-picker" value={color} onChange={e => setColor(e.target.value)} />
                <span className="color-value">{color}</span>
              </div>
            </div>
            <div className="field-group">
              <label className="field-label">サイズ</label>
              <input className="field-input" type="number" min={1} max={100}
                value={pSize} onChange={e => setPSize(Number(e.target.value))} />
            </div>
          </div>
          <div className="field-row">
            <div className="field-group">
              <label className="field-label">重力</label>
              <input className="field-input range-input" type="range" min={0} max={2} step={0.1}
                value={gravity} onChange={e => setGravity(Number(e.target.value))} />
              <span className="range-val">{gravity}</span>
            </div>
            <div className="field-group">
              <label className="field-label">風</label>
              <input className="field-input range-input" type="range" min={-2} max={2} step={0.1}
                value={wind} onChange={e => setWind(Number(e.target.value))} />
              <span className="range-val">{wind}</span>
            </div>
          </div>
        </div>
      )}

      {effect === 'color-overlay' && (
        <div className="params-box">
          <div className="params-title">オーバーレイ設定</div>
          <div className="field-group">
            <label className="field-label">プリセット</label>
            <div className="preset-grid">
              {OVERLAYS.map(o => (
                <button key={o.value} className={`preset-btn ${preset === o.value ? 'active' : ''}`}
                  onClick={() => { setPreset(o.value); setCustomFilter('') }}>{o.label}</button>
              ))}
            </div>
          </div>
          <div className="field-group">
            <label className="field-label">カスタムCSSフィルター (任意)</label>
            <input className="field-input" value={customFilter}
              onChange={e => setCustomFilter(e.target.value)}
              placeholder="hue-rotate(180deg) saturate(1.5)" />
          </div>
        </div>
      )}

      {effect === 'css-filter' && (
        <div className="params-box">
          <div className="params-title">CSSフィルター</div>
          <div className="field-group">
            <label className="field-label">filter プロパティ値</label>
            <input className="field-input" value={customFilter}
              onChange={e => setCustomFilter(e.target.value)}
              placeholder="blur(4px) brightness(0.8)" />
          </div>
        </div>
      )}

      {effect === 'zoom' && (
        <div className="params-box">
          <div className="params-title">ズーム設定</div>
          <div className="field-group">
            <label className="field-label">スケール倍率</label>
            <input className="field-input range-input" type="range" min={1} max={3} step={0.1}
              value={scale} onChange={e => setScale(Number(e.target.value))} />
            <span className="range-val">×{scale}</span>
          </div>
        </div>
      )}

      <button className="add-btn effect-btn" onClick={handleAdd}>
        + タイムラインに追加
      </button>
    </div>
  )
}

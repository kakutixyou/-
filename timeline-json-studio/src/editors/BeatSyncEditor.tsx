// src/editors/BeatSyncEditor.tsx
// 音ハメ（BPMに合わせたエフェクト自動配置）エディター
import React, { useState, useEffect, useRef, useCallback } from 'react'
// import type {
//   EffectEvent, BeatDivision, BeatEffectType, BeatEvent, BeatSyncParams
// } from '../types/timeline-events.types'
import type { EffectEvent, BeatEffectType,BeatEvent, BeatDivision, EffectType,BeatSyncParams } from '@shared/types/timeline-events.types'
interface Props {
  onAdd: (events: EffectEvent[]) => void
}

const BEAT_DIVISIONS: { id: BeatDivision; label: string; desc: string; icon: string }[] = [
  { id: '4beat',   label: '4つ打ち',  desc: '1拍ごと（ドンドンドンドン）', icon: '♩' },
  { id: '8beat',   label: '8ビート',  desc: '半拍ごと（ドタドタ…）',       icon: '♪' },
  { id: '16beat',  label: '16ビート', desc: '1/4拍ごと（細かく刻む）',      icon: '♬' },
  { id: 'offbeat', label: '裏拍',     desc: '拍の間（タン・タン…）',         icon: '↔' },
  { id: 'custom',  label: 'カスタム', desc: '拍オフセットを手動設定',        icon: '✦' },
]

const EFFECT_OPTIONS: { id: BeatEffectType; label: string; icon: string; color: string }[] = [
  { id: 'zoom',        label: 'ズーム',      icon: '⊕', color: '#fb923c' },
  { id: 'shake',       label: 'シェイク',    icon: '〰', color: '#f87171' },
  { id: 'flash',       label: 'フラッシュ',  icon: '⚡', color: '#fde68a' },
  { id: 'cut',         label: 'カット',      icon: '✂', color: '#38bdf8' },
  { id: 'color-flash', label: 'カラーフラッシュ', icon: '◉', color: '#a78bfa' },
  { id: 'blur-pulse',  label: 'ブラーパルス', icon: '◎', color: '#86efac' },
]

function calcBeats(
  bpm: number,
  startAt: number,
  bars: number,
  division: BeatDivision,
  customBeats: number[]
): BeatEvent[] {
  const secPerBeat = 60 / bpm
  const beats: BeatEvent[] = []

  if (division === 'custom') {
    customBeats.forEach((offset, i) => {
      const at = startAt + offset
      beats.push({ beat: i + 1, at, barIndex: 0, beatIndex: i, strong: i === 0 })
    })
    return beats
  }

  const divMap: Record<BeatDivision, number[]> = {
    '4beat':  [0, 1, 2, 3],
    '8beat':  [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5],
    '16beat': [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75],
    'offbeat':[0.5, 1.5, 2.5, 3.5],
    'custom': [],
  }

  const divOffsets = divMap[division]
  let beatNum = 1

  for (let bar = 0; bar < bars; bar++) {
    const barStart = startAt + bar * 4 * secPerBeat
    divOffsets.forEach((offset, bi) => {
      const at = barStart + offset * secPerBeat
      beats.push({
        beat:       beatNum++,
        at:         Math.round(at * 1000) / 1000,
        barIndex:   bar,
        beatIndex:  bi,
        strong:     offset === 0,
      })
    })
  }
  return beats
}

// ---- ビジュアライザー（グリッド） ----
function BeatGrid({ beats, bpm, bars, strongEffect, weakEffect }: {
  beats: BeatEvent[]
  bpm: number
  bars: number
  strongEffect: BeatEffectType
  weakEffect: BeatEffectType
}) {
  const secPerBar  = (60 / bpm) * 4
  const totalSec   = secPerBar * bars
  if (beats.length === 0 || totalSec === 0) return null

  const strongDef = EFFECT_OPTIONS.find(e => e.id === strongEffect)!
  const weakDef   = EFFECT_OPTIONS.find(e => e.id === weakEffect)!
  const startAt   = beats[0]?.at ?? 0

  return (
    <div className="beat-grid-wrap">
      <div className="beat-grid-header">
        <span>ビートグリッド（{beats.length}イベント）</span>
        <span style={{ color: strongDef.color }}>■ 強拍: {strongEffect}</span>
        <span style={{ color: weakDef.color }}>■ 弱拍: {weakEffect}</span>
      </div>
      <div className="beat-grid">
        {/* 小節線 */}
        {Array.from({ length: bars + 1 }, (_, i) => (
          <div key={i} className="beat-bar-line"
            style={{ left: `${(i / bars) * 100}%` }}>
            {i < bars && <span className="beat-bar-label">小節{i + 1}</span>}
          </div>
        ))}
        {/* 拍マーカー */}
        {beats.map(b => {
          const pct = ((b.at - startAt) / totalSec) * 100
          const def = b.strong ? strongDef : weakDef
          return (
            <div key={b.beat} className="beat-marker"
              style={{ left: `${pct}%`, background: def.color, boxShadow: `0 0 4px ${def.color}` }}>
              <div className="beat-marker-label" style={{ color: def.color }}>
                {b.strong ? def.icon : '·'}
              </div>
            </div>
          )
        })}
      </div>
      <div className="beat-grid-footer">
        <span>{beats[0]?.at.toFixed(3)}s</span>
        <span>{(beats[beats.length - 1]?.at ?? 0).toFixed(3)}s</span>
      </div>
    </div>
  )
}

export default function BeatSyncEditor({ onAdd }: Props) {
  const [bpm, setBpm]               = useState(120)
  const [startAt, setStartAt]       = useState(0)
  const [bars, setBars]             = useState(4)
  const [division, setDivision]     = useState<BeatDivision>('4beat')
  const [effect, setEffect]         = useState<BeatEffectType>('zoom')
  const [strongEffect, setStrong]   = useState<BeatEffectType>('flash')
  const [customBeats, setCustom]    = useState('0, 0.5, 1.0, 1.5')
  const [beats, setBeats]           = useState<BeatEvent[]>([])
  const [tapTimes, setTapTimes]     = useState<number[]>([])
  const [tapBpm, setTapBpm]         = useState<number | null>(null)

  // BPM有名タップ検出
  const handleTap = useCallback(() => {
    const now = Date.now()
    setTapTimes(prev => {
      const recent = [...prev, now].filter(t => now - t < 5000).slice(-8)
      if (recent.length >= 2) {
        const intervals = recent.slice(1).map((t, i) => t - recent[i])
        const avgInterval = intervals.reduce((a, b) => a + b) / intervals.length
        const detected = Math.round(60000 / avgInterval)
        setTapBpm(detected)
        setBpm(detected)
      }
      return recent
    })
  }, [])

  useEffect(() => {
    const parsed = division === 'custom'
      ? customBeats.split(',').map(s => parseFloat(s.trim())).filter(n => !isNaN(n))
      : []
    setBeats(calcBeats(bpm, startAt, bars, division, parsed))
  }, [bpm, startAt, bars, division, customBeats])

  const handleAdd = () => {
    const params: BeatSyncParams = {
      bpm, startAt, bars, division, effect, strongEffect,
      customBeats: division === 'custom'
        ? customBeats.split(',').map(s => parseFloat(s.trim())).filter(n => !isNaN(n))
        : undefined,
      beats,
    }
    // 強拍・弱拍で異なるエフェクトを実際のEventとして展開
    const events: EffectEvent[] = beats.map(b => ({
      kind:     'effect' as const,
      id:       `beat-${b.beat}-${Date.now()}`,
      at:       b.at,
      duration: 0.1,
      effect:   b.strong ? strongEffect : effect,
      params: {
        beat:      b.beat,
        barIndex:  b.barIndex,
        beatIndex: b.beatIndex,
        strong:    b.strong,
        bpm,
        // BeatSyncメタデータも埋め込む
        _meta_bpm:       bpm,
        _meta_division:  division,
        _meta_startAt:   startAt,
      },
    }))
    onAdd(events)
  }

  const COMMON_BPMS = [60, 80, 90, 100, 120, 128, 140, 160, 180]

  return (
    <div className="editor-card">
      <div className="editor-card-header">
        <span className="editor-badge beat">音ハメ</span>
        <span className="editor-card-title">BEAT SYNC</span>
        <span style={{ marginLeft: 'auto', fontSize: 10, color: '#fde68a' }}>
          {beats.length} events
        </span>
      </div>

      {/* BPM入力 */}
      <div className="field-group">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <label className="field-label">BPM</label>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            {tapBpm && <span style={{ fontSize: 9, color: '#fde68a' }}>検出: {tapBpm}</span>}
            <button className="tap-btn" onClick={handleTap}>TAP</button>
          </div>
        </div>
        <div className="bpm-input-row">
          <input className="field-input bpm-input" type="number" min={40} max={300} step={1}
            value={bpm} onChange={e => setBpm(Number(e.target.value))} />
          <span className="bpm-unit">BPM</span>
          <span className="bpm-info">= {(60 / bpm).toFixed(3)}s/beat</span>
        </div>
        {/* よく使うBPMショートカット */}
        <div className="bpm-presets">
          {COMMON_BPMS.map(b => (
            <button key={b}
              className={`bpm-preset ${bpm === b ? 'active' : ''}`}
              onClick={() => setBpm(b)}>{b}</button>
          ))}
        </div>
      </div>

      {/* タイミング */}
      <div className="field-row">
        <div className="field-group">
          <label className="field-label">開始時刻 (秒)</label>
          <input className="field-input" type="number" min={0} step={0.01}
            value={startAt} onChange={e => setStartAt(Number(e.target.value))} />
        </div>
        <div className="field-group">
          <label className="field-label">小節数</label>
          <input className="field-input" type="number" min={1} max={64}
            value={bars} onChange={e => setBars(Number(e.target.value))} />
        </div>
      </div>

      {/* 拍分割 */}
      <div className="field-group">
        <label className="field-label">拍の分割</label>
        <div className="beat-div-grid">
          {BEAT_DIVISIONS.map(d => (
            <button key={d.id}
              className={`beat-div-btn ${division === d.id ? 'active' : ''}`}
              onClick={() => setDivision(d.id)}>
              <span className="beat-div-icon">{d.icon}</span>
              <span className="beat-div-label">{d.label}</span>
              <span className="beat-div-desc">{d.desc}</span>
            </button>
          ))}
        </div>
      </div>

      {division === 'custom' && (
        <div className="field-group">
          <label className="field-label">カスタム拍オフセット（秒、カンマ区切り）</label>
          <input className="field-input" value={customBeats} onChange={e => setCustom(e.target.value)}
            placeholder="0, 0.5, 1.0, 1.5, 2.0" />
        </div>
      )}

      {/* エフェクト選択 */}
      <div className="params-box">
        <div className="params-title">エフェクト割り当て</div>
        <div className="field-row">
          <div className="field-group">
            <label className="field-label">弱拍エフェクト</label>
            <div className="effect-select-grid">
              {EFFECT_OPTIONS.map(e => (
                <button key={e.id}
                  className={`effect-select-btn ${effect === e.id ? 'active' : ''}`}
                  style={effect === e.id ? { borderColor: e.color, color: e.color, background: `${e.color}18` } : {}}
                  onClick={() => setEffect(e.id)}>
                  <span>{e.icon}</span><span>{e.label}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="field-group">
            <label className="field-label">強拍（1拍目）エフェクト</label>
            <div className="effect-select-grid">
              {EFFECT_OPTIONS.map(e => (
                <button key={e.id}
                  className={`effect-select-btn ${strongEffect === e.id ? 'active' : ''}`}
                  style={strongEffect === e.id ? { borderColor: e.color, color: e.color, background: `${e.color}18` } : {}}
                  onClick={() => setStrong(e.id)}>
                  <span>{e.icon}</span><span>{e.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ビートグリッド可視化 */}
      <BeatGrid beats={beats} bpm={bpm} bars={bars} strongEffect={strongEffect} weakEffect={effect} />

      <button className="add-btn beat-btn" onClick={handleAdd} disabled={beats.length === 0}>
        + {beats.length}個のイベントをタイムラインに追加
      </button>
    </div>
  )
}

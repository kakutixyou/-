// src/editors/TextAnimationEditor.tsx
// テキストアニメーション（TA）エディター
// AviUtlのTA相当を、JSON設計図として自動生成する
import React, { useState, useEffect, useRef, useCallback } from 'react'
import type { EffectEvent, TAPresetType, TACharEvent, TextAnimationParams, EasingType } from '../types/timeline-events.types'

interface Props {
  onAdd: (events: EffectEvent[]) => void
}

// ============================================================
// プリセット定義: 各文字の「登場前状態」を計算する関数
// ============================================================
type CharCalcFn = (i: number, total: number, spread: number, bounce: number) => Omit<TACharEvent, 'charIndex' | 'char' | 'delay' | 'duration' | 'easing'>

const PRESETS: {
  id: TAPresetType
  label: string
  desc: string
  icon: string
  color: string
  defaultEasing: EasingType
  calc: CharCalcFn
}[] = [
  {
    id: 'typewriter', label: 'タイプライター', desc: '1文字ずつ瞬時に現れる',
    icon: '⌨', color: '#c8fa5f', defaultEasing: 'linear',
    calc: () => ({ startX: 0, startY: 0, startRot: 0, startScale: 1, startOpacity: 0 })
  },
  {
    id: 'bounce-drop', label: 'バウンド落下', desc: '上空からバウンドして着地',
    icon: '🏀', color: '#38bdf8', defaultEasing: 'ease-out',
    calc: (i, _t, spread, bounce) => ({
      startX: (Math.sin(i * 2.3 + 1.1) * spread * 0.3),
      startY: -(bounce + Math.random() * bounce * 0.5),
      startRot: (Math.sin(i * 1.7) * 45),
      startScale: 0.8 + Math.random() * 0.4,
      startOpacity: 1
    })
  },
  {
    id: 'random-fade', label: 'ランダムフェード', desc: 'バラバラな順番でフワッと現れる',
    icon: '🌫', color: '#a78bfa', defaultEasing: 'ease-in-out',
    calc: (i, _t, spread) => ({
      startX: (Math.random() - 0.5) * spread,
      startY: (Math.random() - 0.5) * spread * 0.5,
      startRot: (Math.random() - 0.5) * 30,
      startScale: 0.5 + Math.random() * 0.5,
      startOpacity: 0
    })
  },
  {
    id: 'wave', label: 'ウェーブ', desc: '波のように下から揺れながら登場',
    icon: '〜', color: '#86efac', defaultEasing: 'ease-out',
    calc: (i, _t, _s, bounce) => ({
      startX: 0,
      startY: bounce * 0.5,
      startRot: Math.sin(i * 0.8) * 15,
      startScale: 0.7,
      startOpacity: 0
    })
  },
  {
    id: 'spin-in', label: 'スピンイン', desc: '各文字がクルクル回りながら現れる',
    icon: '🌀', color: '#fb923c', defaultEasing: 'ease-out',
    calc: (i) => ({
      startX: 0,
      startY: 0,
      startRot: (i % 2 === 0 ? 1 : -1) * 360,
      startScale: 0,
      startOpacity: 0
    })
  },
  {
    id: 'slide-up', label: 'スライドアップ', desc: '下から滑り上がる（定番）',
    icon: '⬆', color: '#fde68a', defaultEasing: 'ease-out',
    calc: (_i, _t, _s, bounce) => ({
      startX: 0,
      startY: bounce * 0.6,
      startRot: 0,
      startScale: 1,
      startOpacity: 0
    })
  },
  {
    id: 'scatter', label: 'スキャッター', desc: 'バラバラな位置から一点に集まる',
    icon: '◈', color: '#f87171', defaultEasing: 'ease-in-out',
    calc: (i, _t, spread) => ({
      startX: (Math.cos(i * 137.5 * Math.PI / 180) * spread),
      startY: (Math.sin(i * 137.5 * Math.PI / 180) * spread * 0.6),
      startRot: Math.cos(i * 2.1) * 90,
      startScale: 0.3,
      startOpacity: 0
    })
  },
  {
    id: 'glitch-reveal', label: 'グリッチ', desc: 'ノイズが走りながら現れる',
    icon: '▓', color: '#f87171', defaultEasing: 'linear',
    calc: (i, _t, spread) => ({
      startX: (Math.random() - 0.5) * spread * 0.8,
      startY: (Math.random() - 0.5) * 20,
      startRot: (Math.random() - 0.5) * 20,
      startScale: 1 + Math.random() * 0.5,
      startOpacity: 0
    })
  },
]

// ============================================================
// TACharEvent 配列を生成するメイン計算関数
// ============================================================
function generateCharEvents(
  text: string,
  preset: TAPresetType,
  charDuration: number,
  stagger: number,
  spread: number,
  bounce: number,
  easing: EasingType,
  randomOrder: boolean
): TACharEvent[] {
  const chars = text.split('')
  const def   = PRESETS.find(p => p.id === preset)!

  // ランダム順の場合はインデックスをシャッフル
  const order = randomOrder
    ? [...chars.keys()].sort(() => Math.random() - 0.5)
    : [...chars.keys()]

  return chars.map((char, i) => {
    const orderIndex = order.indexOf(i)
    const base = def.calc(i, chars.length, spread, bounce)
    return {
      charIndex:    i,
      char,
      delay:        orderIndex * stagger,
      duration:     charDuration,
      easing,
      ...base,
    }
  })
}

// ============================================================
// Canvas プレビューコンポーネント
// ============================================================
function TAPreview({ text, chars, charDuration, stagger, preset }: {
  text: string
  chars: TACharEvent[]
  charDuration: number
  stagger: number
  preset: TAPresetType
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animRef   = useRef<number>(0)
  const startRef  = useRef<number>(0)
  const def       = PRESETS.find(p => p.id === preset)!

  const totalDuration = (chars.length - 1) * stagger + charDuration + 0.5 // loop gap

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || chars.length === 0) return
    const ctx = canvas.getContext('2d')!
    const w = canvas.width, h = canvas.height

    const tick = (ts: number) => {
      if (!startRef.current) startRef.current = ts
      const elapsed = ((ts - startRef.current) / 1000) % (totalDuration + 0.3)
      ctx.clearRect(0, 0, w, h)

      // 背景
      ctx.fillStyle = '#09090f'
      ctx.fillRect(0, 0, w, h)

      const fontSize = Math.min(28, Math.floor(w / (text.length + 2)))
      ctx.font = `bold ${fontSize}px JetBrains Mono, monospace`
      ctx.textBaseline = 'middle'

      const totalWidth = chars.reduce((acc, c) => acc + fontSize * 0.65, 0)
      let cursorX = (w - totalWidth) / 2

      chars.forEach((c) => {
        const t = Math.max(0, Math.min(1, (elapsed - c.delay) / c.charDuration))
        // ease-out 近似
        const eased = 1 - Math.pow(1 - t, 3)

        const x = cursorX + c.startX * (1 - eased)
        const y = h / 2 + c.startY * (1 - eased)
        const rot   = c.startRot   * (1 - eased)
        const scale = c.startScale + (1 - c.startScale) * eased
        const alpha = c.startOpacity + (1 - c.startOpacity) * eased

        ctx.save()
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha))
        ctx.translate(x + fontSize * 0.3, y)
        ctx.rotate(rot * Math.PI / 180)
        ctx.scale(scale, scale)
        ctx.fillStyle = def.color
        ctx.shadowColor = def.color
        ctx.shadowBlur  = 6
        ctx.fillText(c.char, 0, 0)
        ctx.restore()

        cursorX += fontSize * 0.65
      })

      animRef.current = requestAnimationFrame(tick)
    }

    animRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(animRef.current)
  }, [chars, text, totalDuration, def])

  return (
    <canvas ref={canvasRef} width={360} height={70}
      style={{ width: '100%', height: 70, background: '#09090f', borderRadius: 5, border: '1px solid #1e1e2e', display: 'block' }} />
  )
}

// ============================================================
// メインコンポーネント
// ============================================================
export default function TextAnimationEditor({ onAdd }: Props) {
  const [text, setText]             = useState('HELLO WORLD')
  const [preset, setPreset]         = useState<TAPresetType>('bounce-drop')
  const [at, setAt]                 = useState(1)
  const [charDuration, setCharDur]  = useState(0.4)
  const [stagger, setStagger]       = useState(0.08)
  const [spread, setSpread]         = useState(120)
  const [bounce, setBounce]         = useState(80)
  const [randomOrder, setRandom]    = useState(false)
  const [fontFamily, setFont]       = useState('Noto Sans JP')
  const [fontSize, setFontSize]     = useState(48)
  const [color, setColor]           = useState('#ffffff')
  const [chars, setChars]           = useState<TACharEvent[]>([])

  const currentDef = PRESETS.find(p => p.id === preset)!

  const regen = useCallback(() => {
    const easing = currentDef.defaultEasing
    setChars(generateCharEvents(text, preset, charDuration, stagger, spread, bounce, easing, randomOrder))
  }, [text, preset, charDuration, stagger, spread, bounce, randomOrder, currentDef])

  useEffect(() => { regen() }, [regen])

  const totalDuration = (text.length - 1) * stagger + charDuration
  const eventCount    = text.replace(/\s/g, '').length

  const handleAdd = () => {
    if (!text.trim()) return
    const params: TextAnimationParams = {
      text, preset, fontFamily, fontSize, color,
      position: 'center',
      charDuration, stagger, spread, bounce, chars,
    }
    const event: EffectEvent = {
      kind: 'effect',
      id: `ta-${Date.now()}`,
      at: Number(at),
      duration: totalDuration,
      effect: 'text-animation',
      params: params as unknown as Record<string, string | number | boolean>,
    }
    onAdd([event])
  }

  return (
    <div className="editor-card">
      <div className="editor-card-header">
        <span className="editor-badge ta">TA</span>
        <span className="editor-card-title">TEXT ANIMATION</span>
        <span className="ta-char-count" style={{ marginLeft: 'auto', color: currentDef.color }}>
          {eventCount}文字 × {stagger}s = {totalDuration.toFixed(2)}s
        </span>
      </div>

      {/* テキスト入力 */}
      <div className="field-group">
        <label className="field-label">アニメーションするテキスト</label>
        <input
          className="field-input ta-text-input"
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="文字を入力..."
          style={{ fontSize: 16, letterSpacing: '0.08em' }}
        />
      </div>

      {/* プレビューキャンバス */}
      <TAPreview text={text} chars={chars} charDuration={charDuration} stagger={stagger} preset={preset} />

      {/* プリセット選択 */}
      <div className="field-group">
        <label className="field-label">アニメーションプリセット</label>
        <div className="ta-preset-grid">
          {PRESETS.map(p => (
            <button key={p.id}
              className={`ta-preset-btn ${preset === p.id ? 'active' : ''}`}
              style={preset === p.id ? { borderColor: p.color, color: p.color, background: `${p.color}18` } : {}}
              onClick={() => setPreset(p.id)}>
              <span className="ta-preset-icon">{p.icon}</span>
              <span className="ta-preset-label">{p.label}</span>
              <span className="ta-preset-desc">{p.desc}</span>
            </button>
          ))}
        </div>
      </div>

      {/* タイミング調整 */}
      <div className="params-box">
        <div className="params-title">タイミング調整</div>
        <div className="field-row">
          <div className="field-group">
            <label className="field-label">1文字のアニメ時間 (s)</label>
            <input className="field-input" type="number" min={0.05} max={2} step={0.05}
              value={charDuration} onChange={e => setCharDur(Number(e.target.value))} />
          </div>
          <div className="field-group">
            <label className="field-label">文字間の時間差 (s)</label>
            <input className="field-input" type="number" min={0} max={0.5} step={0.01}
              value={stagger} onChange={e => setStagger(Number(e.target.value))} />
          </div>
        </div>
        <div className="field-row">
          <div className="field-group">
            <label className="field-label">散らばり量 (px)</label>
            <input className="field-input range-input" type="range" min={0} max={400} step={10}
              value={spread} onChange={e => setSpread(Number(e.target.value))} />
            <span className="range-val">{spread}px</span>
          </div>
          <div className="field-group">
            <label className="field-label">バウンド高さ (px)</label>
            <input className="field-input range-input" type="range" min={0} max={300} step={10}
              value={bounce} onChange={e => setBounce(Number(e.target.value))} />
            <span className="range-val">{bounce}px</span>
          </div>
        </div>
        <div className="field-row" style={{ alignItems: 'center' }}>
          <label className="field-label" style={{ marginBottom: 0 }}>ランダム順序</label>
          <button
            className={`toggle-btn ${randomOrder ? 'on' : ''}`}
            onClick={() => setRandom(r => !r)}>
            {randomOrder ? 'ON' : 'OFF'}
          </button>
          <button className="regen-btn" onClick={regen}>↺ 再生成</button>
        </div>
      </div>

      {/* スタイル */}
      <div className="field-row">
        <div className="field-group">
          <label className="field-label">フォント</label>
          <select className="field-input" value={fontFamily} onChange={e => setFont(e.target.value)}>
            {['Noto Sans JP', 'M PLUS Rounded 1c', 'Zen Maru Gothic', 'RocknRoll One'].map(f =>
              <option key={f} value={f}>{f}</option>)}
          </select>
        </div>
        <div className="field-group" style={{ maxWidth: 80 }}>
          <label className="field-label">サイズ</label>
          <input className="field-input" type="number" min={12} max={200}
            value={fontSize} onChange={e => setFontSize(Number(e.target.value))} />
        </div>
        <div className="field-group" style={{ maxWidth: 80 }}>
          <label className="field-label">色</label>
          <input type="color" className="color-picker" style={{ width: '100%', height: 34 }}
            value={color} onChange={e => setColor(e.target.value)} />
        </div>
      </div>

      <div className="field-group">
        <label className="field-label">開始時刻 (秒)</label>
        <input className="field-input" type="number" min={0} step={0.1}
          value={at} onChange={e => setAt(Number(e.target.value))} />
      </div>

      {/* 生成プレビュー */}
      <div className="ta-summary">
        <span className="ta-summary-label">生成されるJSON</span>
        <span className="ta-summary-val">
          effect: "text-animation" × 1イベント、
          chars配列: {chars.length}要素
        </span>
      </div>

      <button className="add-btn ta-btn" style={{ background: currentDef.color, color: '#06060a' }}
        onClick={handleAdd} disabled={!text.trim()}>
        + タイムラインに追加 ({chars.length}文字データ)
      </button>
    </div>
  )
}

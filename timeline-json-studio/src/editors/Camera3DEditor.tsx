// src/editors/Camera3DEditor.tsx
// 3Dカメラ制御エディター
// Blender/Unity向けカメラキーフレームを直感的UIで生成
import React, { useState, useEffect, useRef, useCallback } from 'react'
import type {
  EffectEvent, CameraPreset, Vec3, CameraKeyframe,
  Camera3DParams, EasingType
} from '../types/timeline-events.types'

interface Props {
  onAdd: (event: EffectEvent) => void
}

// ---- カメラプリセット定義 ----
interface PresetDef {
  id:      CameraPreset
  label:   string
  icon:    string
  desc:    string
  color:   string
  keyframes: Omit<CameraKeyframe, 'easing'>[]
}

const CAMERA_PRESETS: PresetDef[] = [
  {
    id: 'push-in', label: 'Push In', icon: '→◎', desc: '被写体にゆっくり寄る', color: '#c8fa5f',
    keyframes: [
      { time: 0, position: { x: 0, y: 0, z: 800 }, target: { x: 0, y: 0, z: 0 }, roll: 0, fov: 50 },
      { time: 1, position: { x: 0, y: 0, z: 200 }, target: { x: 0, y: 0, z: 0 }, roll: 0, fov: 50 },
    ]
  },
  {
    id: 'pull-out', label: 'Pull Out', icon: '◎←', desc: '引いてシーン全体を見せる', color: '#38bdf8',
    keyframes: [
      { time: 0, position: { x: 0, y: 0, z: 200 }, target: { x: 0, y: 0, z: 0 }, roll: 0, fov: 50 },
      { time: 1, position: { x: 0, y: 100, z: 1200 }, target: { x: 0, y: 0, z: 0 }, roll: 0, fov: 60 },
    ]
  },
  {
    id: 'orbit-right', label: 'Orbit Right', icon: '↻', desc: '被写体を右回りで周回', color: '#fb923c',
    keyframes: [
      { time: 0,    position: { x: -500, y: 100, z: 500 }, target: { x: 0, y: 0, z: 0 }, roll: 0, fov: 50 },
      { time: 0.5,  position: { x: 500,  y: 100, z: 500 }, target: { x: 0, y: 0, z: 0 }, roll: 0, fov: 50 },
      { time: 1,    position: { x: 500,  y: 100, z:-500 }, target: { x: 0, y: 0, z: 0 }, roll: 0, fov: 50 },
    ]
  },
  {
    id: 'orbit-left', label: 'Orbit Left', icon: '↺', desc: '被写体を左回りで周回', color: '#a78bfa',
    keyframes: [
      { time: 0,   position: { x: 500,  y: 100, z: 500 }, target: { x: 0, y: 0, z: 0 }, roll: 0, fov: 50 },
      { time: 0.5, position: { x:-500,  y: 100, z: 500 }, target: { x: 0, y: 0, z: 0 }, roll: 0, fov: 50 },
      { time: 1,   position: { x:-500,  y: 100, z:-500 }, target: { x: 0, y: 0, z: 0 }, roll: 0, fov: 50 },
    ]
  },
  {
    id: 'crane-up', label: 'Crane Up', icon: '↑', desc: '低い位置から上昇', color: '#86efac',
    keyframes: [
      { time: 0, position: { x: 0, y:-200, z: 600 }, target: { x: 0, y: 0, z: 0 }, roll: 0, fov: 50 },
      { time: 1, position: { x: 0, y: 600, z: 600 }, target: { x: 0, y: 0, z: 0 }, roll: 0, fov: 50 },
    ]
  },
  {
    id: 'crane-down', label: 'Crane Down', icon: '↓', desc: '上から下降', color: '#fde68a',
    keyframes: [
      { time: 0, position: { x: 0, y: 600, z: 600 }, target: { x: 0, y: 0, z: 0 }, roll: 0, fov: 50 },
      { time: 1, position: { x: 0, y:-100, z: 400 }, target: { x: 0, y: 0, z: 0 }, roll: 0, fov: 50 },
    ]
  },
  {
    id: 'dutch-tilt', label: 'Dutch Tilt', icon: '⟋', desc: 'カメラを傾けながら移動', color: '#f87171',
    keyframes: [
      { time: 0, position: { x:-300, y: 0, z: 600 }, target: { x: 0, y: 0, z: 0 }, roll:  0, fov: 50 },
      { time: 1, position: { x: 300, y: 0, z: 600 }, target: { x: 0, y: 0, z: 0 }, roll: 25, fov: 50 },
    ]
  },
  {
    id: 'helicopter', label: 'Helicopter', icon: '🚁', desc: '真上から鳥瞰', color: '#38bdf8',
    keyframes: [
      { time: 0, position: { x: 0, y:1200, z: 100 }, target: { x: 0, y: 0, z: 0 }, roll: 0, fov: 60 },
      { time: 1, position: { x: 0, y:1200, z:-100 }, target: { x: 0, y: 0, z: 0 }, roll: 0, fov: 60 },
    ]
  },
  {
    id: 'dolly-zoom', label: 'Dolly Zoom', icon: '⊛', desc: 'ヒッチコック効果', color: '#f9a8d4',
    keyframes: [
      { time: 0, position: { x: 0, y: 0, z: 200 }, target: { x: 0, y: 0, z: 0 }, roll: 0, fov: 25 },
      { time: 1, position: { x: 0, y: 0, z: 800 }, target: { x: 0, y: 0, z: 0 }, roll: 0, fov: 80 },
    ]
  },
  {
    id: 'whip-pan', label: 'Whip Pan', icon: '⇒', desc: '激速パン', color: '#fde68a',
    keyframes: [
      { time: 0,    position: { x:-400, y: 0, z: 600 }, target: { x:-400, y: 0, z: 0 }, roll: 0, fov: 50 },
      { time: 0.15, position: { x: 0,   y: 0, z: 600 }, target: { x: 0,   y: 0, z: 0 }, roll: 8, fov: 55 },
      { time: 1,    position: { x: 400, y: 0, z: 600 }, target: { x: 400, y: 0, z: 0 }, roll: 0, fov: 50 },
    ]
  },
]

// ---- トップダウン 2Dビューポートコンポーネント ----
function CameraViewport({ keyframes, selectedIdx, onSelectKf }: {
  keyframes: CameraKeyframe[]
  selectedIdx: number
  onSelectKf: (i: number) => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animRef   = useRef<number>(0)
  const tRef      = useRef(0)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    const w = canvas.width, h = canvas.height
    const scale = 0.18  // world units → pixels

    const worldToScreen = (v: Vec3) => ({
      x: w / 2 + v.x * scale,
      y: h / 2 - v.z * scale,  // top-down: Z軸が奥行き
    })

    const tick = () => {
      tRef.current = (tRef.current + 0.005) % 1
      ctx.clearRect(0, 0, w, h)

      // 背景グリッド
      ctx.strokeStyle = 'rgba(200,250,95,0.05)'
      ctx.lineWidth = 1
      for (let gx = -8; gx <= 8; gx++) {
        const sx = w / 2 + gx * 100 * scale
        ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, h); ctx.stroke()
      }
      for (let gz = -8; gz <= 8; gz++) {
        const sy = h / 2 + gz * 100 * scale
        ctx.beginPath(); ctx.moveTo(0, sy); ctx.lineTo(w, sy); ctx.stroke()
      }

      // 被写体（原点）
      const origin = worldToScreen({ x: 0, y: 0, z: 0 })
      ctx.beginPath()
      ctx.arc(origin.x, origin.y, 8, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(56,189,248,0.3)'
      ctx.fill()
      ctx.strokeStyle = '#38bdf8'
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.fillStyle = '#38bdf8'
      ctx.font = '9px monospace'
      ctx.fillText('TARGET', origin.x + 10, origin.y)

      if (keyframes.length < 2) {
        animRef.current = requestAnimationFrame(tick)
        return
      }

      // カメラパスを線で結ぶ
      ctx.beginPath()
      ctx.strokeStyle = 'rgba(200,250,95,0.25)'
      ctx.lineWidth = 1
      ctx.setLineDash([4, 4])
      keyframes.forEach((kf, i) => {
        const s = worldToScreen(kf.position)
        i === 0 ? ctx.moveTo(s.x, s.y) : ctx.lineTo(s.x, s.y)
      })
      ctx.stroke()
      ctx.setLineDash([])

      // アニメーション中のカメラ位置
      const t = tRef.current
      const kfCount = keyframes.length
      const segIdx  = Math.min(Math.floor(t * (kfCount - 1)), kfCount - 2)
      const segT    = (t * (kfCount - 1)) - segIdx
      const kfA = keyframes[segIdx]
      const kfB = keyframes[segIdx + 1]
      const lerp = (a: number, b: number, t: number) => a + (b - a) * t
      const animPos: Vec3 = {
        x: lerp(kfA.position.x, kfB.position.x, segT),
        y: lerp(kfA.position.y, kfB.position.y, segT),
        z: lerp(kfA.position.z, kfB.position.z, segT),
      }
      const animTarget: Vec3 = {
        x: lerp(kfA.target.x, kfB.target.x, segT),
        y: lerp(kfA.target.y, kfB.target.y, segT),
        z: lerp(kfA.target.z, kfB.target.z, segT),
      }
      const animScreen = worldToScreen(animPos)
      const targetScreen = worldToScreen(animTarget)

      // 注視線
      ctx.beginPath()
      ctx.strokeStyle = 'rgba(200,250,95,0.5)'
      ctx.lineWidth = 1
      ctx.moveTo(animScreen.x, animScreen.y)
      ctx.lineTo(targetScreen.x, targetScreen.y)
      ctx.stroke()

      // カメラ本体
      ctx.beginPath()
      ctx.arc(animScreen.x, animScreen.y, 6, 0, Math.PI * 2)
      ctx.fillStyle = '#c8fa5f'
      ctx.fill()
      ctx.shadowColor = '#c8fa5f'
      ctx.shadowBlur  = 10
      ctx.fill()
      ctx.shadowBlur  = 0

      // キーフレームドット
      keyframes.forEach((kf, i) => {
        const s = worldToScreen(kf.position)
        ctx.beginPath()
        ctx.arc(s.x, s.y, i === selectedIdx ? 5 : 3, 0, Math.PI * 2)
        ctx.fillStyle = i === selectedIdx ? '#c8fa5f' : 'rgba(200,250,95,0.4)'
        ctx.fill()
        ctx.fillStyle = 'rgba(200,250,95,0.7)'
        ctx.font = '8px monospace'
        ctx.fillText(`KF${i}`, s.x + 7, s.y)
      })

      animRef.current = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(animRef.current)
  }, [keyframes, selectedIdx])

  return (
    <div className="cam-viewport-wrap">
      <div className="cam-viewport-label">
        <span>トップダウンビュー（X-Z平面）</span>
        <span style={{ color: '#c8fa5f' }}>● カメラ移動プレビュー</span>
      </div>
      <canvas ref={canvasRef} width={400} height={180}
        style={{ width: '100%', height: 180, background: '#06060a', borderRadius: 5, border: '1px solid #1e1e2e', display: 'block', cursor: 'default' }} />
      <div className="cam-viewport-footer">
        <span>● 緑: カメラ</span>
        <span>● 青: 注視点</span>
        <span>– 破線: パス</span>
      </div>
    </div>
  )
}

// ---- Vec3入力コンポーネント ----
function Vec3Input({ label, value, onChange, color }: {
  label: string
  value: Vec3
  onChange: (v: Vec3) => void
  color: string
}) {
  return (
    <div className="vec3-group">
      <label className="field-label" style={{ color }}>{label}</label>
      <div className="vec3-row">
        {(['x', 'y', 'z'] as const).map(axis => (
          <div key={axis} className="vec3-field">
            <span className="vec3-axis" style={{ color }}>{axis.toUpperCase()}</span>
            <input type="number" step={10} className="vec3-input"
              value={value[axis]}
              onChange={e => onChange({ ...value, [axis]: Number(e.target.value) })} />
          </div>
        ))}
      </div>
    </div>
  )
}

export default function Camera3DEditor({ onAdd }: Props) {
  const [preset, setPreset]         = useState<CameraPreset>('push-in')
  const [at, setAt]                 = useState(0)
  const [duration, setDuration]     = useState(3)
  const [easing, setEasing]         = useState<EasingType>('ease-in-out')
  const [keyframes, setKeyframes]   = useState<CameraKeyframe[]>([])
  const [selectedKf, setSelectedKf] = useState(0)
  const [blenderExport, setBlender] = useState(false)

  const currentPresetDef = CAMERA_PRESETS.find(p => p.id === preset)!

  // プリセット切替でキーフレームを初期化
  useEffect(() => {
    const def = CAMERA_PRESETS.find(p => p.id === preset)!
    setKeyframes(def.keyframes.map(kf => ({ ...kf, easing })))
    setSelectedKf(0)
  }, [preset])

  const updateKf = (idx: number, patch: Partial<CameraKeyframe>) => {
    setKeyframes(prev => prev.map((kf, i) => i === idx ? { ...kf, ...patch } : kf))
  }

  const addKeyframe = () => {
    const last = keyframes[keyframes.length - 1]
    const newKf: CameraKeyframe = {
      ...last,
      time: Math.min(1, last.time + 0.25),
    }
    setKeyframes(prev => [...prev, newKf])
    setSelectedKf(keyframes.length)
  }

  const removeKeyframe = (idx: number) => {
    if (keyframes.length <= 2) return
    setKeyframes(prev => prev.filter((_, i) => i !== idx))
    setSelectedKf(Math.max(0, idx - 1))
  }

  const handleAdd = () => {
    const params: Camera3DParams = {
      preset, duration, easing, keyframes, blenderExport,
    }
    const event: EffectEvent = {
      kind: 'effect',
      id: `cam-${Date.now()}`,
      at: Number(at),
      duration: Number(duration),
      effect: 'camera-3d',
      params: params as unknown as Record<string, string | number | boolean>,
    }
    onAdd(event)
  }

  const kf = keyframes[selectedKf]

  return (
    <div className="editor-card">
      <div className="editor-card-header">
        <span className="editor-badge cam">3D CAM</span>
        <span className="editor-card-title">CAMERA 3D</span>
        <span style={{ marginLeft: 'auto', fontSize: 10, color: currentPresetDef.color }}>
          {keyframes.length} keyframes
        </span>
      </div>

      {/* プリセットグリッド */}
      <div className="field-group">
        <label className="field-label">カメラワークプリセット</label>
        <div className="cam-preset-grid">
          {CAMERA_PRESETS.map(p => (
            <button key={p.id}
              className={`cam-preset-btn ${preset === p.id ? 'active' : ''}`}
              style={preset === p.id ? { borderColor: p.color, background: `${p.color}18` } : {}}
              onClick={() => setPreset(p.id)}>
              <span className="cam-preset-icon" style={preset === p.id ? { color: p.color } : {}}>{p.icon}</span>
              <span className="cam-preset-label" style={preset === p.id ? { color: p.color } : {}}>{p.label}</span>
              <span className="cam-preset-desc">{p.desc}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ビューポート */}
      <CameraViewport keyframes={keyframes} selectedIdx={selectedKf} onSelectKf={setSelectedKf} />

      {/* キーフレームリスト */}
      <div className="field-group">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <label className="field-label">キーフレーム</label>
          <button className="kf-add-btn" onClick={addKeyframe}>+ 追加</button>
        </div>
        <div className="kf-list">
          {keyframes.map((kf, i) => (
            <button key={i}
              className={`kf-item ${selectedKf === i ? 'active' : ''}`}
              style={selectedKf === i ? { borderColor: currentPresetDef.color, color: currentPresetDef.color } : {}}
              onClick={() => setSelectedKf(i)}>
              <span className="kf-time">t={kf.time.toFixed(2)}</span>
              <span className="kf-pos">pos({kf.position.x}, {kf.position.y}, {kf.position.z})</span>
              {keyframes.length > 2 && (
                <button className="kf-remove" onClick={e => { e.stopPropagation(); removeKeyframe(i) }}>✕</button>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* 選択中キーフレームの詳細編集 */}
      {kf && (
        <div className="params-box">
          <div className="params-title" style={{ color: currentPresetDef.color }}>
            KF{selectedKf} 詳細 (t = {kf.time.toFixed(2)})
          </div>
          <div className="field-group">
            <label className="field-label">時間位置 (0〜1)</label>
            <input className="field-input range-input" type="range" min={0} max={1} step={0.01}
              value={kf.time} onChange={e => updateKf(selectedKf, { time: Number(e.target.value) })} />
            <span className="range-val">{kf.time.toFixed(2)}</span>
          </div>
          <Vec3Input label="カメラ位置" value={kf.position} color={currentPresetDef.color}
            onChange={v => updateKf(selectedKf, { position: v })} />
          <Vec3Input label="注視点" value={kf.target} color="#38bdf8"
            onChange={v => updateKf(selectedKf, { target: v })} />
          <div className="field-row">
            <div className="field-group">
              <label className="field-label">ロール角 (度)</label>
              <input className="field-input" type="number" min={-180} max={180} step={1}
                value={kf.roll} onChange={e => updateKf(selectedKf, { roll: Number(e.target.value) })} />
            </div>
            <div className="field-group">
              <label className="field-label">画角 FOV (度)</label>
              <input className="field-input" type="number" min={10} max={120} step={1}
                value={kf.fov} onChange={e => updateKf(selectedKf, { fov: Number(e.target.value) })} />
            </div>
          </div>
        </div>
      )}

      {/* グローバル設定 */}
      <div className="field-row">
        <div className="field-group">
          <label className="field-label">開始時刻 (秒)</label>
          <input className="field-input" type="number" min={0} step={0.1}
            value={at} onChange={e => setAt(Number(e.target.value))} />
        </div>
        <div className="field-group">
          <label className="field-label">全体時間 (秒)</label>
          <input className="field-input" type="number" min={0.1} step={0.1}
            value={duration} onChange={e => setDuration(Number(e.target.value))} />
        </div>
      </div>

      <div className="field-row" style={{ alignItems: 'center', gap: 12 }}>
        <label className="field-label" style={{ margin: 0 }}>Blender形式で出力</label>
        <button className={`toggle-btn ${blenderExport ? 'on' : ''}`}
          style={blenderExport ? { borderColor: '#fb923c', color: '#fb923c', background: 'rgba(251,146,60,0.1)' } : {}}
          onClick={() => setBlender(b => !b)}>
          {blenderExport ? '🟠 ON' : 'OFF'}
        </button>
        {blenderExport && (
          <span style={{ fontSize: 9, color: '#fb923c' }}>Blender座標系(Z-up)で出力</span>
        )}
      </div>

      <button className="add-btn cam-btn"
        style={{ background: currentPresetDef.color, color: '#06060a' }}
        onClick={handleAdd}>
        + タイムラインに追加 ({keyframes.length} keyframes)
      </button>
    </div>
  )
}

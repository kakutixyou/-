// timeline-json-studio/src/editors/AudioEditor.tsx
import { useState } from 'react'
import type {
  AudioEvent,
  AudioTrackType,
  AudioVolumeKeyframe,
  EasingType,
} from '@shared/types/timeline-events.types'

interface Props {
  onAdd: (event: AudioEvent) => void
}

const genId = () => `audio-${Math.random().toString(36).slice(2, 9)}`

const TRACK_TYPES: { value: AudioTrackType; label: string; icon: string; color: string }[] = [
  { value: 'bgm',        label: 'BGM',        icon: '🎵', color: '#fde68a' },
  { value: 'se',         label: 'SE',          icon: '🔔', color: '#86efac' },
  { value: 'voice',      label: 'ナレーション', icon: '🎙', color: '#93c5fd' },
  { value: 'automation', label: '音量オートメ', icon: '📈', color: '#f9a8d4' },
]

const EASINGS: EasingType[] = ['linear', 'ease-in', 'ease-out', 'ease-in-out']

export default function AudioEditor({ onAdd }: Props) {
  const [trackType, setTrackType] = useState<AudioTrackType>('bgm')
  const [at, setAt]               = useState(0)
  const [duration, setDuration]   = useState(10)

  // BGM / SE / Voice 共通
  const [src, setSrc]         = useState('')
  const [volume, setVolume]   = useState(1.0)

  // BGM / Voice
  const [fadeInMs, setFadeInMs]   = useState(500)
  const [fadeOutMs, setFadeOutMs] = useState(500)

  // BGM 専用
  const [loop, setLoop]               = useState(false)
  const [startOffsetMs, setStartOffsetMs] = useState(0)

  // SE 専用
  const [pitch, setPitch] = useState(1.0)

  // Voice 専用
  const [transcript, setTranscript] = useState('')

  // Automation 専用
  const [targetTrackId, setTargetTrackId] = useState('')
  const [keyframes, setKeyframes] = useState<AudioVolumeKeyframe[]>([
    { t: 0, volume: 1.0, easing: 'linear' },
  ])

  const addKeyframe = () => {
    const lastT = keyframes[keyframes.length - 1]?.t ?? 0
    setKeyframes(kf => [...kf, { t: lastT + 1, volume: 1.0, easing: 'linear' }])
  }
  const removeKeyframe = (i: number) =>
    setKeyframes(kf => kf.filter((_, idx) => idx !== i))
  const updateKeyframe = (i: number, patch: Partial<AudioVolumeKeyframe>) =>
    setKeyframes(kf => kf.map((k, idx) => idx === i ? { ...k, ...patch } : k))

  const handleAdd = () => {
    let audio: AudioEvent['audio']

    switch (trackType) {
      case 'bgm':
        audio = { type: 'bgm', src, volume, fadeInMs, fadeOutMs, loop, startOffsetMs }
        break
      case 'se':
        audio = { type: 'se', src, volume, pitch }
        break
      case 'voice':
        audio = { type: 'voice', src, volume, fadeInMs, fadeOutMs, transcript: transcript || undefined }
        break
      case 'automation':
        if (!targetTrackId) { alert('Target Track ID を入力してください'); return }
        audio = { type: 'automation', trackId: targetTrackId, keyframes }
        break
      default:
        return
    }

    onAdd({ kind: 'audio', id: genId(), at, duration, audio })
  }

  const active = TRACK_TYPES.find(t => t.value === trackType)!

  return (
    <div className="editor-section">

      {/* トラックタイプ選択 */}
      <div className="field-group">
        <label className="field-label">TRACK TYPE</label>
        <div style={{ display: 'flex', gap: 6 }}>
          {TRACK_TYPES.map(t => (
            <button
              key={t.value}
              onClick={() => setTrackType(t.value)}
              className={`tab-btn ${trackType === t.value ? 'active' : ''}`}
              style={trackType === t.value
                ? { borderBottomColor: t.color, color: t.color, flex: 1, fontSize: 11 }
                : { flex: 1, fontSize: 11 }}
            >
              <span>{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 共通: 開始時刻・尺 */}
      <div className="field-row">
        <div className="field-group">
          <label className="field-label">開始 (s)</label>
          <input className="field-input" type="number" step="0.1" min="0"
            value={at} onChange={e => setAt(Number(e.target.value))} />
        </div>
        <div className="field-group">
          <label className="field-label">尺 (s)</label>
          <input className="field-input" type="number" step="0.1" min="0.1"
            value={duration} onChange={e => setDuration(Number(e.target.value))} />
        </div>
      </div>

      <div style={{ borderTop: `1px solid ${active.color}33`, margin: '12px 0' }} />

      {/* BGM / SE / Voice: 共通ソース・音量 */}
      {trackType !== 'automation' && (
        <>
          <div className="field-group">
            <label className="field-label">ソースファイル (パス)</label>
            <input className="field-input" type="text" value={src}
              onChange={e => setSrc(e.target.value)}
              placeholder="assets/audio/bgm.mp3" />
          </div>
          <div className="field-group">
            <label className="field-label">音量 <span style={{ color: active.color }}>{volume.toFixed(1)}</span></label>
            <input type="range" min="0" max="1" step="0.05" value={volume}
              onChange={e => setVolume(Number(e.target.value))}
              style={{ width: '100%', accentColor: active.color }} />
          </div>
        </>
      )}

      {/* BGM 専用 */}
      {trackType === 'bgm' && (
        <>
          <div className="field-row">
            <div className="field-group">
              <label className="field-label">フェードイン (ms)</label>
              <input className="field-input" type="number" step="100" min="0"
                value={fadeInMs} onChange={e => setFadeInMs(Number(e.target.value))} />
            </div>
            <div className="field-group">
              <label className="field-label">フェードアウト (ms)</label>
              <input className="field-input" type="number" step="100" min="0"
                value={fadeOutMs} onChange={e => setFadeOutMs(Number(e.target.value))} />
            </div>
          </div>
          <div className="field-row">
            <div className="field-group">
              <label className="field-label">曲の開始オフセット (ms)</label>
              <input className="field-input" type="number" step="100" min="0"
                value={startOffsetMs} onChange={e => setStartOffsetMs(Number(e.target.value))} />
            </div>
            <div className="field-group" style={{ justifyContent: 'flex-end' }}>
              <label className="field-label">ループ</label>
              <button
                className={`tab-btn ${loop ? 'active' : ''}`}
                style={loop ? { borderBottomColor: active.color, color: active.color } : {}}
                onClick={() => setLoop(l => !l)}
              >
                {loop ? '🔁 ON' : '➡ OFF'}
              </button>
            </div>
          </div>
        </>
      )}

      {/* SE 専用 */}
      {trackType === 'se' && (
        <div className="field-group">
          <label className="field-label">ピッチ <span style={{ color: active.color }}>{pitch.toFixed(1)}x</span></label>
          <input type="range" min="0.5" max="2.0" step="0.05" value={pitch}
            onChange={e => setPitch(Number(e.target.value))}
            style={{ width: '100%', accentColor: active.color }} />
        </div>
      )}

      {/* Voice 専用 */}
      {trackType === 'voice' && (
        <>
          <div className="field-row">
            <div className="field-group">
              <label className="field-label">フェードイン (ms)</label>
              <input className="field-input" type="number" step="100" min="0"
                value={fadeInMs} onChange={e => setFadeInMs(Number(e.target.value))} />
            </div>
            <div className="field-group">
              <label className="field-label">フェードアウト (ms)</label>
              <input className="field-input" type="number" step="100" min="0"
                value={fadeOutMs} onChange={e => setFadeOutMs(Number(e.target.value))} />
            </div>
          </div>
          <div className="field-group">
            <label className="field-label">
              トランスクリプト
              <span style={{ color: '#888', fontSize: 10, marginLeft: 6 }}>
                (Whisper連携 / 字幕自動生成用)
              </span>
            </label>
            <textarea className="field-input" rows={3} value={transcript}
              onChange={e => setTranscript(e.target.value)}
              placeholder="ナレーションの内容を入力（任意）..."
              style={{ resize: 'vertical', fontFamily: 'inherit' }} />
          </div>
        </>
      )}

      {/* Automation 専用 */}
      {trackType === 'automation' && (
        <>
          <div className="field-group">
            <label className="field-label">対象トラック ID</label>
            <input className="field-input" type="text" value={targetTrackId}
              onChange={e => setTargetTrackId(e.target.value)}
              placeholder="audio-abc1234" />
          </div>
          <div className="field-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <label className="field-label" style={{ margin: 0 }}>キーフレーム</label>
              <button className="add-btn" onClick={addKeyframe}>+ 追加</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {keyframes.map((kf, i) => (
                <div key={i} style={{
                  display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto',
                  gap: 6, alignItems: 'center',
                  background: '#1a1a2e', borderRadius: 6, padding: '6px 8px'
                }}>
                  <div>
                    <div style={{ fontSize: 9, color: '#888', marginBottom: 2 }}>T (s)</div>
                    <input className="field-input" type="number" step="0.1" min="0"
                      value={kf.t} onChange={e => updateKeyframe(i, { t: Number(e.target.value) })}
                      style={{ padding: '3px 6px', fontSize: 12 }} />
                  </div>
                  <div>
                    <div style={{ fontSize: 9, color: '#888', marginBottom: 2 }}>VOL</div>
                    <input className="field-input" type="number" step="0.05" min="0" max="1"
                      value={kf.volume} onChange={e => updateKeyframe(i, { volume: Number(e.target.value) })}
                      style={{ padding: '3px 6px', fontSize: 12 }} />
                  </div>
                  <div>
                    <div style={{ fontSize: 9, color: '#888', marginBottom: 2 }}>EASING</div>
                    <select className="field-input"
                      value={kf.easing} onChange={e => updateKeyframe(i, { easing: e.target.value as EasingType })}
                      style={{ padding: '3px 6px', fontSize: 11 }}>
                      {EASINGS.map(e => <option key={e} value={e}>{e}</option>)}
                    </select>
                  </div>
                  <button onClick={() => removeKeyframe(i)}
                    style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer', fontSize: 14 }}>
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      <button className="add-btn" style={{ width: '100%', marginTop: 8 }} onClick={handleAdd}>
        {active.icon} {active.label} イベントを追加
      </button>
    </div>
  )
}
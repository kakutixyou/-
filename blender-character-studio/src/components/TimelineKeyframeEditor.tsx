import { useEffect, useState } from 'react';
import type { CharacterConfig } from '../types/character.types';
import type { CharacterTimeline, TimelineKeyframe } from '../types/timeline.types';

type Props = {
  character: CharacterConfig;
  timeline: CharacterTimeline;
  onTimelineChange: (timeline: CharacterTimeline) => void;
};

export function TimelineKeyframeEditor({ character, timeline, onTimelineChange }: Props) {
  const [selectedId, setSelectedId] = useState(timeline.keyframes[0]?.id ?? '');
  const [playhead, setPlayhead] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setPlayhead((current) => {
        if (current >= timeline.duration) {
          setPlaying(false);
          return 0;
        }
        return Math.min(timeline.duration, current + 1 / timeline.fps);
      });
    }, 1000 / timeline.fps);
    return () => window.clearInterval(timer);
  }, [playing, timeline.duration, timeline.fps]);

  const selected = timeline.keyframes.find((frame) => frame.id === selectedId);
  const updateSelected = (changes: Partial<TimelineKeyframe>) => {
    onTimelineChange({
      ...timeline,
      keyframes: timeline.keyframes.map((frame) => frame.id === selectedId ? { ...frame, ...changes } : frame),
    });
  };

  const addKeyframe = () => {
    const id = `kf-${Date.now()}`;
    const frame: TimelineKeyframe = {
      id,
      time: Math.round(playhead * 100) / 100,
      label: `Key ${timeline.keyframes.length + 1}`,
      pose: character.pose,
      expression: character.expression,
      duration: 1,
    };
    const keyframes = [...timeline.keyframes, frame].sort((a, b) => a.time - b.time);
    onTimelineChange({ ...timeline, keyframes });
    setSelectedId(id);
  };

  const removeSelected = () => {
    if (!selected) return;
    const keyframes = timeline.keyframes.filter((frame) => frame.id !== selectedId);
    onTimelineChange({ ...timeline, keyframes });
    setSelectedId(keyframes[0]?.id ?? '');
  };

  return (
    <section className="timeline-card">
      <div className="timeline-header">
        <div><span className="section-number">05</span><h2>Animation Timeline</h2></div>
        <div className="transport">
          <button type="button" onClick={() => setPlayhead(0)} aria-label="最初へ">|◀</button>
          <button type="button" className="play-button" onClick={() => setPlaying((value) => !value)} aria-label={playing ? '停止' : '再生'}>{playing ? 'Ⅱ' : '▶'}</button>
          <button type="button" onClick={() => setPlayhead(timeline.duration)} aria-label="最後へ">▶|</button>
        </div>
      </div>
      <div className="time-ruler">
        <div className="playhead" style={{ left: `${timeline.duration ? (playhead / timeline.duration) * 100 : 0}%` }} />
        {timeline.keyframes.map((frame) => <button type="button" key={frame.id} className={`keyframe ${selectedId === frame.id ? 'selected' : ''}`} style={{ left: `${timeline.duration ? (frame.time / timeline.duration) * 100 : 0}%` }} onClick={() => { setSelectedId(frame.id); setPlayhead(frame.time); }} title={frame.label}><span /></button>)}
        <input className="timeline-seeker" type="range" min="0" max={timeline.duration} step="0.01" value={playhead} onChange={(event) => setPlayhead(Number(event.target.value))} />
      </div>
      <div className="timeline-toolbar">
        <span><b>{playhead.toFixed(2)}s</b> / {timeline.duration}s · {timeline.fps} FPS</span>
        <button type="button" onClick={addKeyframe}>＋ キーフレーム</button>
        <button type="button" onClick={removeSelected} disabled={!selected}>削除</button>
      </div>
      {selected && <div className="keyframe-fields">
        <label><span>名前</span><input value={selected.label} onChange={(event) => updateSelected({ label: event.target.value })} /></label>
        <label><span>時間</span><input type="number" min="0" max={timeline.duration} step="0.01" value={selected.time} onChange={(event) => updateSelected({ time: Math.min(timeline.duration, Math.max(0, Number(event.target.value))) })} /></label>
        <label><span>ポーズ</span><select value={selected.pose} onChange={(event) => updateSelected({ pose: event.target.value as TimelineKeyframe['pose'] })}><option value="standing">立つ</option><option value="arms_up">両手を上げる</option><option value="sitting">座る</option></select></label>
        <label><span>表情</span><select value={selected.expression} onChange={(event) => updateSelected({ expression: event.target.value as TimelineKeyframe['expression'] })}><option value="neutral">ニュートラル</option><option value="happy">笑顔</option><option value="sad">悲しい</option><option value="surprised">驚き</option></select></label>
      </div>}
    </section>
  );
}

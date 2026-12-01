import type { CharacterAppearance, CharacterBody, Expression, Pose } from '../types/character.types';

type EditorProps<T> = { value: T; onChange: (value: T) => void };

function ColorField({ label, value, onChange }: { label: string } & EditorProps<string>) {
  return (
    <label className="field color-field">
      <span>{label}</span>
      <span className="color-control">
        <input type="color" value={value} onChange={(event) => onChange(event.target.value)} />
        <code>{value.toUpperCase()}</code>
      </span>
    </label>
  );
}

export function AppearanceEditor({ value, onChange }: EditorProps<CharacterAppearance>) {
  const set = (key: keyof CharacterAppearance, color: string) => onChange({ ...value, [key]: color });
  return (
    <section className="editor-card">
      <div className="section-heading"><span className="section-number">01</span><div><h2>Appearance</h2><p>キャラクターのカラーを設定</p></div></div>
      <ColorField label="肌の色" value={value.skinColor} onChange={(color) => set('skinColor', color)} />
      <ColorField label="髪の色" value={value.hairColor} onChange={(color) => set('hairColor', color)} />
      <ColorField label="瞳の色" value={value.eyeColor} onChange={(color) => set('eyeColor', color)} />
    </section>
  );
}

export function BodyEditor({ value, onChange }: EditorProps<CharacterBody>) {
  return (
    <section className="editor-card">
      <div className="section-heading"><span className="section-number">02</span><div><h2>Body</h2><p>身長と体格を調整</p></div></div>
      <label className="field range-field"><span>身長 <b>{value.height} cm</b></span><input type="range" min="130" max="210" value={value.height} onChange={(event) => onChange({ ...value, height: Number(event.target.value) })} /></label>
      <label className="field range-field"><span>体格 <b>{value.build} / 100</b></span><input type="range" min="0" max="100" value={value.build} onChange={(event) => onChange({ ...value, build: Number(event.target.value) })} /></label>
      <p className="field-hint">体格値は細身（0）からがっしり（100）を表します。</p>
    </section>
  );
}

export function ExpressionEditor({ value, onChange }: EditorProps<Expression>) {
  return (
    <section className="editor-card">
      <div className="section-heading"><span className="section-number">03</span><div><h2>Expression</h2><p>プレビューの表情を選択</p></div></div>
      <label className="field"><span>表情</span><select value={value} onChange={(event) => onChange(event.target.value as Expression)}><option value="neutral">ニュートラル</option><option value="happy">笑顔</option><option value="sad">悲しい</option><option value="surprised">驚き</option></select></label>
    </section>
  );
}

export function PoseEditor({ value, onChange }: EditorProps<Pose>) {
  return (
    <section className="editor-card">
      <div className="section-heading"><span className="section-number">04</span><div><h2>Pose</h2><p>基本ポーズを選択</p></div></div>
      <label className="field"><span>ポーズ</span><select value={value} onChange={(event) => onChange(event.target.value as Pose)}><option value="standing">立つ</option><option value="arms_up">両手を上げる</option><option value="sitting">座る</option></select></label>
    </section>
  );
}

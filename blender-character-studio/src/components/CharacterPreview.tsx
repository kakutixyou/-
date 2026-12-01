import type { CharacterConfig } from '../types/character.types';

export function CharacterPreview({ character }: { character: CharacterConfig }) {
  const { appearance, body, expression, pose } = character;
  return (
    <section className={`preview-stage pose-${pose}`} aria-label="キャラクタープレビュー">
      <div className="stage-label"><span className="live-dot" /> LIVE PREVIEW</div>
      <div className="character" style={{ '--skin': appearance.skinColor, '--hair': appearance.hairColor, '--eyes': appearance.eyeColor, '--height': `${Math.max(0.82, Math.min(1.18, body.height / 170))}`, '--build': `${0.82 + body.build / 250}` } as React.CSSProperties}>
        <div className="character-head"><div className="hair-cap" /><div className={`face expression-${expression}`}><span className="eye eye-left" /><span className="eye eye-right" /><span className="mouth" /></div></div>
        <div className="character-neck" />
        <div className="character-body"><div className="shirt-mark">✦</div></div>
        <div className="character-arm arm-left" /><div className="character-arm arm-right" />
        <div className="character-leg leg-left" /><div className="character-leg leg-right" />
      </div>
      <div className="preview-caption"><strong>{character.name || 'Unnamed Character'}</strong><span>{body.height} cm <i /> {pose.replace('_', ' ')}</span></div>
    </section>
  );
}

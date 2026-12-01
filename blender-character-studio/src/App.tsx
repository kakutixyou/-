import { useState } from 'react';
import { AppearanceEditor, BodyEditor, ExpressionEditor, PoseEditor } from './components/CharacterEditors';
import { CharacterPreview } from './components/CharacterPreview';
import { exportCharacterJson } from './export/CharacterJsonExport';
import { DEFAULT_CHARACTER } from './types/character.types';
import type { CharacterConfig } from './types/character.types';

export default function App() {
  const [character, setCharacter] = useState<CharacterConfig>(() => structuredClone(DEFAULT_CHARACTER));
  const update = <K extends keyof CharacterConfig>(key: K, value: CharacterConfig[K]) => setCharacter((current) => ({ ...current, [key]: value }));

  return (
    <main className="app-shell">
      <header className="topbar"><a className="brand" href="#top" aria-label="Character Studio home"><span className="brand-mark">C</span><span>CHARACTER<span className="brand-light">STUDIO</span></span></a><span className="topbar-tag">BLENDER WORKFLOW <i /></span></header>
      <div className="workspace" id="top">
        <section className="intro"><div className="eyebrow">3D CHARACTER WORKSPACE <span>·</span> 01</div><h1>Make a character<br /><em>your own.</em></h1><p>基本設定を整えて、Blender用キャラクターデータを書き出します。</p></section>
        <div className="workspace-grid">
          <div className="edit-column">
            <section className="editor-card name-card"><label className="field"><span>キャラクター名</span><input type="text" maxLength={60} value={character.name} onChange={(event) => update('name', event.target.value)} placeholder="名前を入力" /></label></section>
            <AppearanceEditor value={character.appearance} onChange={(value) => update('appearance', value)} />
            <BodyEditor value={character.body} onChange={(value) => update('body', value)} />
            <div className="editor-pair"><ExpressionEditor value={character.expression} onChange={(value) => update('expression', value)} /><PoseEditor value={character.pose} onChange={(value) => update('pose', value)} /></div>
          </div>
          <aside className="preview-column"><CharacterPreview character={character} /><div className="export-card"><div><span className="export-icon">↗</span><div><strong>Blender用に書き出す</strong><p>設定をJSONファイルに保存</p></div></div><button type="button" onClick={() => exportCharacterJson(character)}>DOWNLOAD JSON <span>↓</span></button><small>SCHEMA VERSION 1 <i /> .CHARACTER.JSON</small></div></aside>
        </div>
        <footer className="footer"><span>CHARACTER STUDIO <span className="footer-dot">●</span> EARLY ACCESS</span><span>変更内容はプレビューに反映されます</span></footer>
      </div>
    </main>
  );
}

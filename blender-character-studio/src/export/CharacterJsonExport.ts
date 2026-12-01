import type { CharacterConfig } from '../types/character.types';

export function exportCharacterJson(character: CharacterConfig): void {
  const json = JSON.stringify(character, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const safeName = character.name.trim().replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '') || 'character';

  anchor.href = url;
  anchor.download = `${safeName}.character.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

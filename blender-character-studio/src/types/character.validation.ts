export interface CharacterFileData {
  schemaVersion: number;
  name: string;
  appearance: { skinColor: string; hairColor: string; eyeColor: string };
  body: { height: number; build: number };
  expression: 'neutral' | 'happy' | 'sad' | 'surprised';
  pose: 'standing' | 'arms_up' | 'sitting';
  timeline?: unknown;
}

export function validateCharacterFile(value: unknown): value is CharacterFileData {
  if (!value || typeof value !== 'object') return false;
  const c = value as Partial<CharacterFileData>;
  if (typeof c.name !== 'string' || c.schemaVersion !== 1) return false;
  if (!c.appearance || !/^#[0-9a-f]{6}$/i.test(c.appearance.skinColor) || !/^#[0-9a-f]{6}$/i.test(c.appearance.hairColor) || !/^#[0-9a-f]{6}$/i.test(c.appearance.eyeColor)) return false;
  if (!c.body || typeof c.body.height !== 'number' || typeof c.body.build !== 'number') return false;
  if (!['neutral', 'happy', 'sad', 'surprised'].includes(c.expression ?? '')) return false;
  return ['standing', 'arms_up', 'sitting'].includes(c.pose ?? '');
}

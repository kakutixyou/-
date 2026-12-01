export type Expression = 'neutral' | 'happy' | 'sad' | 'surprised';
export type Pose = 'standing' | 'arms_up' | 'sitting';

export interface CharacterAppearance {
  skinColor: string;
  hairColor: string;
  eyeColor: string;
}

export interface CharacterBody {
  height: number;
  build: number;
}

export interface CharacterConfig {
  schemaVersion: 1;
  name: string;
  appearance: CharacterAppearance;
  body: CharacterBody;
  expression: Expression;
  pose: Pose;
}

export const DEFAULT_CHARACTER: CharacterConfig = {
  schemaVersion: 1,
  name: 'New Character',
  appearance: {
    skinColor: '#f2c6a0',
    hairColor: '#493b52',
    eyeColor: '#557c9c',
  },
  body: { height: 170, build: 50 },
  expression: 'neutral',
  pose: 'standing',
};

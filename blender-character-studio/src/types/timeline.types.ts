export interface TimelineKeyframe {
  id: string;
  time: number;
  label: string;
  pose: 'standing' | 'arms_up' | 'sitting';
  expression: 'neutral' | 'happy' | 'sad' | 'surprised';
  duration: number;
}

export interface CharacterTimeline {
  fps: number;
  duration: number;
  keyframes: TimelineKeyframe[];
}

export const DEFAULT_TIMELINE: CharacterTimeline = {
  fps: 24,
  duration: 4,
  keyframes: [
    { id: 'kf-0', time: 0, label: 'Start', pose: 'standing', expression: 'neutral', duration: 1 },
    { id: 'kf-2', time: 2, label: 'Peak', pose: 'arms_up', expression: 'happy', duration: 1 },
    { id: 'kf-4', time: 4, label: 'End', pose: 'sitting', expression: 'neutral', duration: 1 },
  ],
};

// Shared label and tone maps so badges look the same in every module.

export type LabelTone = 'neutral' | 'brand' | 'cyan' | 'success' | 'warning' | 'danger';

export const PROJECT_STATUS_TONES: Record<string, LabelTone> = {
  idea: 'cyan',
  active: 'success',
  paused: 'warning',
  completed: 'brand',
};

export const TASK_STATUS_TONES: Record<string, LabelTone> = {
  todo: 'neutral',
  in_progress: 'cyan',
  done: 'success',
};

export const TASK_STATUS_LABELS: Record<string, string> = {
  todo: 'To do',
  in_progress: 'In progress',
  done: 'Done',
};

export const TASK_PRIORITY_TONES: Record<string, LabelTone> = {
  low: 'neutral',
  medium: 'cyan',
  high: 'warning',
  urgent: 'danger',
};

export const DISCUSSION_CATEGORY_TONES: Record<string, LabelTone> = {
  idea: 'warning',
  question: 'cyan',
  discussion: 'brand',
  resource: 'success',
};

export function labelize(value: string | null | undefined): string {
  if (!value) return '';
  return value
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export interface Theme {
  [key: string]: string;
}

export interface Themes {
  [key: string]: Theme;
}

export const themes: Themes = {
  'Midnight Desire': {
    '--color-background': '#111827',
    '--color-surface-1': '#1F2937',
    '--color-surface-2': 'rgba(17, 24, 39, 0.5)',
    '--color-primary': '#8B5CF6',
    '--color-secondary': '#EC4899',
    '--color-accent': '#A78BFA',
    '--color-text-primary': '#F3F4F6',
    '--color-text-secondary': '#D1D5DB',
    '--color-text-accent': '#FFFFFF',
    '--color-error': '#F87171',
    '--color-gradient-from': '#C084FC',
    '--color-gradient-to': '#EC4899',
  },
  'Soft Romance': {
    '--color-background': '#FFF7F9',
    '--color-surface-1': '#F3E8FF',
    '--color-surface-2': 'rgba(255, 247, 249, 0.5)',
    '--color-primary': '#F472B6',
    '--color-secondary': '#C084FC',
    '--color-accent': '#A78BFA',
    '--color-text-primary': '#374151',
    '--color-text-secondary': '#4B5563',
    '--color-text-accent': '#FFFFFF',
    '--color-error': '#EF4444',
    '--color-gradient-from': '#F472B6',
    '--color-gradient-to': '#C084FC',
  },
  'Playful Tease': {
    '--color-background': '#0B1229',
    '--color-surface-1': '#1E293B',
    '--color-surface-2': 'rgba(11, 18, 41, 0.5)',
    '--color-primary': '#22D3EE',
    '--color-secondary': '#F43F5E',
    '--color-accent': '#22D3EE',
    '--color-text-primary': '#F8FAFC',
    '--color-text-secondary': '#CBD5E1',
    '--color-text-accent': '#0F172A',
    '--color-error': '#FB7185',
    '--color-gradient-from': '#22D3EE',
    '--color-gradient-to': '#F43F5E',
  },
};

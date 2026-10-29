import type { ImageMetadata } from 'astro';
import levelLegendsImage from '@/assets/projects/level-legends-card.png';

export type Locale = 'en' | 'ru';

export interface Project {
  slug: string;
  title: string;
  image: ImageMetadata;
  technologies: string[];
  links?: { play: string; website: string };
  copy: Record<Locale, {
    genre: string;
    role: string;
    focus: string;
    imageAlt: string;
  }>;
}

export const projects: Project[] = [
  {
    slug: 'level-legends',
    title: 'LEVEL LEGENDS',
    links: { play: 'https://web.level-legends.app/', website: 'https://www.level-legends.app/' },
    image: levelLegendsImage,
    technologies: ['Babylon.js', 'Google Sheets', 'Figma', 'PostHog', 'Custom Balance Simulator'],
    copy: {
      en: {
        genre: 'Action Roguelite · Web / Telegram',
        role: 'Game Designer',
        focus: 'Combat Systems · Enemy AI · Roguelike Progression · Balancing',
        imageAlt: 'LEVEL LEGENDS artwork featuring a knight and fantasy enemies',
      },
      ru: {
        genre: 'Action Roguelite · Web / Telegram',
        role: 'Геймдизайнер',
        focus: 'Боевые системы · ИИ противников · Roguelike-прогрессия · Баланс',
        imageAlt: 'Арт LEVEL LEGENDS: рыцарь и фэнтезийные противники',
      },
    },
  },
];

export function projectUrl(project: Project, locale: Locale) {
  return `${locale === 'ru' ? '/ru' : ''}/projects/${project.slug}/`;
}

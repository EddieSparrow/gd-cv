import type { ImageMetadata } from 'astro';
import levelLegendsImage from '@/assets/projects/level-legends-card.png';
import districtImage from '@/assets/projects/no-safe-district-card.png';

export type Locale = 'en' | 'ru';

export interface Project {
  slug: string;
  title: string;
  image: ImageMetadata;
  preview?: string;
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
    preview: '/media/level-legends/preview.mp4',
    technologies: ['Babylon.js', 'Google Sheets', 'Figma', 'PostHog', 'Custom Balance Simulator'],
    copy: {
      en: {
        genre: 'Action Roguelite · Web / Telegram',
        role: 'Game Designer',
        focus: 'Designed combat systems, enemies and progression. Independently developed a game mode and a balance simulator.',
        imageAlt: 'LEVEL LEGENDS artwork featuring a knight and fantasy enemies',
      },
      ru: {
        genre: 'Action Roguelite · Web / Telegram',
        role: 'Геймдизайнер',
        focus: 'Проектировал боевые системы, противников и прогрессию. Самостоятельно разработал игровой режим и симулятор баланса.',
        imageAlt: 'Арт LEVEL LEGENDS: рыцарь и фэнтезийные противники',
      },
    },
  },
  {
    slug: 'no-safe-district',
    title: 'NO SAFE DISTRICT',
    image: districtImage,
    preview: '/media/no-safe-district/evacuation.mp4',
    technologies: ['Unity 6', 'C#', 'NavMesh', 'Unity Profiler'],
    copy: {
      ru: {
        genre: 'Прототип · Экшен с видом сверху · PC',
        role: 'Геймдизайнер / Gameplay Developer',
        focus: 'Спроектировал и реализовал симуляцию района. Орды и патрули продолжают двигаться и сражаться даже за пределами экрана.',
        imageAlt: 'Орда заражённых приближается к баррикадам на ночном перекрёстке',
      },
      en: {
        genre: 'Prototype · Top-down action · PC',
        role: 'Game Designer / Gameplay Developer',
        focus: 'Designed and built a district simulation where hordes and patrols keep moving and fighting off screen.',
        imageAlt: 'A horde of infected approaching barricades at a city intersection at night',
      },
    },
  },
];

export function projectUrl(project: Project, locale: Locale) {
  return `${locale === 'ru' ? '/ru' : ''}/projects/${project.slug}/`;
}

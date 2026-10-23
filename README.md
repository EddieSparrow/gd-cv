# Game Design Portfolio

Минимальная основа портфолио: Astro, React, TypeScript, MDX и CSS-переменные.

## Запуск

Нужен Node.js 24 LTS (см. `.nvmrc` и `.node-version`).

```sh
nvm use
npm ci
npm run dev
```

- `npm run check` — проверка Astro и TypeScript.
- `npm run build` — проверка типов и статическая сборка в `dist/`.
- `npm run preview` — локальный просмотр сборки.

## Структура

- `src/pages/` — маршруты Astro; EN в корне, RU в `/ru/`.
- `src/layouts/` — общие макеты, подключающие глобальные стили.
- `src/components/ui/` — будущие компоненты дизайн-системы.
- `src/components/tools/` — будущие React-инструменты балансировки (`.tsx`).
- `src/styles/` — CSS-переменные и базовые стили.
- `src/content/cases/en/`, `src/content/cases/ru/` — место для будущих MDX-кейсов.
- `public/` — статические файлы.

Маршруты `/` и `/ru/` — пустые технические заглушки. Страницы портфолио,
навигация и инструменты пока не реализованы.

React подключён через `@astrojs/react`. Для интерактивных инструментов
использовать директивы Astro `client:load` или `client:visible`.
MDX подключён через `@astrojs/mdx`; перед добавлением кейсов в `src/content/`
нужно определить коллекцию в `src/content.config.ts` и маршрут их отображения.
Для локализованных ссылок доступны помощники из `astro:i18n`.

## Cloudflare Pages

Проект полностью статический, серверный адаптер не нужен.
При подключении репозитория указать:

- Build command: `npm run build`.
- Build output directory: `dist`.
- Node.js: `24` (при необходимости задать `NODE_VERSION=24`).

Рабочая директория сборки — папка, содержащая `package.json`.
Публикация и привязка домена пока не выполнялись.

Документация: [Astro на Cloudflare Pages](https://developers.cloudflare.com/pages/framework-guides/deploy-an-astro-site/).

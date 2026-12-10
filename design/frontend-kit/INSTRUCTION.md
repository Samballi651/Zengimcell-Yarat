# Инструкция для фронтенд-разработчика — zengim.az редизайн v1.0

**Задача:** перевести главную страницу zengim.az на бренд-систему Azercell. Меняется только визуальный слой: структура, маршруты, API и данные остаются прежними.
**Срок оценки:** 3–5 рабочих дней на главную, а также header, sidebar, плеер и footer (они общие для всех страниц).

---

## 0. С чего начать (15 минут)

1. Откройте `reference/index.html` в браузере. Это рабочий эталон: десктоп 1440, планшет и мобильная версия 390 (сузьте окно).
2. Пролистайте `preview-*.png`.
3. Прочитайте `README.md`: в нём таблица компонентов с размерами и состояниями, а также правила бренда.
4. Дизайн-макет и лист спецификаций лежат на холсте «ZəngimCELL — редизайн главной» (ссылку пришлёт заказчик). При расхождении приоритет такой: **холст → reference/index.html → README**.

## 1. Структура пакета

| Путь | Что это | Как использовать |
|---|---|---|
| `tokens/tokens.css` | CSS-переменные бренда | подключить глобально в `app/globals.css` |
| `tokens/tokens.json` | те же токены в JSON | источник для Tailwind / AntD / Figma |
| `integration/fonts.ts` | шрифты через `next/font` | скопировать в `app/fonts.ts` |
| `integration/tailwind.config.snippet.js` | цвета, шрифты, радиусы для Tailwind | влить в `theme.extend` |
| `integration/antd-theme.ts` | тема Ant Design v5 | обернуть приложение в `ConfigProvider` |
| `reference/index.html` | эталонная разметка | копировать структуру блоков и классы |
| `reference/styles.css` | стили всех компонентов + брейкпоинты | перенести в CSS-модули или Tailwind |
| `reference/app.js` | поведение плеера и меню | логика для React-состояния |
| `icons/*.svg` | 14 иконок + декор Spark | в `public/icons` или как React-компоненты (SVGR) |
| `logos/*.png` | логотипы с прозрачным фоном | в `public/images` |

## 2. Пошагово

### Шаг 1. Токены и шрифты
```bash
cp tokens/tokens.css            src/styles/tokens.css
cp integration/fonts.ts         src/app/fonts.ts
cp integration/antd-theme.ts    src/theme/antd-theme.ts
cp -r icons                     public/icons
cp logos/*.png                  public/images/
```
- `globals.css`: `@import './tokens.css';`, а для `body` задать `background: var(--bg-page); font-family: var(--font-text);`
- `layout.tsx`: `<html lang="az" className={`${fontText.variable} ${fontDisplay.variable}`}>`
- Удалить подключение шрифта Roboto (класс `font-roboto` на `<main>`).
- Влить `tailwind.config.snippet.js` в `theme.extend`.
- Обернуть приложение: `<ConfigProvider theme={zengimTheme}>`.

### Шаг 2. Соответствие текущей разметки и новых компонентов

| Сейчас на сайте | Станет | Что сделать |
|---|---|---|
| `header.ant-layout-header` (лого, 3 ссылки, поиск) | `.topbar` | лого перенести в sidebar (на мобильном оно остаётся в шапке); ссылки 15/600; поиск: pill 48px с круглой кнопкой |
| боковое меню `ul.ant-menu` (Yenilər, Top, Seçilmişlər, Kategoriyalar) | `.sidebar` + `.nav-item` | 260px, sticky; иконки из `/icons`; активный пункт с `aria-current="page"` |
| плеер внизу меню (`fallback.svg`, 00:00) | `.player` | фиолетовая карточка; на мобильном — плавающий бар `.player--mobile` |
| слайдер-баннер (картинка + «ƏTRAFLI») | `.hero` | **верстается HTML**, а не картинкой: messaging stack + ценник + CTA (см. шаг 3) |
| `main#new`, `#top`, `#featured`, `#patriot`, `#classic`, `#funny`, `#film`, `#poem`, `#islam`, `#turk`, `#xarici`, `#rus`, `#sanat` | `.section` | id и порядок не менять; `h2` 30px Inter Tight 800 + голубой маркер 32×4 |
| карточка (img, play.png, код `text-blue-0`, название `text-gray-1`) | `.track` | `play.png` заменить на кнопку с SVG; код Inter Tight 800 20px purple; название 14px, 2 строки |
| «Hamsını göstər» | `.section__more` | текст **«Hamısını göstər»** + стрелка |
| `footer#request` (operatorLogo, dscLogo, logo) | `.footer` | белый фон, border-top 4px purple; логотипы из `/logos` (прозрачные) |

### Шаг 3. Hero-баннер
- Баннер — управляемый контент. Предлагаемая модель слайда: `{ eyebrow, title, lead, price?, ctaText, ctaHref, howTo }`.
- Белая плашка заголовка и сиреневая плашка подзаголовка без скругления (r0) и со сдвигом 28px — это фирменный приём Azercell, его нужно сохранить.
- Декор Spark (`icons/spark-hero.svg`) с `pointer-events: none` и `aria-hidden`.
- Карусель: AntD `Carousel` или свой компонент. Точки: 12×4, активная 24×4 белая; стрелки 44×44.
- На мобильном декоративная карточка «1 illik» скрыта, ценник (Ø96) стоит под текстом, CTA растянута на всю ширину.

### Шаг 4. Карточка мелодии
- Обложка: `/music_images/{code}.jpg` в `<img loading="lazy" alt="">` поверх fallback-плитки.
- Fallback-плитка нужна, если картинки нет или она не загрузилась (`onError`): класс `v-{(sectionIndex + itemIndex) % 4}` + инициалы + Spark.
- Инициалы: `title.split(' - ')[0]` → первые буквы двух первых слов → `toLocaleUpperCase('az')`.
- Состояния: hover — рамка 2px purple и подъём на 2px; playing — класс `.is-playing`, кнопка Pause на зелёном фоне, `aria-pressed="true"`.
- Одновременно играет **одна** мелодия. Повторный клик по той же карточке ставит её на паузу.

### Шаг 5. Плеер
- Один `<audio>` на всё приложение (контекст или стор). Карточки и мини-плеер читают одно состояние: `{ code, title, playing, currentTime, duration }`.
- `reference/app.js` — эталон поведения. Таймер в нём фейковый, его нужно заменить на события `timeupdate` / `ended` реального `<audio>`.

### Шаг 6. Адаптив
| Ширина | Поведение |
|---|---|
| ≥1280 | sidebar 260 + контент max 1240, 6 карточек в ряд |
| 768–1279 | sidebar 240, 4 карточки, отступы 24 |
| <768 | sidebar скрыт; шапка (лого 148 + бургер), поиск во всю ширину, чипсы категорий, ряды с горизонтальным скроллом и scroll-snap, плавающий плеер, `main` с нижним отступом 120px под плеер |

Бургер на мобильном открывает drawer (AntD `Drawer`, placement left) с тем же содержимым sidebar.

## 3. Правила, которые нельзя нарушать

1. Зелёный `#BCCF00` используется **только** для главной CTA, жёлтый `#EBBD00` — **только** для ценника. Фоном секций они не бывают.
2. Текст на зелёном, жёлтом и голубом — `#3A1458`, не белый.
3. Логотипы ZəngimCELL, Azercell и DSC ставятся только на белый или серебристый фон.
4. Азербайджанские буквы (Ə ə, İ ı, Ğ ğ, Ş ş, Ç ç, Ö ö, Ü ü) нельзя заменять латинскими аналогами. Для `text-transform: uppercase` обязателен `lang="az"`, иначе вместо «İ» получится «I».
5. Без теней, градиентов и скруглений сверх токенов.

## 4. Тексты (заменить на сайте)

| Было | Стало |
|---|---|
| Hamsını göstər | **Hamısını göstər** |
| Kategoriyalar | **Kateqoriyalar** |
| Axtarış edin... | **Melodiya, ifaçı və ya kod** |

## 5. Чек-лист приёмки

**Визуал**
- [ ] Цвета совпадают с `tokens.css` (сверка пипеткой: hero `#5C2483`, фон `#EDEDED`)
- [ ] Заголовки — Inter Tight 800/900, текст — Inter; Roboto нигде не остался
- [ ] Hero совпадает с холстом на 1440 и 390
- [ ] Footer: три прозрачных логотипа на белом фоне

**Поведение**
- [ ] Play на карточке запускает мелодию и обновляет мини-плеер; другая карточка останавливает предыдущую
- [ ] «Kateqoriyalar» раскрывается и сворачивается, `aria-expanded` меняется
- [ ] Якоря `#new … #sanat` и ссылки `/new … /sanat`, `/music/{code}` работают как раньше

**Адаптив**
- [ ] На 390, 768, 1280 и 1440 нет горизонтального скролла страницы
- [ ] На мобильном плеер не перекрывает последний контент

**Доступность**
- [ ] Все интерактивные элементы — `<a>`/`<button>`, ≥44×44
- [ ] Видимый фокус: голубая обводка 3px
- [ ] У иконок-кнопок есть `aria-label`; декоративные SVG с `aria-hidden`
- [ ] Lighthouse Accessibility ≥ 95

**Производительность**
- [ ] Обложки с `loading="lazy"` и размерами; LCP-изображения (логотип) без lazy
- [ ] Шрифты через `next/font`, `display: swap`

## 6. Открытые вопросы (к заказчику)

1. **Lota Grotesque**: нужны woff2-файлы и веб-лицензия от Azercell. После их получения меняются только `--font-display` / `--font-text` (заготовка есть в `integration/fonts.ts`).
2. **Длительность превью** мелодии и источник аудио.
3. **Контент 2-го и 3-го слайдов** баннера.
4. **Логотип DSC в SVG** или PNG ×2 для retina (сейчас 160×113).

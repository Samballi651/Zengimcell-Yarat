# zengim.az — frontend kit v1.0

Редизайн главной страницы ZəngimCELL в бренд-системе Azercell (Brand Guideline UPD).
**Структура и URL сайта не меняются**: те же разделы, маршруты и порядок блоков, меняется только визуальный слой.

**Начните с `INSTRUCTION.md`**: там пошаговый план внедрения, соответствие текущей разметки и новых компонентов, а также чек-лист приёмки.

## Что внутри

```
INSTRUCTION.md    пошаговая инструкция + чек-лист приёмки
integration/
  fonts.ts                     next/font: Inter + Inter Tight (заготовка под Lota Grotesque)
  tailwind.config.snippet.js   theme.extend с брендовыми токенами
  antd-theme.ts                ConfigProvider theme для Ant Design v5
tokens/
  tokens.css      CSS-переменные: цвет, шрифты, типографика, отступы, радиусы, тени, motion
  tokens.json     те же значения для Tailwind / Ant Design theme / Figma Tokens
reference/
  index.html      эталонная вёрстка главной (статичный HTML, реальные коды мелодий)
  styles.css      все стили компонентов (BEM-подобные классы), брейкпоинты
  app.js          поведение: плеер, состояние карточки, раскрытие категорий (vanilla JS)
icons/            14 SVG в стиле бренд-бука (stroke 2px, 24×24, currentColor) + spark-hero.svg
logos/            PNG с прозрачным фоном: ZəngimCELL, Azercell (purple / white), DSC
```

Откройте `reference/index.html` в браузере: это и есть макет, вёрстка отзывчивая (1440 → 390).

## Стек текущего сайта и перенос

Сайт сейчас на Next.js + Ant Design + Tailwind. Рекомендуемый порядок:

1. Подключить `tokens.css` глобально (`app/globals.css`) **или** перенести `tokens.json` в `tailwind.config` (`theme.extend.colors / spacing / borderRadius / fontFamily`) и в `ConfigProvider theme.token` Ant Design (`colorPrimary: #5C2483`, `borderRadius: 8`, `fontFamily`).
2. Шрифты: `next/font/google` → `Inter` (400–800) и `Inter_Tight` (700–900), subsets `latin`, `latin-ext`, `cyrillic`.
3. Перенести компоненты из таблицы ниже, разметку и классы взять из `reference/index.html`.
4. Существующие классы `text-blue-0`, `text-gray-1`, `hover:text-green-0` заменить на токены (`--c-purple`, `--c-text-muted`, `--c-purple-mid`).

## Компоненты

| Компонент | Класс | Ключевые размеры | Состояния |
|---|---|---|---|
| Sidebar | `.sidebar` | 260px (tablet 240), sticky, padding 28/20/24, gap 28 | на mobile скрыт → `.topbar` + `.chips` |
| Пункт меню | `.nav-item` | h48, r8, padding 0 14, icon 24, gap 14 | hover `--c-purple-05`; active `aria-current="page"` → `--c-purple-10` + 700 purple |
| Категории | `.nav-sub` | pl52, пункт h36, 15px | toggle `aria-expanded` на кнопке |
| Мини-плеер | `.player` | r12, padding 16, кнопка 44 | idle / playing / paused; на mobile `.player--mobile` fixed bottom 12, shadow-float |
| Топбар | `.topbar` | min-h 76, padding 14 40 | — |
| Поиск | `.search` | h48, pill, border 2px `--c-purple-20`, кнопка 40 | focus: border purple, bg white |
| Hero | `.hero` | min-h 420, r16, padding 48 56 | карусель: точки + стрелки 44×44 (r0) |
| Messaging stack | `.hero__title` + `.hero__lead` | белая плашка + mid-purple плашка со сдвигом 28px (бренд-бук «Messaging stack») | r0 обязательно |
| CTA | `.btn-cta` | h52, padding 0 28, r0, 800 16px, +4% | hover `#A9BA00`; focus ring 3px blue |
| Ценник | `.price` | Ø124 (mob. 96), жёлтый, rotate −8° | только для цены/промо |
| Заголовок секции | `.section__title` | 30px (mob. 24), маркер 32×4 Electric Blue | — |
| Карточка мелодии | `.track` | r12, padding 10/10/16; обложка 1:1 r8; Play 48 (mob. 44) | hover: ring 2px purple + translateY(−2); playing: `.is-playing`, Play → Pause на зелёном |
| Сетка карточек | `.grid` | `repeat(auto-fill, minmax(156px,1fr))`, gap 16 → 6 в ряд на 1440 | tablet 4 колонки; mobile — горизонтальный скролл, карточка 148, scroll-snap |
| Футер | `.footer` | белый, border-top 4px purple, padding 40/40/28 | логотипы: ZəngimCELL 196, Azercell h34, DSC h52 |

## Обложки

На сайте есть обложки `/music_images/{code}.jpg`: вставляйте `<img>` внутрь `.track__cover` (`object-fit: cover`, `loading="lazy"`, `alt=""`, название и так есть в карточке).
Если обложки нет, работает fallback: цветная плитка (`.v-0…v-3`, вариант = `(sectionIndex + itemIndex) % 4`), инициалы исполнителя и Spark-дуга.
Инициалы — первые буквы первых двух слов до « - », в верхнем регистре по азербайджанским правилам (`toLocaleUpperCase('az')`: i → İ).

## Брейкпоинты

- **≥1280** desktop: sidebar + контент (max 1240).
- **768–1279** tablet: sidebar 240, 4 карточки в ряд, отступы 24.
- **<768** mobile: шапка (лого 148 + меню), поиск во всю ширину, чипсы категорий, ряды карточек со скроллом, плавающий плеер. Ценник показывается без декоративной карточки.

## Правила бренда, которые легко нарушить

- Highlight-цвета (зелёный, жёлтый, оранжевый) — только точечно: CTA и ценник. Никогда не фон секции.
- Текст на зелёном/жёлтом/голубом — всегда `--c-purple-deep #3A1458`, не белый (контраст).
- Белый текст на Mid Purple и Electric Blue — только ≥24px.
- Логотипы — только на светлом фоне (White / Silver). Teal-логотип ZəngimCELL на фиолетовом не ставить.
- Плашки messaging stack и CTA — без скругления (r0), это фирменный приём Azercell.
- Spark (эллиптические дуги) — только декор: `aria-hidden`, не поверх текста.

## Доступность

- Все интерактивы — `<a>` / `<button>`, тап-зона ≥44px.
- Кнопки Play: `aria-label="Dinlə: {название}"` и `aria-pressed`.
- Фокус: `:focus-visible { outline: 3px solid #00B0DB; outline-offset: 3px }`.
- `prefers-reduced-motion` отключает переходы.
- `lang="az"`; русские и турецкие названия отображаются корректно (Inter покрывает кириллицу и latin-ext).

## Тексты (исправлено относительно текущего сайта)

- «Hamsını göstər» → **«Hamısını göstər»**
- «Kategoriyalar» → **«Kateqoriyalar»**
- Плейсхолдер поиска: **«Melodiya, ifaçı və ya kod»** (было «Axtarış edin...»)

## Требует подтверждения

- **Шрифт Lota Grotesque**: нужна веб-лицензия (woff2). После получения заменить `--font-display` / `--font-text`.
- **Длительность превью** в плеере (в `app.js` стоит 30 с как заглушка) и реальный `<audio>`-источник.
- **Слайды карусели 2 и 3**: контент не передан, сейчас свёрстан один слайд.
- Логотип DSC взят из присланного PNG (160×113). Для retina лучше получить SVG или PNG ×2.

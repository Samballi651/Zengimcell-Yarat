// Добавить в tailwind.config.js → theme.extend
// Значения = tokens/tokens.css. Используются как: bg-brand-purple, text-ink-muted, rounded-md, shadow-float и т.д.
module.exports = {
  theme: {
    extend: {
      colors: {
        brand: {
          purple: '#5C2483',
          'purple-mid': '#7C6EB0',
          'purple-deep': '#3A1458',
          'purple-20': '#DED3E6',
          'purple-10': '#EFE9F3',
          'purple-05': '#F7F5F9',
          blue: '#00B0DB',
          silver: '#EDEDED',
          green: '#BCCF00',
          'green-hover': '#A9BA00',
          yellow: '#EBBD00',
          orange: '#EA5B0C',
        },
        ink: {
          DEFAULT: '#2B2233',
          text: '#3D3546',
          muted: '#55525C',
          caption: '#6B6573',
          line: '#E2DDE8',
        },
      },
      fontFamily: {
        display: ['var(--font-display)', 'Inter Tight', 'Inter', 'system-ui', 'sans-serif'],
        text: ['var(--font-text)', 'Inter', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        display: ['44px', { lineHeight: '1.05', letterSpacing: '-0.01em', fontWeight: '900' }],
        'display-m': ['30px', { lineHeight: '1.05', fontWeight: '900' }],
        h2: ['30px', { lineHeight: '1.1', fontWeight: '800' }],
        'h2-m': ['24px', { lineHeight: '1.12', fontWeight: '800' }],
        code: ['20px', { lineHeight: '1.2', letterSpacing: '0.02em', fontWeight: '800' }],
        lead: ['19px', { lineHeight: '1.35', fontWeight: '600' }],
        ui: ['15px', { lineHeight: '1.4', fontWeight: '600' }],
        body: ['14px', { lineHeight: '1.4' }],
        caption: ['12px', { lineHeight: '1.3', letterSpacing: '0.08em', fontWeight: '700' }],
      },
      borderRadius: { none: '0', sm: '8px', md: '12px', lg: '16px', pill: '24px' },
      boxShadow: {
        btn: '0 2px 8px rgba(43,34,51,.18)',
        float: '0 8px 24px rgba(43,34,51,.28)',
      },
      spacing: { sidebar: '260px', 'sidebar-t': '240px' },
      maxWidth: { content: '1240px' },
      screens: { tablet: '768px', desktop: '1280px' },
      transitionTimingFunction: { brand: 'cubic-bezier(.2,.7,.2,1)' },
    },
  },
};

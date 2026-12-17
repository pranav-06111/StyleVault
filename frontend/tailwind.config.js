/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        'primary-bg': '#E5E5E5',
        'secondary-bg': '#F5F5F5',
        'primary-text': '#0A0A0A',
        'secondary-text': '#666666',
        'dark-surface': '#0A0A0A',
        white: '#FFFFFF',
        'surface-card': '#EAEAEA',
        'border-subtle': '#D4D4D4',
        'border-dark': '#262626',
      },
      borderRadius: {
        none: '0px',
        DEFAULT: '0px',
      },
      spacing: {
        'gutter-xs': '4px',
        'gutter-sm': '8px',
        'gutter-md': '16px',
        'gutter-lg': '24px',
        'gutter-xl': '32px',
        'section-sm': '40px',
        'section-lg': '80px',
        'page-margin': '48px',
      },
      fontFamily: {
        display: ['"Red Hat Text"', 'sans-serif'],
        headline: ['"Red Hat Text"', 'sans-serif'],
        title: ['"Instrument Sans"', 'sans-serif'],
        body: ['"Instrument Sans"', 'sans-serif'],
        label: ['"Instrument Sans"', 'sans-serif'],
        mono: ['"Red Hat Mono"', 'monospace'],
      },
      fontSize: {
        'display-xl': ['180px', { lineHeight: '0.88', letterSpacing: '-0.04em', fontWeight: '700' }],
        'display-xl-mobile': ['32px', { lineHeight: '0.95', letterSpacing: '-0.03em', fontWeight: '700' }],
        'display-lg': ['44px', { lineHeight: '1.05', letterSpacing: '-0.02em', fontWeight: '700' }],
        'display-lg-mobile': ['30px', { lineHeight: '1.1', letterSpacing: '-0.02em', fontWeight: '700' }],
        'headline-lg': ['32px', { lineHeight: '1.1', letterSpacing: '-0.02em', fontWeight: '700' }],
        'headline-md': ['20px', { lineHeight: '1.2', letterSpacing: '0.02em', fontWeight: '700' }],
        'title-md': ['14px', { lineHeight: '1.3', letterSpacing: '0.08em', fontWeight: '600' }],
        'body-lg': ['16px', { lineHeight: '1.5', letterSpacing: '0em', fontWeight: '400' }],
        'body-md': ['14px', { lineHeight: '1.5', letterSpacing: '0em', fontWeight: '400' }],
        'label-md': ['12px', { lineHeight: '1.2', letterSpacing: '0.12em', fontWeight: '600' }],
        'label-sm': ['11px', { lineHeight: '1.2', letterSpacing: '0.14em', fontWeight: '500' }],
        'mono-sm': ['11px', { lineHeight: '1.3', letterSpacing: '0.12em', fontWeight: '500' }],
      },
      transitionDuration: {
        'state-change': '150ms',
        'surface-enter': '250ms',
      },
      transitionTimingFunction: {
        'state-change': 'ease-out',
        'surface-enter': 'cubic-bezier(0.2, 0, 0, 1)',
      },
      contrast: {
        115: '1.15',
      },
    },
  },
  plugins: [],
};

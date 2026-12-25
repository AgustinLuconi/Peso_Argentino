/** @type {import('tailwindcss').Config} */

// Los valores viven en src/index.css (:root y .dark). Acá solo se nombran.
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    screens: {
      xs: '420px',
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px',
      '3xl': '1920px',
    },
    extend: {
      colors: {
        // Superficies
        canvas: token('canvas'),
        card: token('card'),
        sunken: token('sunken'),
        line: token('line'),
        // Texto
        ink: token('ink'),
        muted: token('muted'),
        faint: token('faint'),
        // Celeste: acción, selección y foco
        brand: token('brand'),
        'on-brand': token('on-brand'),
        // Dorado: solo el dato de referencia
        sol: token('sol'),
        // Variaciones: nunca se usan como color de marca
        up: token('up'),
        down: token('down'),
        warn: token('warn'),
        // Barra lateral, igual en ambos temas
        navy: token('navy'),
      },
      borderRadius: {
        sm: '3px',
        DEFAULT: '4px',
        md: '6px',
        lg: '6px',
        xl: '8px',
        '2xl': '12px',
        '3xl': '14px',
      },
      fontFamily: {
        sans: ['"Archivo Variable"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        pop: '0 24px 60px -16px rgb(8 20 40 / 0.35), 0 4px 12px -4px rgb(8 20 40 / 0.15)',
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
};

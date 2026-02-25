import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#0f1117',
        card: '#1a1d27',
        row: '#252836',
        subtle: '#2d3148',
        primary: '#e8eaf0',
        muted: '#8b8fa8',
        healthy: '#22c55e',
        warning: '#eab308',
        critical: '#ef4444',
        paygate: '#3b82f6',
        nilepayments: '#8b5cf6',
        globalpay: '#14b8a6',
        arabtech: '#f97316',
      },
      animation: {
        'slide-in': 'slideIn 0.25s ease-out',
      },
      keyframes: {
        slideIn: {
          from: { transform: 'translateX(100%)' },
          to: { transform: 'translateX(0)' },
        },
      },
    },
  },
  plugins: [],
}

export default config

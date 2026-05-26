/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        orb: {
          idle: '#9CA3AF',
          thinking: '#3B82F6',
          acting: '#10B981',
          confirm: '#F97316',
          error: '#EF4444',
        },
      },
      animation: {
        pulse: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        spin: 'spin 1s linear infinite',
      },
    },
  },
  plugins: [],
  // Important: Shadow DOM support
  important: '#browser-agent-root',
};

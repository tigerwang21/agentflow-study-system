import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: '#0B1020',
        surface: '#12192E',
        card: '#18223D',
        accent: '#38BDF8',
        mint: '#34D399',
        amber: '#FBBF24',
      },
    },
  },
  plugins: [],
};

export default config;

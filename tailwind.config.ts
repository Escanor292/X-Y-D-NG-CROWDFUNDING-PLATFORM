import type { Config } from "tailwindcss";
import colors from "tailwindcss/colors";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        primary: {
          DEFAULT: "var(--app-primary, #2563eb)",
          foreground: "var(--app-primary-foreground, #ffffff)",
          hover: "var(--app-primary-hover, #1d4ed8)",
        },
        secondary: {
          DEFAULT: "var(--app-secondary, #6BCB77)",
          foreground: "var(--app-secondary-foreground, #0f172a)",
          hover: "var(--app-secondary-hover, #57b563)",
        },
        accent: {
          DEFAULT: "var(--app-accent, #2F80ED)",
          foreground: "var(--app-primary-foreground, #ffffff)",
        },
        destructive: {
          DEFAULT: "#dc2626",
          foreground: "#ffffff",
        },
        // TửTế Fund Dynamic Color Palette
        pgreen: (({ opacityValue }: { opacityValue?: string }) =>
          opacityValue !== undefined
            ? `rgb(var(--app-pgreen-rgb, 46 139 87) / ${opacityValue})`
            : "var(--app-pgreen, #2E8B57)") as unknown as string,
        fgreen: (({ opacityValue }: { opacityValue?: string }) =>
          opacityValue !== undefined
            ? `rgb(var(--app-fgreen-rgb, 107 203 119) / ${opacityValue})`
            : "var(--app-fgreen, #6BCB77)") as unknown as string,
        tblue: (({ opacityValue }: { opacityValue?: string }) =>
          opacityValue !== undefined
            ? `rgb(var(--app-tblue-rgb, 47 128 237) / ${opacityValue})`
            : "var(--app-tblue, #2F80ED)") as unknown as string,
        dblue: (({ opacityValue }: { opacityValue?: string }) =>
          opacityValue !== undefined
            ? `rgb(var(--app-dblue-rgb, 31 78 121) / ${opacityValue})`
            : "var(--app-dblue, #1F4E79)") as unknown as string,
        flat: (({ opacityValue }: { opacityValue?: string }) =>
          opacityValue !== undefined
            ? `rgb(var(--app-flat-rgb, 37 99 235) / ${opacityValue})`
            : "var(--app-flat, #2563eb)") as unknown as string,
        ebrown: '#8B6B4A',
        cream: 'var(--app-cream, #F8F7F2)',
        ink: 'var(--app-ink, #091428)',
        surface: 'var(--app-surface, #ffffff)',
        line: 'var(--app-line, #e7e2d4)',
        muted: 'var(--app-muted, #5c6570)',
        navy: 'var(--app-dblue, #1F4E79)',
        danger: '#9b2c2c',
        warmw: 'rgba(255,255,255,0.7)',
        // Thay thế toàn bộ viền/text Đen/Xám thô cứng thành Tông Xanh Than (Slate/Navy) mềm mại
        gray: {
          ...colors.slate,
          900: "#091428", // Deep Navy Blue (Thay thế đen tuyền)
          800: "#0f1f38",
        },
        green: {
          50: "color-mix(in srgb, var(--app-pgreen, #2E8B57) 8%, white)",
          100: "color-mix(in srgb, var(--app-pgreen, #2E8B57) 14%, white)",
          200: "#bbf7d0",
          300: "#86efac",
          400: "color-mix(in srgb, var(--app-pgreen, #2E8B57) 70%, white)",
          500: "var(--app-pgreen, #2E8B57)",
          600: "var(--app-pgreen, #2E8B57)",
          700: "var(--app-primary-hover, #1B5E3B)",
          800: "#166534",
          900: "#14532d",
        },
        emerald: {
          50: "color-mix(in srgb, var(--app-pgreen, #2E8B57) 8%, white)",
          100: "color-mix(in srgb, var(--app-pgreen, #2E8B57) 14%, white)",
          500: "var(--app-pgreen, #2E8B57)",
          600: "var(--app-pgreen, #2E8B57)",
          700: "var(--app-primary-hover, #1B5E3B)",
          800: "var(--app-primary-hover, #1B5E3B)",
        },
        blue: {
          50: "color-mix(in srgb, var(--app-pgreen, #2E8B57) 8%, white)",
          100: "color-mix(in srgb, var(--app-pgreen, #2E8B57) 14%, white)",
          400: "color-mix(in srgb, var(--app-pgreen, #2E8B57) 75%, white)",
          500: "var(--app-pgreen, #2E8B57)",
          600: "var(--app-pgreen, #2E8B57)",
          700: "var(--app-primary-hover, #1B5E3B)",
        },
        momo: "#a50064",
      },
      fontFamily: {
        display: [
          "var(--app-font-display)",
          "var(--font-playfair)",
          "Playfair Display",
          "Georgia",
          "serif",
        ],
        body: [
          "var(--app-font-body)",
          "var(--font-source-sans)",
          "Source Sans 3",
          "system-ui",
          "sans-serif",
        ],
        sans: [
          "var(--app-font-body)",
          "var(--font-source-sans)",
          "Source Sans 3",
          "system-ui",
          "sans-serif",
        ],
      },
      // Thang bo góc đọc từ token (globals.css + admin Design System → Bo góc).
      // Giữ nguyên tên class cũ để hơn 2.000 chỗ trong code tự đồng bộ theo,
      // không phải sửa từng component:  rounded/DEFAULT 4 · md 6 · lg 8 ·
      // xl 12 · 2xl 16 · 3xl 24 · 4xl 32 · 5xl 40 · 6xl 48 (mốc mặc định 8px).
      borderRadius: {
        'sm': 'calc(var(--radius-xs, 4px) / 2)',
        DEFAULT: 'var(--radius-xs, 4px)',
        'md': 'var(--radius-sm, 6px)',
        'lg': 'var(--radius-md, 8px)',
        'xl': 'var(--radius-lg, 12px)',
        '2xl': 'var(--radius-xl, 16px)',
        '3xl': 'var(--radius-2xl, 24px)',
        '4xl': 'var(--radius-3xl, 32px)',
        '5xl': 'var(--radius-4xl, 40px)',
        '6xl': 'var(--radius-5xl, 48px)',
        // Bo góc theo vai trò — dùng cho component mới
        'control': 'var(--radius-control, 12px)',
        'panel': 'var(--radius-panel, 24px)',
        'card': 'var(--radius-card, 16px)',
        'card-inner': 'var(--radius-card-inner, 4px)',
      },
      // Thang chữ fluid: co giãn liền mạch giữa mobile và desktop
      fontSize: {
        'fluid-xs': 'var(--fs-fluid-xs)',
        'fluid-sm': 'var(--fs-fluid-sm)',
        'fluid-base': 'var(--fs-fluid-base)',
        'fluid-lg': 'var(--fs-fluid-lg)',
        'fluid-xl': 'var(--fs-fluid-xl)',
        'fluid-2xl': 'var(--fs-fluid-2xl)',
        'fluid-3xl': 'var(--fs-fluid-3xl)',
        'fluid-4xl': 'var(--fs-fluid-4xl)',
        'fluid-5xl': 'var(--fs-fluid-5xl)',
      },
      // Khung trang dùng chung: max-w-page + page-gutter-x
      maxWidth: {
        'page': 'var(--page-max)',
        'page-wide': 'var(--page-max-wide)',
      },
      spacing: {
        'gutter': 'var(--page-gutter)',
        'gutter-sm': 'var(--page-gutter-sm)',
      },
      boxShadow: {
        'soft': '0 10px 40px -10px rgba(0, 0, 0, 0.05)',
        'premium': '0 20px 60px -15px rgba(37, 99, 235, 0.1)',
      },
      animation: {
        'fade-in-up': 'fadeInUp 0.6s ease-out forwards',
        'float': 'float 3s ease-in-out infinite',
      },
      keyframes: {
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        }
      }
    },
  },
  plugins: [require("@tailwindcss/typography")],
};
export default config;

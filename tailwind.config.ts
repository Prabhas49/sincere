import type { Config } from "tailwindcss";

export default {
    content: [
        "./pages/**/*.{js,ts,jsx,tsx,mdx}",
        "./components/**/*.{js,ts,jsx,tsx,mdx}",
        "./app/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            colors: {
                background: "var(--background)",
                foreground: "var(--foreground)",
            },
            fontFamily: {
                sans: ['var(--font-inter)', 'sans-serif'],
                serif: ['var(--font-playfair)', 'serif'],
                handwriting: ['var(--font-caveat)', 'cursive'],
                caveat: ['var(--font-caveat)', 'cursive'],
                quicksand: ['var(--font-quicksand)', 'sans-serif'],
                montserrat: ['var(--font-montserrat)', 'sans-serif'],
                sacramento: ['var(--font-sacramento)', 'cursive'],
            },
        },
    },
    plugins: [],
} satisfies Config;

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        fg: "var(--color-text)",
        "fg-muted": "var(--color-text-muted)",
        bg: "var(--color-bg)",
        "bg-alt": "var(--color-bg-alt)",
        brblue: "var(--color-accent)",
        brgray: "#E5E5E5",
        "accent-soft": "var(--color-accent-soft)",
        "theme-border": "var(--color-border)",
      },
      fontFamily: {
        Aeonik: ["Aeonik", "sans-serif"],
        AeonikMedium: ["AeonikMedium", "sans-serif"],
      },
    },
  },
  plugins: [],
};

import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: "#F7F2E8",
        "paper-deep": "#EDE5D3",
        ink: "#1F2923",
        "ink-soft": "#4F5B52",
        forest: "#1F5D46",
        "forest-deep": "#164534",
        sprout: "#3C7A5B",
        stamp: "#B8432F",
        gold: "#B58A3A",
        rule: "#D8CEB9",
      },
      fontFamily: {
        sans: [
          "Pretendard",
          "Apple SD Gothic Neo",
          "Noto Sans KR",
          "Noto Sans CJK KR",
          "Malgun Gothic",
          "system-ui",
          "sans-serif",
        ],
        serif: [
          "Nanum Myeongjo",
          "Noto Serif KR",
          "Noto Serif CJK KR",
          "AppleMyungjo",
          "Georgia",
          "serif",
        ],
      },
      boxShadow: {
        paper: "0 1px 0 rgba(31,41,35,0.06), 0 18px 40px -24px rgba(31,41,35,0.35)",
        sheet: "0 22px 60px -30px rgba(31,41,35,0.45)",
      },
      borderRadius: {
        sheet: "22px",
      },
    },
  },
  plugins: [],
};

export default config;

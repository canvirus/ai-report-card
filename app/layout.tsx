import type { Metadata, Viewport } from "next";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "AI 추천 성적표 — 우리 가게가 AI 6곳에서 추천받고 있나요?",
    template: "%s · AI 추천 성적표",
  },
  description:
    "상호명을 넣으면 GenRank.com API v2 데이터로 AI 6곳이 지난 4주 동안 우리 가게를 말했는지, 어느 AI가 침묵했는지, 실제 답변과 인용 출처는 무엇인지 30초 만에 보여 줍니다.",
  applicationName: "AI 추천 성적표",
  authors: [{ name: "AI 추천 성적표" }],
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "AI 추천 성적표",
    title: "AI 추천 성적표 — 우리 가게가 AI 6곳에서 추천받고 있나요?",
    description:
      "강남 치과 원장님이 환자의 한마디 뒤에 30초 만에 여는 AI 추천 노출 진단서. 데이터 출처: GenRank.com",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F7F2E8",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="min-h-screen antialiased">
        <a
          href="#main"
          className="sr-only z-50 rounded-lg bg-forest px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          본문으로 바로 가기
        </a>
        {children}
      </body>
    </html>
  );
}

export const metadata = {
  title: '도급 표준계약 합본 발행 — MVP',
  description: '메이커(결정론) + 해시 등재 검토면제. 외부 테스트베드(표준 문구·예시값만).',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}

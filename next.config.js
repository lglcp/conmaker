/** @type {import('next').NextConfig} */
const nextConfig = {
  // 메이커 엔진(maker.js 등)은 서버에서만 실행 — 번들 대상에서 제외하고 런타임 require
  serverExternalPackages: ['docx'],
};
module.exports = nextConfig;

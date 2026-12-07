// 보안 헤더 (OWASP A05 보안 설정): next.config.ts 가 모든 화면에 붙입니다.
// - CSP: 이 사이트 · API 서버 · 글꼴 CDN 말고는 스크립트 · 연결 · 글꼴을 받지 않음
// - frame-ancestors 'none' + X-Frame-Options: 다른 사이트가 우리 화면을 몰래 끼워 넣지 못하게(클릭재킹)
// - nosniff · Referrer-Policy · Permissions-Policy

const FONT_CDN = "https://cdn.jsdelivr.net"; // Pretendard 글꼴 (app/layout.tsx)

export type Header = { key: string; value: string };

/** API 주소에서 출처(https://host[:port])만 뽑습니다. 잘못된 주소면 빈 글. */
export function originOf(url: string): string {
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:" ? u.origin : "";
  } catch {
    return "";
  }
}

export function contentSecurityPolicy({ apiUrl, dev }: { apiUrl: string; dev: boolean }): string {
  const api = originOf(apiUrl);
  const directives = [
    "default-src 'self'",
    // Next.js 가 화면에 넣는 작은 인라인 스크립트 때문에 'unsafe-inline' 이 필요합니다. 개발 서버는 eval 도 씀.
    `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'unsafe-inline' ${FONT_CDN}`,
    `font-src 'self' data: ${FONT_CDN}`,
    "img-src 'self' data: blob:",
    `connect-src 'self'${api ? ` ${api}` : ""}${dev ? " ws: wss:" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];
  return directives.join("; ");
}

export function securityHeaders(opts: { apiUrl: string; dev: boolean }): Header[] {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(opts) },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  ];
}

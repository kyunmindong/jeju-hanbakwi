// DB · API 에서 온 주소를 링크로 쓸 때: http(s) 만 통과시킵니다 (OWASP A03 — javascript: · data: 링크 막기).
export function safeHref(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  try {
    const u = new URL(url.trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : undefined;
  } catch {
    return undefined;
  }
}

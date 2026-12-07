import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, originOf, securityHeaders } from "./securityHeaders";

describe("보안 헤더", () => {
  it("API 주소에서 출처만 뽑고, http(s) 가 아니면 비운다", () => {
    expect(originOf("https://jeju-gotgan-api.vercel.app/")).toBe("https://jeju-gotgan-api.vercel.app");
    expect(originOf("http://localhost:8000/x")).toBe("http://localhost:8000");
    expect(originOf("javascript:alert(1)")).toBe("");
    expect(originOf("없는 주소")).toBe("");
  });

  it("배포용 CSP: API 서버로만 연결, 다른 사이트에 끼워 넣기 금지, eval 없음", () => {
    const csp = contentSecurityPolicy({ apiUrl: "https://jeju-gotgan-api.vercel.app", dev: false });
    expect(csp).toContain("connect-src 'self' https://jeju-gotgan-api.vercel.app");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).not.toContain("ws:");
  });

  it("개발 서버는 eval · 웹소켓(화면 새로 고침)을 허용", () => {
    const csp = contentSecurityPolicy({ apiUrl: "https://jeju-gotgan-api.vercel.app", dev: true });
    expect(csp).toContain("'unsafe-eval'");
    expect(csp).toContain("ws:");
  });

  it("다섯 가지 헤더를 모두 붙인다", () => {
    const keys = securityHeaders({ apiUrl: "https://a.example", dev: false }).map((h) => h.key);
    expect(keys).toEqual(["Content-Security-Policy", "X-Frame-Options", "X-Content-Type-Options", "Referrer-Policy", "Permissions-Policy"]);
  });
});

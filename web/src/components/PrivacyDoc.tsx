// 서버가 준 개인정보 처리방침 · 동의서(한국어 원문)를 그립니다. "- " 로 시작하는 줄은 목록 한 칸입니다(docs/api.md).
import type { PrivacyPart } from "@/lib/api";

/** 이어진 "- " 줄을 하나의 목록으로 묶습니다. */
function groupLines(lines: string[]): (string | string[])[] {
  const out: (string | string[])[] = [];
  for (const line of lines) {
    if (line.startsWith("- ")) {
      const last = out[out.length - 1];
      if (Array.isArray(last)) last.push(line.slice(2));
      else out.push([line.slice(2)]);
    } else out.push(line);
  }
  return out;
}

export function PrivacyDoc({ part, showTitle = true }: { part: PrivacyPart; showTitle?: boolean }) {
  return (
    // 원문이 한국어라 언어와 상관없이 lang="ko" 로 둡니다(읽기 프로그램 · 줄바꿈이 한국어 규칙을 따르게).
    <div lang="ko" className="space-y-4 break-keep text-sm leading-relaxed">
      {showTitle && <h2 className="font-serif text-xl">{part.title}</h2>}
      {part.sections.map((section) => (
        <section key={section.heading} className="space-y-1.5">
          <h3 className="font-semibold">{section.heading}</h3>
          {groupLines(section.lines).map((item, i) =>
            Array.isArray(item) ? (
              <ul key={i} className="list-disc space-y-1 pl-5">
                {item.map((li) => (
                  <li key={li}>{li}</li>
                ))}
              </ul>
            ) : (
              <p key={i}>{item}</p>
            ),
          )}
        </section>
      ))}
    </div>
  );
}

// 첫 화면: 인사말 + 소개 글 → 지도로 보는 특산물 → 이달의 제철 → 모든 특산물 → 만날 수 있는 곳
import { SpecialtyExplorer } from "@/components/SpecialtyExplorer";
import { BRAND } from "@/lib/brand";

export default function HomePage() {
  return (
    <div className="space-y-20">
      <section className="space-y-6">
        <p className="text-xs uppercase tracking-widest text-muted">{BRAND.eyebrow}</p>
        <h1 className="max-w-4xl font-serif text-4xl leading-snug md:text-6xl md:leading-tight">{BRAND.greeting}</h1>
        <p className="max-w-2xl text-lg leading-relaxed text-muted">{BRAND.lead}</p>
        <a href="#map" className="inline-block border-b border-ink pb-0.5 text-sm hover:border-primary hover:text-primary">
          지도 보기
        </a>
      </section>
      <SpecialtyExplorer />
    </div>
  );
}

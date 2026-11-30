// 사진이 없을 때 쓰는 대체 그림: 분류별 색 바탕 + 가운데 아이콘.
// 남의 사진을 쓰지 않으려고 직접 그린 그림만 씁니다.
import { Beef, Carrot, Citrus, Cookie, Fish, Leaf, Sprout, Wheat, type LucideIcon } from "lucide-react";
import type { Category } from "@/lib/specialties";

const ART: Record<Category, { bg: string; Icon: LucideIcon }> = {
  과일: { bg: "bg-cat-fruit", Icon: Citrus },
  채소: { bg: "bg-cat-veg", Icon: Carrot },
  곡물: { bg: "bg-cat-made", Icon: Wheat },
  수산물: { bg: "bg-cat-sea", Icon: Fish },
  축산물: { bg: "bg-cat-meat", Icon: Beef },
  임산물: { bg: "bg-cat-forest", Icon: Sprout },
  차: { bg: "bg-cat-veg", Icon: Leaf },
  "전통 음식": { bg: "bg-cat-made", Icon: Cookie },
};

export function ProductArt({ category, className = "" }: { category: Category; className?: string }) {
  const { bg, Icon } = ART[category];
  return (
    <div className={`flex items-center justify-center rounded-card ${bg} ${className}`} aria-hidden="true">
      <Icon size={32} strokeWidth={1.2} className="text-ink/60" />
    </div>
  );
}

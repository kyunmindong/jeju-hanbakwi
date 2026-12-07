// 특산품 카드의 사진. 사진이 없거나 불러오지 못하면 분류 그림(ProductArt)으로 대신해 카드가 비지 않게 합니다.
// CC BY · CC BY-SA 사진은 저작자와 라이선스를 보여 줘야 쓸 수 있어, 사진 아래에 출처 줄을 꼭 붙입니다.
"use client";

import Image from "next/image";
import { useState } from "react";
import { ProductArt } from "./ProductArt";
import { PRODUCT_PHOTOS } from "@/lib/photos";
import type { Category } from "@/lib/specialties";
import { useLang } from "@/hooks/useLang";
import { authorName, licenseName } from "@/lib/i18n";

export function ProductPhoto({ productId, category }: { productId: string; category: Category }) {
  const photo = PRODUCT_PHOTOS[productId];
  const { lang, t } = useLang();
  const [failed, setFailed] = useState(false);

  if (!photo || failed) return <ProductArt category={category} className="aspect-[4/3]" />;

  return (
    <figure className="space-y-1.5">
      <div className="relative aspect-[4/3] overflow-hidden rounded-card bg-surface">
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-700 hover:scale-[1.03]"
          onError={() => setFailed(true)}
        />
      </div>
      <figcaption className="text-[11px] text-muted">
        {t.photo.by}: {authorName(photo.author, lang)} ·{" "}
        <a href={photo.page} target="_blank" rel="noopener noreferrer" className="underline hover:text-primary">
          {licenseName(photo.license, lang)}
        </a>{" "}
        · {t.photo.commons}
      </figcaption>
    </figure>
  );
}

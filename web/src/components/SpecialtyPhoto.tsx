// 특산물 사진 + 맛·느낌 낱말. 사진을 보며 "고소함", "신선함" 같은 특징을 함께 느끼도록 겹쳐 보여 줍니다.
// 사진이 없거나 불러오지 못하면 분류 그림(ProductArt)으로 대신해 화면이 비지 않게 합니다.
"use client";

import Image from "next/image";
import { useState } from "react";
import { ProductArt } from "./ProductArt";
import { SPECIALTY_PHOTOS } from "@/lib/photos";
import type { Specialty } from "@/lib/specialties";
import { useLang } from "@/hooks/useLang";
import { authorName, licenseName } from "@/lib/i18n";

export function SpecialtyPhoto({ specialty }: { specialty: Specialty }) {
  const photo = SPECIALTY_PHOTOS[specialty.id];
  const { lang, t } = useLang();
  const [failed, setFailed] = useState(false);

  return (
    <figure className="space-y-2">
      <div className="relative aspect-[16/9] overflow-hidden rounded-card md:aspect-[21/9]">
        {photo && !failed ? (
          <Image
            key={photo.src}
            src={photo.src}
            alt={photo.alt}
            fill
            sizes="(min-width: 1152px) 1152px, 100vw"
            className="animate-photo-in object-cover"
            onError={() => setFailed(true)}
          />
        ) : (
          <ProductArt category={specialty.category} className="h-full w-full" />
        )}
        {/* 아래쪽을 어둡게 해 흰 글씨가 어떤 사진 위에서도 읽히게 합니다 */}
        <div className="absolute inset-0 bg-gradient-to-t from-basalt/75 via-basalt/10 to-transparent" aria-hidden="true" />
        <ul className="absolute bottom-4 left-4 right-4 flex flex-wrap gap-x-5 gap-y-1 md:bottom-6 md:left-8" aria-label={t.detail.feelAria}>
          {specialty.feel.map((word) => (
            <li key={word} className="font-serif text-2xl text-surface md:text-4xl">
              {word}
            </li>
          ))}
        </ul>
      </div>
      {photo && !failed && (
        <figcaption className="text-[11px] text-muted">
          {t.photo.by}: {authorName(photo.author, lang)} ·{" "}
          <a href={photo.page} target="_blank" rel="noopener noreferrer" className="underline hover:text-primary">
            {licenseName(photo.license, lang)}
          </a>{" "}
          · {t.photo.commons}
        </figcaption>
      )}
    </figure>
  );
}

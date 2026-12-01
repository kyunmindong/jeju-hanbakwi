// 번역할 한국어 원문을 specialties.ts · places.ts 에서 뽑아 src/lib/content/ko.json 으로 씁니다.
// 영어·일본어·중국어 번역 파일(en.json 등)은 이 파일과 똑같은 모양(같은 id, 같은 배열 길이)이어야 합니다.
// 실행: web 폴더에서  node scripts/extract-content-ko.mjs
import { writeFileSync } from "node:fs";
import { REGIONS } from "../src/lib/specialties.ts";
import { PLACES } from "../src/lib/places.ts";

const content = {
  regions: Object.fromEntries(REGIONS.map((r) => [r.id, { name: r.name, city: r.city, summary: r.summary }])),
  specialties: Object.fromEntries(
    REGIONS.flatMap((r) => r.specialties).map((s) => [
      s.id,
      {
        name: s.name,
        feel: s.feel,
        story: s.story,
        history: s.history,
        nutrients: s.nutrients,
        products: Object.fromEntries(
          s.products.map((p) => [p.id, { name: p.name, description: p.description, history: p.history, nutrients: p.nutrients }]),
        ),
        experiences: s.experiences.map((e) => ({ name: e.name, duration: e.duration, description: e.description })),
      },
    ]),
  ),
  places: Object.fromEntries(PLACES.map((p) => [p.id, { name: p.name, area: p.area, description: p.description }])),
};
writeFileSync(new URL("../src/lib/content/ko.json", import.meta.url), JSON.stringify(content, null, 2) + "\n");
console.log("regions", Object.keys(content.regions).length, "specialties", Object.keys(content.specialties).length, "places", Object.keys(content.places).length);

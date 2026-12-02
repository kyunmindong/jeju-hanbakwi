// 번역할 한국어 원문을 specialties.ts · places.ts 에서 뽑아 src/lib/content/ko.json 으로 씁니다.
// 영어·일본어·중국어 번역 파일(en.json 등)은 이 파일과 똑같은 모양(같은 id, 같은 배열 길이)이어야 합니다.
// 실행: web 폴더에서  node scripts/extract-content-ko.mjs
import { writeFileSync } from "node:fs";
import { REGIONS } from "../src/lib/specialties.ts";
import { PLACES } from "../src/lib/places.ts";
import { EVENTS } from "../src/lib/events.ts";

const content = {
  // 까닭(environment)은 factor 값을 빼고 설명 글만 같은 차례로 번역합니다.
  regions: Object.fromEntries(
    REGIONS.map((r) => [
      r.id,
      {
        name: r.name,
        city: r.city,
        summary: r.summary,
        environment: r.environment.map((e) => ({ text: e.text })),
        stories: r.stories.map((s) => ({ title: s.title, text: s.text })),
      },
    ]),
  ),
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
  places: Object.fromEntries(
    PLACES.map((p) => [
      p.id,
      // 빈 글은 번역할 것이 없어 칸째 뺍니다(번역 파일에 빈 글이 생기지 않게).
      { name: p.name, area: p.area, description: p.description, how_to_get: p.access.howToGet, ...(p.access.walkTip && { walk_tip: p.access.walkTip }) },
    ]),
  ),
  events: Object.fromEntries(
    EVENTS.map((e) => [
      e.id,
      { name: e.name, venue: e.venue, summary: e.summary, ...(e.experience && { experience: e.experience }), schedule: e.schedule },
    ]),
  ),
};
writeFileSync(new URL("../src/lib/content/ko.json", import.meta.url), JSON.stringify(content, null, 2) + "\n");
console.log("regions", Object.keys(content.regions).length, "specialties", Object.keys(content.specialties).length, "places", Object.keys(content.places).length, "events", Object.keys(content.events).length);

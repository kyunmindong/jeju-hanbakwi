// 화면에서 쓰던 임시 데이터(lib/specialties.ts · places.ts · publicData.ts)를
// DB 에 넣는 SQL 파일(supabase/seed_gotgan.sql)로 바꿉니다.
// 손으로 옮겨 적다 틀리지 않도록, 데이터는 한 곳(.ts)에서만 고치고 이 스크립트로 다시 만듭니다.
// 실행 (web 폴더에서): node scripts/build-seed-sql.mjs      ※ Node 23.6 이상 (.ts 를 바로 읽음)
import { existsSync, readFileSync, writeFileSync } from "node:fs";

import { REGIONS } from "../src/lib/specialties.ts";
import { PLACES } from "../src/lib/places.ts";
import { EVENTS } from "../src/lib/events.ts";
import { CITRUS_BY_REGION, FACILITIES_BY_REGION } from "../src/lib/publicData.ts";

// SQL 글자: 작은따옴표는 두 번 적어야 글자로 들어갑니다. (예: 'it''s')
const text = (value) => (value == null ? "null" : `'${String(value).replaceAll("'", "''")}'`);
const num = (value) => (value == null ? "null" : String(value));
const textArray = (list) => `array[${list.map(text).join(",")}]::text[]`;
const bool = (value) => (value ? "true" : "false");
const date = (value) => (value == null ? "null" : `${text(value)}::date`);
const intArray = (list) => (list == null ? "null" : `array[${list.join(",")}]::int[]`);
const json = (value) => `${text(JSON.stringify(value))}::jsonb`;

// 같은 id 를 다시 넣으면 덮어씁니다. => 이 SQL 은 여러 번 실행해도 안전합니다.
// 번역(src/lib/content/{en,ja,zh}.json)을 줄마다 {"en": {...}, "ja": {...}} 로 모아 translations 칸에 넣습니다.
// 번역 파일 모양은 extract-content-ko.mjs 가 만든 ko.json 과 같습니다. 없는 언어는 건너뜁니다.
const LANGS = ["en", "ja", "zh"];
const content = Object.fromEntries(
  LANGS.map((lang) => [lang, new URL(`../src/lib/content/${lang}.json`, import.meta.url)])
    .filter(([, url]) => existsSync(url))
    .map(([lang, url]) => [lang, JSON.parse(readFileSync(url, "utf8"))]),
);
const translations = (group, id) =>
  Object.fromEntries(Object.entries(content).flatMap(([lang, c]) => (c[group]?.[id] ? [[lang, c[group][id]]] : [])));

function upsert(table, columns, rows) {
  const updates = columns.filter((c) => c !== "id").map((c) => `${c} = excluded.${c}`);
  return [
    `insert into public.${table} (${columns.join(", ")}) values`,
    rows.map((r) => `  (${r.join(", ")})`).join(",\n"),
    `on conflict (id) do update set ${updates.join(", ")};`,
  ].join("\n");
}

const regionRows = REGIONS.map((r, i) => [
  text(r.id), num(i + 1), text(r.name), text(r.city), text(r.summary), intArray(r.angles),
  num(CITRUS_BY_REGION[r.id]?.tons), num(CITRUS_BY_REGION[r.id]?.farms), num(FACILITIES_BY_REGION[r.id]),
  json(r.environment), json(r.stories), json(translations("regions", r.id)),
]);

const specialtyRows = REGIONS.flatMap((r) => r.specialties).map((s, i) => [
  text(s.id), text(REGIONS.find((r) => r.specialties.includes(s)).id), num(i + 1), text(s.name), text(s.category),
  textArray(s.feel), intArray(s.seasonMonths), text(s.story), text(s.history),
  json(s.nutrients), json(s.products), json(s.experiences), json(translations("specialties", s.id)),
]);

const placeRows = PLACES.map((p, i) => [
  text(p.id), num(i + 1), text(p.name), text(p.kind), text(p.area), text(p.description),
  textArray(p.specialtyIds), num(p.at[0]), num(p.at[1]),
  textArray(p.access.modes), bool(p.access.carFree), text(p.access.howToGet), text(p.access.walkTip),
  textArray(p.access.olle), intArray(p.access.marketDays), text(p.mapUrl), json(translations("places", p.id)),
]);

const eventRows = EVENTS.map((e, i) => [
  text(e.id), num(i + 1), text(e.name), intArray(e.months), text(e.regionId), text(e.placeId), text(e.venue),
  text(e.summary), textArray(e.specialtyIds), bool(e.hasExperience), text(e.experience), text(e.schedule),
  date(e.lastStart), date(e.lastEnd), text(e.officialUrl), text(e.sourceUrl), date(e.checkedOn),
  json(translations("events", e.id)),
]);

const sql = `-- seed_gotgan.sql — 제주 곳간 데이터 (자동으로 만든 파일, 고치지 마세요)
-- 만드는 법: web 폴더에서 node scripts/build-seed-sql.mjs
-- 넣는 법: Supabase SQL Editor 에서 003_gotgan.sql · 004_gotgan_i18n.sql · 005_gotgan_travel.sql 다음에 실행합니다. (여러 번 실행해도 안전)
-- 지역 ${regionRows.length}곳 · 특산물 ${specialtyRows.length}가지 · 만나는 곳 ${placeRows.length}곳 · 축제 ${eventRows.length}개 · 번역: ${Object.keys(content).join(", ") || "없음"}

${upsert("regions", ["id", "sort_order", "name", "city", "summary", "angles", "citrus_tons", "citrus_farms", "facilities", "environment", "stories", "translations"], regionRows)}

${upsert("specialties", ["id", "region_id", "sort_order", "name", "category", "feel", "season_months", "story", "history", "nutrients", "products", "experiences", "translations"], specialtyRows)}

${upsert("places", ["id", "sort_order", "name", "kind", "area", "description", "specialty_ids", "map_angle", "map_distance", "modes", "car_free", "how_to_get", "walk_tip", "olle", "market_days", "map_url", "translations"], placeRows)}

${upsert("events", ["id", "sort_order", "name", "months", "region_id", "place_id", "venue", "summary", "specialty_ids", "has_experience", "experience", "schedule", "last_start", "last_end", "official_url", "source_url", "checked_on", "translations"], eventRows)}
`;

const out = new URL("../../supabase/seed_gotgan.sql", import.meta.url);
writeFileSync(out, sql);
console.log(`만들었습니다: supabase/seed_gotgan.sql (지역 ${regionRows.length} · 특산물 ${specialtyRows.length} · 만나는 곳 ${placeRows.length} · 축제 ${eventRows.length})`);

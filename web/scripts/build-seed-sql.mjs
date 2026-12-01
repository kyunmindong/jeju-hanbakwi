// 화면에서 쓰던 임시 데이터(lib/specialties.ts · places.ts · publicData.ts)를
// DB 에 넣는 SQL 파일(supabase/seed_gotgan.sql)로 바꿉니다.
// 손으로 옮겨 적다 틀리지 않도록, 데이터는 한 곳(.ts)에서만 고치고 이 스크립트로 다시 만듭니다.
// 실행 (web 폴더에서): node scripts/build-seed-sql.mjs      ※ Node 23.6 이상 (.ts 를 바로 읽음)
import { writeFileSync } from "node:fs";

import { REGIONS } from "../src/lib/specialties.ts";
import { PLACES } from "../src/lib/places.ts";
import { CITRUS_BY_REGION, FACILITIES_BY_REGION } from "../src/lib/publicData.ts";

// SQL 글자: 작은따옴표는 두 번 적어야 글자로 들어갑니다. (예: 'it''s')
const text = (value) => (value == null ? "null" : `'${String(value).replaceAll("'", "''")}'`);
const num = (value) => (value == null ? "null" : String(value));
const textArray = (list) => `array[${list.map(text).join(",")}]::text[]`;
const intArray = (list) => (list == null ? "null" : `array[${list.join(",")}]::int[]`);
const json = (value) => `${text(JSON.stringify(value))}::jsonb`;

// 같은 id 를 다시 넣으면 덮어씁니다. => 이 SQL 은 여러 번 실행해도 안전합니다.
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
]);

const specialtyRows = REGIONS.flatMap((r) => r.specialties).map((s, i) => [
  text(s.id), text(REGIONS.find((r) => r.specialties.includes(s)).id), num(i + 1), text(s.name), text(s.category),
  textArray(s.feel), intArray(s.seasonMonths), text(s.story), text(s.history),
  json(s.nutrients), json(s.products), json(s.experiences),
]);

const placeRows = PLACES.map((p, i) => [
  text(p.id), num(i + 1), text(p.name), text(p.kind), text(p.area), text(p.description),
  textArray(p.specialtyIds), num(p.at[0]), num(p.at[1]),
]);

const sql = `-- seed_gotgan.sql — 제주 곳간 데이터 (자동으로 만든 파일, 고치지 마세요)
-- 만드는 법: web 폴더에서 node scripts/build-seed-sql.mjs
-- 넣는 법: Supabase SQL Editor 에서 003_gotgan.sql 다음에 실행합니다. (여러 번 실행해도 안전)
-- 지역 ${regionRows.length}곳 · 특산물 ${specialtyRows.length}가지 · 만나는 곳 ${placeRows.length}곳

${upsert("regions", ["id", "sort_order", "name", "city", "summary", "angles", "citrus_tons", "citrus_farms", "facilities"], regionRows)}

${upsert("specialties", ["id", "region_id", "sort_order", "name", "category", "feel", "season_months", "story", "history", "nutrients", "products", "experiences"], specialtyRows)}

${upsert("places", ["id", "sort_order", "name", "kind", "area", "description", "specialty_ids", "map_angle", "map_distance"], placeRows)}
`;

const out = new URL("../../supabase/seed_gotgan.sql", import.meta.url);
writeFileSync(out, sql);
console.log(`만들었습니다: supabase/seed_gotgan.sql (지역 ${regionRows.length} · 특산물 ${specialtyRows.length} · 만나는 곳 ${placeRows.length})`);

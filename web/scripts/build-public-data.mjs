// 공공데이터포털에서 받은 CSV 를 지역(10곳)별 숫자로 줄여 src/lib/publicData.ts 를 만듭니다.
// 원본 CSV 는 data/public/ 에 그대로 두어, 숫자가 어디서 왔는지 누구나 다시 계산해 볼 수 있게 했습니다.
// 실행: node scripts/build-public-data.mjs
import { readFileSync, writeFileSync } from "node:fs";

// 따옴표 안의 쉼표("가공공장 165㎡, 장비 4종")를 칸 나눔으로 보지 않는 아주 작은 CSV 읽기
function parseCsv(text) {
  const rows = [];
  for (const line of text.replace(/^﻿/, "").split(/\r?\n/)) {
    if (!line.trim()) continue;
    const cells = [];
    let cur = "";
    let quoted = false;
    for (const ch of line) {
      if (ch === '"') quoted = !quoted;
      else if (ch === "," && !quoted) {
        cells.push(cur.trim());
        cur = "";
      } else cur += ch;
    }
    cells.push(cur.trim());
    rows.push(cells);
  }
  return rows;
}

// 읍·면·동 이름 → 이 사이트의 지역 id. 목록에 없는 동은 시 이름으로 나눕니다.
const TOWN_TO_REGION = {
  조천읍: "gujwa",
  구좌읍: "gujwa",
  성산읍: "seongsan",
  우도면: "seongsan",
  표선면: "pyoseon",
  남원읍: "namwon",
  안덕면: "andeok",
  대정읍: "daejeong",
  애월읍: "west",
  한림읍: "west",
  한경면: "west",
};
function regionOf(city, town) {
  if (TOWN_TO_REGION[town]) return TOWN_TO_REGION[town];
  if (town.endsWith("동")) return city === "서귀포시" ? "seogwipo" : "jeju-city";
  return null; // 추자면 등 지도에 없는 곳
}

// 1) 서귀포시 감귤 생산 정보: 가장 최근 해의 지역별 생산량(톤)과 농가 수
const citrusRows = parseCsv(readFileSync("data/public/citrus-production.csv", "utf8")).slice(1);
const citrusYear = Math.max(...citrusRows.map((r) => Number(r[0])));
const citrus = {};
for (const [year, town, kind, ...values] of citrusRows) {
  if (Number(year) !== citrusYear) continue;
  const region = regionOf("서귀포시", town);
  if (!region) continue;
  const sum = values.slice(0, 7).reduce((a, v) => a + Number(v || 0), 0);
  citrus[region] ??= { tons: 0, farms: 0 };
  if (kind === "생산량") citrus[region].tons += sum;
  if (kind === "농가수") citrus[region].farms += sum; // 품종별 농가 수를 더한 값이라 한 농가가 겹칠 수 있어요
}
for (const v of Object.values(citrus)) v.tons = Math.round(v.tons);

// 2) 제주 권역별 농산물 가공시설 현황: 지역별 가공시설 수
const facilityRows = parseCsv(readFileSync("data/public/processing-facilities.csv", "utf8")).slice(1);
const facilities = {};
for (const row of facilityRows) {
  const [, city, town] = (row[3] || "").split(/\s+/); // "제주특별자치도 제주시 조천읍 신촌리"
  const region = regionOf(city, town);
  if (!region) continue;
  facilities[region] = (facilities[region] ?? 0) + 1;
}

const out = `// 자동으로 만든 파일입니다. 고치지 말고 scripts/build-public-data.mjs 를 다시 실행하세요.
// 출처: 공공데이터포털(data.go.kr), 이용허락범위 제한 없음
//  - 제주특별자치도 서귀포시_감귤 생산 정보_20240513 (https://www.data.go.kr/data/15048184/fileData.do)
//  - 제주특별자치도_권역별 농산물가공시설 현황_20221103 (https://www.data.go.kr/data/15110831/fileData.do)

export const PUBLIC_SOURCES = [
  { name: "서귀포시 감귤 생산 정보", date: "2024-05-13", url: "https://www.data.go.kr/data/15048184/fileData.do" },
  { name: "제주 권역별 농산물가공시설 현황", date: "2022-11-03", url: "https://www.data.go.kr/data/15110831/fileData.do" },
];

/** 서귀포시 지역별 감귤 생산량(톤)과 농가 수 — ${citrusYear}년. 제주시 지역은 이 자료에 없어요. */
export const CITRUS_YEAR = ${citrusYear};
export const CITRUS_BY_REGION: Record<string, { tons: number; farms: number }> = ${JSON.stringify(citrus, null, 2)};

/** 지역별 농산물 가공시설 수 (특산물을 특산품으로 만드는 곳) */
export const FACILITIES_BY_REGION: Record<string, number> = ${JSON.stringify(facilities, null, 2)};
`;
writeFileSync("src/lib/publicData.ts", out);
console.log("감귤", citrusYear, citrus, "\n가공시설", facilities);

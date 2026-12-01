// 자동으로 만든 파일입니다. 고치지 말고 scripts/build-public-data.mjs 를 다시 실행하세요.
// 출처: 공공데이터포털(data.go.kr), 이용허락범위 제한 없음
//  - 제주특별자치도 서귀포시_감귤 생산 정보_20240513 (https://www.data.go.kr/data/15048184/fileData.do)
//  - 제주특별자치도_권역별 농산물가공시설 현황_20221103 (https://www.data.go.kr/data/15110831/fileData.do)

export const PUBLIC_SOURCES = [
  { name: "서귀포시 감귤 생산 정보", date: "2024-05-13", url: "https://www.data.go.kr/data/15048184/fileData.do" },
  { name: "제주 권역별 농산물가공시설 현황", date: "2022-11-03", url: "https://www.data.go.kr/data/15110831/fileData.do" },
];

/** 서귀포시 지역별 감귤 생산량(톤)과 농가 수 — 2022년. 제주시 지역은 이 자료에 없어요. */
export const CITRUS_YEAR = 2022;
export const CITRUS_BY_REGION: Record<string, { tons: number; farms: number }> = {
  "daejeong": {
    "tons": 26663,
    "farms": 1205
  },
  "namwon": {
    "tons": 127474,
    "farms": 6010
  },
  "seongsan": {
    "tons": 30783,
    "farms": 1601
  },
  "andeok": {
    "tons": 32234,
    "farms": 1590
  },
  "pyoseon": {
    "tons": 47008,
    "farms": 1948
  },
  "seogwipo": {
    "tons": 140072,
    "farms": 8184
  }
};

/** 지역별 농산물 가공시설 수 (특산물을 특산품으로 만드는 곳) */
export const FACILITIES_BY_REGION: Record<string, number> = {
  "gujwa": 70,
  "andeok": 3,
  "namwon": 14,
  "pyoseon": 4,
  "seongsan": 6,
  "west": 52,
  "daejeong": 19,
  "jeju-city": 64,
  "seogwipo": 9
};

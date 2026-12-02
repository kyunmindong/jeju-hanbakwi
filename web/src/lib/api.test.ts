import { describe, expect, it } from "vitest";
import { toPlace, toPublicNumbers, toRegion, type ApiPlace, type ApiRegion } from "./api";

// docs/api.md 의 예시와 같은 모양으로 서버 응답을 흉내 냅니다.
const apiRegion: ApiRegion = {
  id: "namwon",
  name: "남원·표선",
  city: "서귀포시",
  summary: "귤밭이 많은 곳",
  angles: [60, 110],
  citrus_tons: 127474,
  citrus_farms: 6010,
  facilities: 14,
  specialties: [
    {
      id: "tangerine",
      name: "노지 감귤",
      category: "과일",
      feel: ["새콤달콤"],
      season_months: [11, 12, 1],
      story: "한 줄 소개",
      history: "역사",
      nutrients: [{ name: "비타민 C", effect: "피로 회복" }],
      products: [],
      experiences: [{ name: "귤 따기", price: 10000, duration: "1시간", description: "" }],
    },
  ],
};

const hallasan: ApiRegion = { ...apiRegion, id: "hallasan", angles: null, citrus_tons: null, citrus_farms: null, facilities: null, specialties: [] };

describe("서버 응답 → 화면 모양", () => {
  it("지역: snake_case 를 camelCase 로 바꾸고 특산물을 함께 바꾼다", () => {
    const r = toRegion(apiRegion);
    expect(r.angles).toEqual([60, 110]);
    expect(r.specialties[0].seasonMonths).toEqual([11, 12, 1]);
    expect(r.specialties[0].experiences[0].price).toBe(10000);
    expect("season_months" in r.specialties[0]).toBe(false);
  });

  it("각도가 없는 지역(한라산)은 null 그대로", () => {
    expect(toRegion(hallasan).angles).toBeNull();
  });

  it("장소: specialty_ids → specialtyIds, at 은 [각도, 거리]", () => {
    const p: ApiPlace = { id: "osulloc", name: "오설록", kind: "카페", area: "안덕면", description: "", specialty_ids: ["green-tea"], at: [200, 0.5] };
    expect(toPlace(p)).toMatchObject({ specialtyIds: ["green-tea"], at: [200, 0.5], kind: "카페" });
  });

  it("장소: 카카오맵 링크는 그대로, 옛 서버처럼 없으면 \"\" (버튼을 숨김)", () => {
    const p: ApiPlace = { id: "osulloc", name: "오설록", kind: "카페", area: "", description: "", specialty_ids: [], at: [0, 0] };
    expect(toPlace(p).mapUrl).toBe("");
    const url = "https://map.kakao.com/link/search/%EC%98%A4%EC%84%A4%EB%A1%9D";
    expect(toPlace({ ...p, map_url: url }).mapUrl).toBe(url);
  });

  it("공공데이터 숫자는 값이 있는 지역만 표로 모은다", () => {
    const n = toPublicNumbers([apiRegion, hallasan]);
    expect(n.citrus).toEqual({ namwon: { tons: 127474, farms: 6010 } });
    expect(n.facilities).toEqual({ namwon: 14 });
  });
});

"use client";

// 특산물 안내 화면의 상태: 고른 지역 · 고른 특산물 · 고른 장소 · 장소 종류 거르기.
// 지도·목록·상세가 같은 선택을 함께 보도록 한 곳에 모읍니다.
import { useState } from "react";
import { findPlace, findRegion, findSpecialty, placesFor, placesForRegion, regionFacts } from "@/lib/guide";
import { PLACES, type PlaceKind } from "@/lib/places";
import { CITRUS_BY_REGION, CITRUS_YEAR, FACILITIES_BY_REGION } from "@/lib/publicData";
import { REGIONS } from "@/lib/specialties";

export function useGuide() {
  const [regionId, setRegionId] = useState<string | null>(null);
  const [specialtyId, setSpecialtyId] = useState<string | null>(null);
  const [placeId, setPlaceId] = useState<string | null>(null);
  const [kind, setKind] = useState<PlaceKind | null>(null);

  const region = findRegion(REGIONS, regionId);
  const specialty = specialtyId ? (findSpecialty(REGIONS, specialtyId)?.specialty ?? null) : null;

  // 지도에서 크게 보여 줄 장소: 특산물을 골랐으면 그 특산물의 장소, 지역만 골랐으면 그 지역의 장소
  const highlighted = specialty ? placesFor(PLACES, specialty.id) : region ? placesForRegion(PLACES, region) : [];

  return {
    regions: REGIONS,
    places: PLACES,
    region,
    specialty,
    place: findPlace(PLACES, placeId),
    highlightedPlaceIds: highlighted.map((p) => p.id),
    /** 고른 지역을 공공데이터 숫자로 (감귤 생산량 · 가공시설 수) */
    regionFacts: region ? regionFacts(region.id, CITRUS_BY_REGION, CITRUS_YEAR, FACILITIES_BY_REGION) : [],
    kind,

    /** 지역을 고르면 앞서 고른 특산물은 닫습니다(다른 지역 것이 남아 있지 않게). 같은 지역을 다시 누르면 선택 해제. */
    selectRegion(id: string) {
      setRegionId((current) => (current === id ? null : id));
      setSpecialtyId(null);
      setPlaceId(null);
    },
    /** 특산물을 고르면 그 지역도 함께 골라 지도에 표시합니다. */
    selectSpecialty(id: string) {
      const hit = findSpecialty(REGIONS, id);
      if (!hit) return;
      setRegionId(hit.region.id);
      setSpecialtyId(id);
      setPlaceId(null);
    },
    closeSpecialty() {
      setSpecialtyId(null);
    },
    /** 같은 장소를 다시 누르면 닫습니다. */
    selectPlace(id: string) {
      setPlaceId((current) => (current === id ? null : id));
    },
    closePlace() {
      setPlaceId(null);
    },
    setKind,
  };
}

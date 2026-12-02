"use client";

// 특산물 안내 화면의 상태: 서버에서 받은 데이터 + 고른 지역 · 고른 특산물 · 고른 장소 · 장소 종류 거르기 · 차 없이 거르기.
// 지도·목록·상세가 같은 선택을 함께 보도록 한 곳에 모읍니다.
import { useEffect, useState } from "react";
import { fetchGuideData, type GuideData } from "@/lib/api";
import { findPlace, findRegion, findSpecialty, placesFor, placesForRegion, regionFacts } from "@/lib/guide";
import { MESSAGES, type Lang } from "@/lib/i18n";
import type { PlaceKind } from "@/lib/places";
import { CITRUS_YEAR } from "@/lib/publicData";

export type LoadStatus = "loading" | "error" | "ready";

const EMPTY: GuideData = { regions: [], places: [], citrus: {}, facilities: {} };

/** lang 이 바뀌면 그 언어로 다시 불러옵니다. 고른 지역·특산물은 id 로 기억하므로 언어를 바꿔도 그대로 남습니다. */
export function useGuide(lang: Lang = "ko") {
  const [data, setData] = useState<GuideData>(EMPTY);
  const [status, setStatus] = useState<LoadStatus>("loading");
  // "다시 시도"를 누를 때마다 1 씩 올려, 아래 불러오기를 다시 돌립니다.
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // 화면을 떠난 뒤 늦게 온 응답으로 상태를 바꾸지 않게 막습니다.
    let alive = true;
    fetchGuideData(lang)
      .then((d) => {
        if (!alive) return;
        setData(d);
        setStatus("ready");
      })
      .catch(() => {
        // 서버가 꺼져 있어도 화면은 죽지 않고 "다시 시도"를 보여 줍니다.
        if (alive) setStatus("error");
      });
    return () => {
      alive = false;
    };
  }, [attempt, lang]);

  const { regions, places } = data;
  const [regionId, setRegionId] = useState<string | null>(null);
  const [specialtyId, setSpecialtyId] = useState<string | null>(null);
  const [placeId, setPlaceId] = useState<string | null>(null);
  const [kind, setKind] = useState<PlaceKind | null>(null);
  const [carFreeOnly, setCarFreeOnly] = useState(false);

  const region = findRegion(regions, regionId);
  const specialty = specialtyId ? (findSpecialty(regions, specialtyId)?.specialty ?? null) : null;

  // 지도에서 크게 보여 줄 장소: 특산물을 골랐으면 그 특산물의 장소, 지역만 골랐으면 그 지역의 장소
  const highlighted = specialty ? placesFor(places, specialty.id) : region ? placesForRegion(places, region) : [];

  return {
    status,
    /** 불러오기에 실패했을 때 다시 부릅니다. */
    retry() {
      setStatus("loading");
      setAttempt((n) => n + 1);
    },
    regions,
    places,
    region,
    specialty,
    place: findPlace(places, placeId),
    highlightedPlaceIds: highlighted.map((p) => p.id),
    /** 고른 지역을 공공데이터 숫자로 (감귤 생산량 · 가공시설 수) */
    regionFacts: region ? regionFacts(region.id, data.citrus, CITRUS_YEAR, data.facilities, MESSAGES[lang].facts) : [],
    kind,
    carFreeOnly,

    /** 지역을 고르면 앞서 고른 특산물은 닫습니다(다른 지역 것이 남아 있지 않게). 같은 지역을 다시 누르면 선택 해제. */
    selectRegion(id: string) {
      setRegionId((current) => (current === id ? null : id));
      setSpecialtyId(null);
      setPlaceId(null);
    },
    /** 특산물을 고르면 그 지역도 함께 골라 지도에 표시합니다. */
    selectSpecialty(id: string) {
      const hit = findSpecialty(regions, id);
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
    /** 축제 달력의 "지도에서 보기": 그 지역을 (다시 눌러도 풀리지 않게) 고르고, 장소가 있으면 그 핀도 고릅니다. */
    showOnMap(regionId: string, placeId: string | null) {
      setRegionId(regionId);
      setSpecialtyId(null);
      setPlaceId(placeId);
    },
    setKind,
    setCarFreeOnly,
  };
}

"use client";

// 지도 · 지역 설명 · 장소 안내 · 특산물 상세 · 제철 · 축제 달력 · 모든 특산물 · 만날 수 있는 곳 · 퀴즈를 탭으로 나눠 엮습니다.
// 맨 위 검색 칸(SiteSearch)으로 특산물 · 만날 곳 · 축제를 찾아 그 자리로 옮겨 갑니다.
// 탭: 지도 | 제철 · 축제 | 모든 특산물 · 만날 곳 | 퀴즈 (지금 탭은 주소의 #, hooks/useTab.ts)
// 상태는 hooks/useGuide.ts 가 들고 있어 탭을 옮겨도 고른 지역 · 특산물이 그대로입니다. 여기서는 조각들을 배치만 합니다.
import { useState } from "react";
import { AllPlaces } from "./AllPlaces";
import { AllSpecialties } from "./AllSpecialties";
import { ChatGuide } from "./ChatGuide";
import { FestivalCalendar } from "./FestivalCalendar";
import { JejuMap } from "./JejuMap";
import { LoadState } from "./LoadState";
import { MapLegend } from "./MapLegend";
import { MapSteps } from "./MapSteps";
import { PlaceCard } from "./PlaceCard";
import { DeckQuiz } from "./DeckQuiz";
import { RegionPanel } from "./RegionPanel";
import { SeasonBand } from "./SeasonBand";
import { SiteSearch } from "./SiteSearch";
import { SpecialtyDetail } from "./SpecialtyDetail";
import { chip } from "./ui";
import { useGuide } from "@/hooks/useGuide";
import { useEvents } from "@/hooks/useEvents";
import { useLang } from "@/hooks/useLang";
import { useTab } from "@/hooks/useTab";
import type { GuideAction } from "@/lib/chat";
import { placesFor } from "@/lib/guide";
import { PLACE_KINDS, type PlaceKind } from "@/lib/places";

export function SpecialtyExplorer() {
  const { lang, t } = useLang();
  const guide = useGuide(lang);
  const { tab, go } = useTab();
  const today = new Date();
  const month = today.getMonth() + 1;
  // 제철 띠에 보여 줄 달: 처음에는 이번 달, 안내자가 "n월 제철 보기"를 고르면 그 달
  const [seasonMonth, setSeasonMonth] = useState(month);
  // 사이트 검색에 쓸 축제(받지 못하면 축제만 빼고 찾습니다)
  const { events } = useEvents(lang, month);

  // 특산물 상세와 장소 안내는 지도 탭에 있어서, 다른 탭에서 고르면 지도 탭의 그 자리로 옮겨 줍니다.
  function openSpecialty(id: string) {
    guide.selectSpecialty(id);
    go("map", "detail");
  }
  function showPlaceOnMap(id: string) {
    guide.selectPlace(id);
    go("map", "map-view");
  }
  function showEventOnMap(regionId: string, placeId: string | null) {
    guide.showOnMap(regionId, placeId);
    go("map", "map-view");
  }


  // 학습 안내자(챗봇)가 보낸 화면 동작. 답이 올 때는 상태만 바꾸고(scroll=false), 대화 속 버튼을 누르면 그 자리로 옮깁니다.
  function runGuideAction(a: GuideAction, scroll: boolean) {
    switch (a.type) {
      case "select_region":
        // 다시 눌러도 풀리지 않게 showOnMap 으로 고릅니다(특산물을 함께 열면 아래 open_specialty 가 다시 엽니다).
        if (guide.region?.id !== a.id || guide.specialty) guide.showOnMap(a.id, null);
        if (scroll) go("map", "map-view");
        break;
      case "open_specialty":
        if (scroll) openSpecialty(a.id);
        else guide.selectSpecialty(a.id);
        break;
      case "open_place":
        if (guide.place?.id !== a.id) guide.selectPlace(a.id);
        if (scroll) go("map", "map-view");
        break;
      case "filter_places":
        guide.setKind(PLACE_KINDS.includes(a.kind as PlaceKind) ? (a.kind as PlaceKind) : null);
        guide.setCarFreeOnly(a.carFree);
        if (scroll) go("explore", "places");
        break;
      case "show_season":
        setSeasonMonth(a.month);
        if (scroll) go("season", "season");
        break;
    }
  }

  // 서버에서 데이터를 받기 전·실패·빈 결과일 때는 지도 자리에 안내만 보여 줍니다.
  if (guide.status !== "ready" || guide.regions.length === 0) {
    return (
      <section id="map" className="scroll-mt-28 xl:scroll-mt-16" aria-label={t.map.title}>
        <LoadState status={guide.status} empty={guide.regions.length === 0} onRetry={guide.retry} />
      </section>
    );
  }

  return (
    <div className="space-y-12">
      {/* 탭 메뉴는 위쪽 고정 헤더 하나로(본문에 같은 메뉴를 또 두지 않음). */}
      <SiteSearch regions={guide.regions} places={guide.places} events={events} month={month} onSelectSpecialty={openSpecialty} onSelectPlace={showPlaceOnMap} onSelectEvent={showEventOnMap} />

      {tab === "map" && (
      <section id="map" className="scroll-mt-28 xl:scroll-mt-16 space-y-6" aria-labelledby="map-title">
        <div className="flex items-baseline justify-between border-b border-ink pb-3">
          <h2 id="map-title" className="font-serif text-3xl">
            {t.map.title}
          </h2>
          <span className="text-sm text-muted">
            {t.map.counts(guide.regions.length, guide.places.length)}
          </span>
        </div>
        {/* 지도는 목적이 아니라 "어디서 무엇이 나는지" 찾는 도구라는 것을 먼저 알려 줍니다. */}
        <p className="max-w-3xl text-sm leading-relaxed text-muted">{t.map.lead}</p>
        <MapSteps
          regions={guide.regions}
          month={month}
          regionId={guide.region?.id ?? null}
          specialtyId={guide.specialty?.id ?? null}
          onStart={openSpecialty}
          onJump={(anchor) => go("map", anchor)}
        />

        <div className="grid gap-8 lg:grid-cols-12">
          {/* min-w-0: 그리드 칸은 기본으로 안의 가장 넓은 것(옆으로 미는 지역 이름 줄)만큼 넓어져
              휴대폰에서 화면 밖으로 넘칩니다. 칸이 화면 폭까지 줄고, 이름 줄은 그 안에서 밀리게 합니다. */}
          <div id="map-view" className="min-w-0 scroll-mt-28 xl:scroll-mt-20 space-y-4 lg:col-span-8">
            <JejuMap
              regions={guide.regions}
              selectedId={guide.region?.id ?? null}
              onSelect={guide.selectRegion}
              places={guide.places}
              highlightedPlaceIds={guide.highlightedPlaceIds}
              selectedPlaceId={guide.place?.id ?? null}
              kind={guide.kind}
              onSelectPlace={guide.selectPlace}
            />
            <MapLegend kind={guide.kind} onChange={guide.setKind} />
            {guide.place && (
              <PlaceCard place={guide.place} regions={guide.regions} today={today} onSelectSpecialty={openSpecialty} onClose={guide.closePlace} />
            )}
            {/* 좁은 화면에서는 지도 글씨가 작으니 이름으로도 고를 수 있게 합니다.
                휴대폰에서는 옆으로 밀어 보는 한 줄로 두고, 넓은 화면(sm 이상)에서는 여러 줄로 감싸 모든 이름이 보이게 합니다.
                (넓은 화면에서 한 줄로 두면 스크롤바가 숨겨져 있어 끝의 버튼이 잘린 것처럼 보였습니다) */}
            <div
              className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
              role="group"
              aria-label={t.map.pickRegion}
            >
              {guide.regions.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => guide.selectRegion(r.id)}
                  aria-pressed={r.id === guide.region?.id}
                  className={chip(r.id === guide.region?.id, r.id)}
                >
                  {r.name}
                </button>
              ))}
            </div>
          </div>
          <div className="lg:col-span-4">
            <RegionPanel
              region={guide.region}
              selectedSpecialtyId={guide.specialty?.id ?? null}
              onSelectSpecialty={openSpecialty}
              month={month}
              facts={guide.regionFacts}
            />
          </div>
        </div>

        <div id="detail" className="scroll-mt-28 xl:scroll-mt-20">
          {guide.region && guide.specialty && (
            <SpecialtyDetail
              region={guide.region}
              specialty={guide.specialty}
              places={placesFor(guide.places, guide.specialty.id)}
              month={month}
              onSelectPlace={showPlaceOnMap}
              onClose={guide.closeSpecialty}
            />
          )}
        </div>
      </section>
      )}

      {tab === "season" && (
        <div className="space-y-20">
          <SeasonBand regions={guide.regions} month={seasonMonth} thisMonth={month} onBackToNow={() => setSeasonMonth(month)} onSelectSpecialty={openSpecialty} />
          <FestivalCalendar regions={guide.regions} today={today} onSelectSpecialty={openSpecialty} onShowOnMap={showEventOnMap} />
        </div>
      )}

      {tab === "explore" && (
        <div className="space-y-20">
          <AllSpecialties regions={guide.regions} month={month} onSelectSpecialty={openSpecialty} />
          <AllPlaces
            places={guide.places}
            regions={guide.regions}
            kind={guide.kind}
            onChangeKind={guide.setKind}
            carFreeOnly={guide.carFreeOnly}
            onChangeCarFree={guide.setCarFreeOnly}
            today={today}
            onSelectPlace={showPlaceOnMap}
          />
        </div>
      )}

      {tab === "quiz" && <DeckQuiz regions={guide.regions} onSelectSpecialty={openSpecialty} onSelectRegion={(id) => showEventOnMap(id, null)} />}

      <ChatGuide regions={guide.regions} places={guide.places} month={month} onAction={runGuideAction} />
    </div>
  );
}

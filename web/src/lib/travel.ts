// 여행자에게 쓸모 있는 계산: 오일장 다음 장날 · 차 없이 갈 수 있는 곳 · 달마다 열리는 축제와 체험.
// 화면 없이 테스트할 수 있게 순수 함수로만 둡니다(lib/travel.test.ts).
import type { FestivalEvent } from "./events";
import type { Place } from "./places";
import type { Experience, Region, Specialty } from "./specialties";
import { isInSeason } from "./guide";

/** 오일장은 날짜의 끝자리로 섭니다(예: 2·7 → 2·7·12·17·22·27일).
 *  닷새 차례를 지키려고, 끝자리 1 인 장(1·6일장)은 31일이 있는 달엔 31일에 서고 다음 날 1일은 쉽니다(대정오일장 안내). */
export function isMarketDay(date: Date, marketDays: number[]): boolean {
  const day = date.getDate();
  if (day === 1 && marketDays.includes(1)) {
    const lastDayOfPrevMonth = new Date(date.getFullYear(), date.getMonth(), 0).getDate();
    if (lastDayOfPrevMonth === 31) return false;
  }
  return marketDays.includes(day % 10);
}

/** today(그날 포함)부터 가장 가까운 장날. 오일장이 아니면 null. 날짜만 보고 시간은 무시합니다. */
export function nextMarketDay(today: Date, marketDays: number[]): Date | null {
  if (marketDays.length === 0) return null;
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  // 끝자리가 둘이면 길어야 엿새 안에 한 번은 옵니다. 달이 바뀌는 때를 넘기려고 넉넉히 봅니다.
  for (let i = 0; i < 15; i += 1) {
    if (isMarketDay(day, marketDays)) return day;
    day.setDate(day.getDate() + 1);
  }
  return null;
}

/** 장날 끝자리를 사람이 읽는 모양으로: [5, 0] → "5·10", [2, 7] → "2·7". (끝자리 0 은 10일로 읽습니다) */
export function marketDaysLabel(marketDays: number[]): string {
  return marketDays
    .map((d) => (d === 0 ? 10 : d))
    .sort((a, b) => a - b)
    .join("·");
}

/** "차 없이 갈 수 있는 곳만"을 켜면 그런 곳만, 끄면 모두. */
export function placesWithoutCar(places: Place[], carFreeOnly: boolean): Place[] {
  return carFreeOnly ? places.filter((p) => p.access.carFree) : places;
}

/** 그 달에 열리는 축제 (원래 차례 그대로). */
export function eventsInMonth(events: FestivalEvent[], month: number): FestivalEvent[] {
  return events.filter((e) => e.months.includes(month));
}

/** 달력 위 열두 칸에 표시할 달마다의 축제 수. 0번 칸이 1월입니다. */
export function eventCountsByMonth(events: FestivalEvent[]): number[] {
  return Array.from({ length: 12 }, (_, i) => eventsInMonth(events, i + 1).length);
}

/** 고른 달 다음으로(해를 넘겨 돌아) 축제가 있는 달. 축제가 하나도 없으면 null. counts 는 eventCountsByMonth 의 결과. */
export function nextFestivalMonth(counts: number[], month: number): number | null {
  for (let k = 1; k <= 12; k++) {
    const m = ((month - 1 + k) % 12) + 1;
    if (counts[m - 1] > 0) return m;
  }
  return null;
}

export type SeasonalExperience = { region: Region; specialty: Specialty; experience: Experience };

/** 그 달이 제철인 특산물의 체험. 체험에는 따로 달이 없어 특산물의 제철을 따릅니다. */
export function experiencesInMonth(regions: Region[], month: number): SeasonalExperience[] {
  return regions.flatMap((region) =>
    region.specialties
      .filter((specialty) => isInSeason(specialty.seasonMonths, month))
      .flatMap((specialty) => specialty.experiences.map((experience) => ({ region, specialty, experience }))),
  );
}

/** 'YYYY-MM-DD' 를 그 날의 Date 로 (시간대 때문에 하루 밀리지 않게 직접 나눕니다). 모양이 틀리면 null. */
export function parseDay(value: string | null): Date | null {
  const m = value ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}

/** 확인한 회차가 이미 지났는지. 지났으면 화면이 "다음 일정은 공식 안내를 확인하세요"를 붙입니다. */
export function isPast(event: FestivalEvent, today: Date): boolean {
  const end = parseDay(event.lastEnd ?? event.lastStart);
  if (!end) return false;
  return end < new Date(today.getFullYear(), today.getMonth(), today.getDate());
}

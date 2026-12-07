// 자료의 최신성 안내: 기준일 · 확인한 곳 · "바뀔 수 있어요" (docs/api.md "Place" · "Specialty")
// 제철 · 장소 · 체험 비용 · 축제는 해마다 달라질 수 있어, 언제 · 어디서 확인한 자료인지 함께 보여 줍니다.
import type { Lang } from "./i18n";

export type FreshText = {
  /** "자료 기준일 2026-12-02" */
  asOf: (date: string) => string;
  /** 기준일이 없을 때(010 전 서버) */
  noDate: string;
  /** 확인한 곳 링크 */
  source: string;
  place: string;
  experience: string;
  season: string;
  festival: string;
};

export const FRESH_TEXT: Record<Lang, FreshText> = {
  ko: {
    asOf: (d) => `자료 기준일 ${d}`,
    noDate: "기준일 확인 중",
    source: "확인한 곳",
    place: "영업시간 · 가는 길은 바뀔 수 있어요. 방문 전에 카카오맵이나 공식 안내로 확인하세요.",
    experience: "체험 비용과 내용은 해마다 바뀔 수 있어요. 예약 전에 운영처에 꼭 확인하세요.",
    season: "제철은 그해 날씨에 따라 앞뒤로 달라질 수 있어요.",
    festival: "축제 일정과 체험은 해마다 바뀔 수 있어요. 가기 전에 공식 안내를 꼭 확인하세요.",
  },
  en: {
    asOf: (d) => `Data as of ${d}`,
    noDate: "Date being checked",
    source: "Source",
    place: "Opening hours and directions can change. Check Kakao Map or the official notice before you go.",
    experience: "Experience prices and programmes can change from year to year. Please confirm with the operator before booking.",
    season: "The season can shift a little earlier or later depending on the year's weather.",
    festival: "Festival dates and programmes change from year to year. Please check the official notice before you go.",
  },
  ja: {
    asOf: (d) => `資料基準日 ${d}`,
    noDate: "基準日を確認中",
    source: "確認先",
    place: "営業時間や行き方は変わることがあります。お出かけ前にカカオマップや公式案内でご確認ください。",
    experience: "体験の料金と内容は年ごとに変わることがあります。予約前に必ず運営先にご確認ください。",
    season: "旬はその年の天気によって前後することがあります。",
    festival: "祭りの日程と体験は年ごとに変わることがあります。お出かけ前に必ず公式案内をご確認ください。",
  },
  zh: {
    asOf: (d) => `资料基准日 ${d}`,
    noDate: "基准日确认中",
    source: "信息来源",
    place: "营业时间和路线可能变化。出发前请通过 Kakao 地图或官方通知确认。",
    experience: "体验费用和内容每年可能不同。预约前请务必向运营方确认。",
    season: "当季时间会因当年天气提前或推后。",
    festival: "节庆日程和体验每年可能不同。出发前请务必查看官方通知。",
  },
};

/** 기준일 줄의 글: 날짜가 있으면 "자료 기준일 …", 없으면 "기준일 확인 중" */
export function asOfLabel(text: FreshText, date: string | null | undefined): string {
  return date ? text.asOf(date) : text.noDate;
}

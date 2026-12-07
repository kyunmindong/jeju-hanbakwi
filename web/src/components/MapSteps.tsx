// 지도 위 단계 안내: 1 지역 → 2 특산물 → 3 자연 · 생활 이야기 → 4 만날 수 있는 곳. 지금 단계를 강조하고 다음 할 일을 한 줄로 알려 줍니다.
// 아무것도 고르지 않았으면 "이달의 제철로 시작" 버튼(추천 탐험 경로), 특산물을 열었으면 이야기 · 만날 곳으로 바로 가는 버튼.
import { Check, Compass } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { currentStep, MAP_STEPS_TEXT, suggestStart } from "@/lib/mapSteps";
import type { Region } from "@/lib/specialties";

type Props = {
  regions: Region[];
  month: number;
  regionId: string | null;
  specialtyId: string | null;
  onStart: (specialtyId: string) => void;
  onJump: (anchor: string) => void;
};

export function MapSteps({ regions, month, regionId, specialtyId, onStart, onJump }: Props) {
  const { lang } = useLang();
  const s = MAP_STEPS_TEXT[lang];
  const step = currentStep(regionId, specialtyId);
  const start = step === 1 ? suggestStart(regions, month) : null;
  const button = "rounded-pill border border-line bg-surface px-3 py-1 text-sm hover:border-primary hover:text-primary";

  return (
    <nav aria-label={s.title} className="space-y-3 rounded-card border border-line bg-surface p-4">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <Compass size={16} aria-hidden="true" className="text-primary" />
        {s.title}
      </p>
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {s.steps.map((label, i) => {
          const n = i + 1;
          const done = n < step;
          const now = n === step;
          return (
            <li
              key={label}
              aria-current={now ? "step" : undefined}
              className={`flex items-center gap-2 rounded-card px-2 py-1.5 text-sm ${now ? "bg-primary/10 font-semibold text-primary" : done ? "text-ink" : "text-muted"}`}
            >
              <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-pill border text-xs ${now ? "border-primary" : "border-line"}`}>
                {done ? <Check size={12} aria-hidden="true" /> : n}
              </span>
              {label}
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm text-muted">{s.hints[step - 1]}</p>
        {start && (
          <button type="button" className={button} onClick={() => onStart(start.specialtyId)}>
            {s.start(start.name)}
          </button>
        )}
        {step === 3 && (
          <>
            <button type="button" className={button} onClick={() => onJump("step-2-title")}>
              {s.story}
            </button>
            <button type="button" className={button} onClick={() => onJump("where-title")}>
              {s.places}
            </button>
          </>
        )}
      </div>
    </nav>
  );
}

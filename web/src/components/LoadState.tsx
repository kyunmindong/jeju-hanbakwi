// 서버에서 데이터를 받기 전·받지 못했을 때·받았는데 비었을 때 보여 주는 안내.
// 서버가 꺼져 있어도 화면이 하얗게 비지 않고 무슨 일인지와 할 수 있는 일을 알려 줍니다.
import type { LoadStatus } from "@/hooks/useGuide";
import { useLang } from "@/hooks/useLang";

type Props = { status: LoadStatus; empty: boolean; onRetry: () => void };

export function LoadState({ status, empty, onRetry }: Props) {
  const { t } = useLang();
  const box = "space-y-3 rounded-card border border-line bg-surface p-8 text-center";

  if (status === "loading") {
    return (
      <div className={box} role="status">
        <p className="font-serif text-2xl">{t.load.loading}</p>
        <p className="text-sm text-muted">{t.load.wait}</p>
      </div>
    );
  }
  if (status === "error") {
    return (
      <div className={box} role="alert">
        <p className="font-serif text-2xl">{t.load.errorTitle}</p>
        <p className="text-sm text-muted">{t.load.errorBody}</p>
        <button
          type="button"
          onClick={onRetry}
          className="rounded-pill bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary-dark"
        >
          {t.load.retry}
        </button>
      </div>
    );
  }
  if (empty) {
    return (
      <div className={box} role="status">
        <p className="font-serif text-2xl">{t.load.emptyTitle}</p>
        <p className="text-sm text-muted">{t.load.emptyBody}</p>
      </div>
    );
  }
  return null;
}

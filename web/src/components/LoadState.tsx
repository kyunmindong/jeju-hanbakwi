// 서버에서 데이터를 받기 전·받지 못했을 때·받았는데 비었을 때 보여 주는 안내.
// 서버가 꺼져 있어도 화면이 하얗게 비지 않고 무슨 일인지와 할 수 있는 일을 알려 줍니다.
import type { LoadStatus } from "@/hooks/useGuide";

type Props = { status: LoadStatus; empty: boolean; onRetry: () => void };

export function LoadState({ status, empty, onRetry }: Props) {
  const box = "space-y-3 rounded-card border border-line bg-surface p-8 text-center";

  if (status === "loading") {
    return (
      <div className={box} role="status">
        <p className="font-serif text-2xl">특산물 지도를 불러오는 중이에요…</p>
        <p className="text-sm text-muted">잠시만 기다려 주세요.</p>
      </div>
    );
  }
  if (status === "error") {
    return (
      <div className={box} role="alert">
        <p className="font-serif text-2xl">서버에 연결할 수 없어요.</p>
        <p className="text-sm text-muted">인터넷 연결을 확인하거나 잠시 뒤에 다시 시도해 주세요.</p>
        <button
          type="button"
          onClick={onRetry}
          className="rounded-pill bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary-dark"
        >
          다시 시도
        </button>
      </div>
    );
  }
  if (empty) {
    return (
      <div className={box} role="status">
        <p className="font-serif text-2xl">아직 등록된 특산물이 없어요.</p>
        <p className="text-sm text-muted">DB 에 특산물 데이터를 넣으면 여기에 나와요.</p>
      </div>
    );
  }
  return null;
}

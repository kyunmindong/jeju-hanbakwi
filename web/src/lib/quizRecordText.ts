// "내 퀴즈 기록" 카드와 배지의 4개 언어 글. 앱(app/lib/quiz_record.dart)과 같은 글을 씁니다.
import type { Lang } from "./i18n";
import type { BadgeId } from "./quizRecord";

export type QuizRecordText = {
  title: string;
  note: string;
  answered: string;
  correct: string;
  rate: string;
  perfect: string;
  empty: string;
  badgesTitle: string;
  badges: Record<BadgeId, { icon: string; name: string; how: string }>;
  progress: (value: number, goal: number) => string;
  earned: string;
  newBadge: string;
  clear: string;
  clearAsk: string;
};

const ICONS: Record<BadgeId, string> = { first: "🌱", perfect: "🍊", allTypes: "🧭", expert: "📚", steady: "💪", days: "📅" };
const withIcons = (b: Record<BadgeId, { name: string; how: string }>) =>
  Object.fromEntries(Object.entries(b).map(([id, v]) => [id, { ...v, icon: ICONS[id as BadgeId] }])) as QuizRecordText["badges"];

export const QUIZ_RECORD_TEXT: Record<Lang, QuizRecordText> = {
  ko: {
    title: "내 퀴즈 기록",
    note: "이 기기에만 저장돼요. 회원이 아니어도 쌓여요.",
    answered: "푼 문제",
    correct: "맞힌 문제",
    rate: "정답률",
    perfect: "만점 판",
    empty: "아직 푼 문제가 없어요. 첫 판을 끝내면 첫 배지를 받아요.",
    badgesTitle: "배지",
    badges: withIcons({
      first: { name: "첫걸음", how: "첫 판 끝내기" },
      perfect: { name: "만점", how: "한 판 3문제 모두 맞히기" },
      allTypes: { name: "네 갈래", how: "네 유형 모두 한 번 이상 맞히기" },
      expert: { name: "특산물 박사", how: "서로 다른 특산물 10가지 맞히기" },
      steady: { name: "끈기", how: "30문제 풀기" },
      days: { name: "꾸준함", how: "서로 다른 3일에 풀기" },
    }),
    progress: (v, g) => `${v} / ${g}`,
    earned: "받음",
    newBadge: "새 배지를 받았어요!",
    clear: "기록 지우기",
    clearAsk: "이 기기의 퀴즈 기록과 배지를 모두 지울까요?",
  },
  en: {
    title: "My quiz record",
    note: "Saved on this device only. No account needed.",
    answered: "Answered",
    correct: "Correct",
    rate: "Accuracy",
    perfect: "Perfect rounds",
    empty: "No answers yet. Finish your first round to earn your first badge.",
    badgesTitle: "Badges",
    badges: withIcons({
      first: { name: "First step", how: "Finish your first round" },
      perfect: { name: "Perfect", how: "Get all 3 right in a round" },
      allTypes: { name: "Four paths", how: "Get each of the four types right at least once" },
      expert: { name: "Specialty expert", how: "Get 10 different specialties right" },
      steady: { name: "Grit", how: "Answer 30 questions" },
      days: { name: "Regular", how: "Play on 3 different days" },
    }),
    progress: (v, g) => `${v} / ${g}`,
    earned: "Earned",
    newBadge: "You earned a new badge!",
    clear: "Clear record",
    clearAsk: "Clear the quiz record and badges on this device?",
  },
  ja: {
    title: "わたしのクイズ記録",
    note: "この端末にだけ保存されます。会員でなくても記録されます。",
    answered: "解いた問題",
    correct: "正解した問題",
    rate: "正解率",
    perfect: "満点の回",
    empty: "まだ解いた問題がありません。最初の回を終えると最初のバッジがもらえます。",
    badgesTitle: "バッジ",
    badges: withIcons({
      first: { name: "はじめの一歩", how: "最初の回を終える" },
      perfect: { name: "満点", how: "1回の3問をすべて正解" },
      allTypes: { name: "四つの道", how: "4つのタイプをそれぞれ1回以上正解" },
      expert: { name: "特産物博士", how: "異なる特産物10種類を正解" },
      steady: { name: "根気", how: "30問を解く" },
      days: { name: "コツコツ", how: "異なる3日に解く" },
    }),
    progress: (v, g) => `${v} / ${g}`,
    earned: "獲得",
    newBadge: "新しいバッジを獲得しました！",
    clear: "記録を消す",
    clearAsk: "この端末のクイズ記録とバッジをすべて消しますか？",
  },
  zh: {
    title: "我的答题记录",
    note: "只保存在这台设备上，不注册也会记录。",
    answered: "已答题",
    correct: "答对",
    rate: "正确率",
    perfect: "满分轮",
    empty: "还没有答题。完成第一轮就能获得第一枚徽章。",
    badgesTitle: "徽章",
    badges: withIcons({
      first: { name: "第一步", how: "完成第一轮" },
      perfect: { name: "满分", how: "一轮 3 题全部答对" },
      allTypes: { name: "四条路", how: "四种题型各答对至少一次" },
      expert: { name: "特产博士", how: "答对 10 种不同的特产" },
      steady: { name: "坚持", how: "答完 30 题" },
      days: { name: "持之以恒", how: "在 3 个不同的日子答题" },
    }),
    progress: (v, g) => `${v} / ${g}`,
    earned: "已获得",
    newBadge: "获得了新徽章！",
    clear: "清除记录",
    clearAsk: "要清除这台设备上的答题记录和徽章吗？",
  },
};

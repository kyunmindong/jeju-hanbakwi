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
  /** 눈에 띄는 저장 안내 · 계정 저장(선택) */
  deviceTitle: string;
  deviceBody: string;
  guestHint: string;
  linkConsent: string;
  link: string;
  linkedTitle: string;
  linkedBody: string;
  unlink: string;
  unlinkAsk: string;
  syncFailed: string;
  /** 판이 끝난 뒤 · 답을 고른 뒤 */
  retryWrong: (n: number) => string;
  goRegion: (name: string) => string;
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
    deviceTitle: "이 기기(브라우저)에만 저장돼요",
    deviceBody: "다른 기기나 다른 브라우저에서는 보이지 않고, 사이트 데이터를 지우면 사라져요.",
    guestHint: "로그인하면 원할 때 내 계정에도 저장할 수 있어요.",
    linkConsent: "동의하면 퀴즈 기록(푼 수 · 맞힌 수 · 맞힌 특산물 · 푼 날)을 내 계정에 저장해 다른 기기에서도 이어 봐요. 언제든 끌 수 있고, 끄거나 탈퇴하면 서버에서 바로 지워요.",
    link: "동의하고 계정에 저장",
    linkedTitle: "내 계정에 저장 중",
    linkedBody: "로그인한 다른 기기에서도 이 기록과 배지를 이어 봐요.",
    unlink: "계정 저장 끄기",
    unlinkAsk: "서버에 저장한 퀴즈 기록을 지울까요? 이 기기의 기록은 남아요.",
    syncFailed: "계정에 저장하지 못했어요. 기록은 이 기기에 그대로 있어요.",
    retryWrong: (n) => `틀린 문제 다시 풀기 (${n})`,
    goRegion: (name) => `${name} 지도에서 보기`,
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
    deviceTitle: "Saved on this device (browser) only",
    deviceBody: "It won't show on other devices or browsers, and clearing site data removes it.",
    guestHint: "Log in if you'd like to save it to your account too.",
    linkConsent: "If you agree, your quiz record (questions answered, correct answers, specialties learned, days played) is saved to your account so you can continue on other devices. You can turn it off anytime; turning it off or leaving deletes it from the server right away.",
    link: "Agree and save to my account",
    linkedTitle: "Saving to my account",
    linkedBody: "Continue this record and your badges on other devices where you're logged in.",
    unlink: "Stop saving to my account",
    unlinkAsk: "Delete the quiz record saved on the server? The record on this device stays.",
    syncFailed: "Couldn't save to your account. Your record is still on this device.",
    retryWrong: (n) => `Retry wrong answers (${n})`,
    goRegion: (name) => `See ${name} on the map`,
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
    deviceTitle: "この端末（ブラウザ）にだけ保存されます",
    deviceBody: "ほかの端末やブラウザでは表示されず、サイトデータを消すと消えます。",
    guestHint: "ログインすると、希望に応じてアカウントにも保存できます。",
    linkConsent: "同意すると、クイズ記録（解いた数・正解数・覚えた特産物・解いた日）をアカウントに保存し、ほかの端末でも続きが見られます。いつでもオフにでき、オフにするか退会するとサーバーからすぐ消えます。",
    link: "同意してアカウントに保存",
    linkedTitle: "アカウントに保存中",
    linkedBody: "ログインしたほかの端末でも、この記録とバッジの続きが見られます。",
    unlink: "アカウント保存をオフ",
    unlinkAsk: "サーバーに保存したクイズ記録を消しますか？この端末の記録は残ります。",
    syncFailed: "アカウントに保存できませんでした。記録はこの端末に残っています。",
    retryWrong: (n) => `間違えた問題をもう一度 (${n})`,
    goRegion: (name) => `${name}を地図で見る`,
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
    deviceTitle: "只保存在这台设备（浏览器）上",
    deviceBody: "在其他设备或浏览器上看不到，清除网站数据后会消失。",
    guestHint: "登录后，可按需保存到你的账号。",
    linkConsent: "同意后，答题记录（答题数、答对数、学到的特产、答题日期）会保存到你的账号，在其他设备上也能继续查看。可随时关闭，关闭或注销后会立即从服务器删除。",
    link: "同意并保存到账号",
    linkedTitle: "正在保存到我的账号",
    linkedBody: "在已登录的其他设备上也能继续查看这份记录和徽章。",
    unlink: "停止保存到账号",
    unlinkAsk: "要删除保存在服务器上的答题记录吗？这台设备上的记录会保留。",
    syncFailed: "未能保存到账号。记录仍在这台设备上。",
    retryWrong: (n) => `重做答错的题 (${n})`,
    goRegion: (name) => `在地图上看${name}`,
  },
};

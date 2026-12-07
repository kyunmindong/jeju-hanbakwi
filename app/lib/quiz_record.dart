// 퀴즈 기록과 배지 (웹의 lib/quizRecord.ts · quizRecordText.ts 와 같은 규칙 · 같은 글).
// 회원이 아니어도 쓸 수 있게 이 휴대폰에 저장합니다. 회원이 "계정에 저장"을 켰을 때만 서버에도 같은 기록을 둡니다(mergeRecords 로 합침).
// 기록: 푼 문제 · 맞힌 문제 · 끝낸 판 · 만점 판 · 유형별로 맞힌 수 · 맞힌 특산물 · 푼 날.
// 배지 여섯 개는 모두 이 기록에서 계산합니다(따로 저장하지 않음).
import 'dart:convert';
import 'dart:math';

import 'guide_access.dart';
import 'i18n.dart';
import 'quiz_deck.dart';

/// 푼 날은 최근 이만큼만 기억합니다(배지에는 3일이면 충분)
const _maxDays = 60;
const _recordKey = 'jeju-gotgan-quiz-record';

class QuizRecord {
  const QuizRecord({
    this.answered = 0,
    this.correct = 0,
    this.rounds = 0,
    this.perfect = 0,
    this.byType = const {},
    this.learned = const [],
    this.days = const [],
  });

  final int answered, correct, rounds, perfect;

  /// 유형별로 맞힌 수(없는 유형은 0)
  final Map<DeckType, int> byType;

  /// 맞힌 특산물 id (겹치지 않게)
  final List<String> learned;

  /// 푼 날 YYYY-MM-DD (겹치지 않게)
  final List<String> days;

  int rightIn(DeckType t) => byType[t] ?? 0;

  QuizRecord copyWith({int? answered, int? correct, int? rounds, int? perfect, Map<DeckType, int>? byType, List<String>? learned, List<String>? days}) =>
      QuizRecord(
        answered: answered ?? this.answered,
        correct: correct ?? this.correct,
        rounds: rounds ?? this.rounds,
        perfect: perfect ?? this.perfect,
        byType: byType ?? this.byType,
        learned: learned ?? this.learned,
        days: days ?? this.days,
      );

  Map<String, Object> toJson() => {
        'answered': answered,
        'correct': correct,
        'rounds': rounds,
        'perfect': perfect,
        'byType': {for (final t in DeckType.values) t.name: rightIn(t)},
        'learned': learned,
        'days': days,
      };

  /// 저장된 글을 기록으로. 모양이 이상하면 빈 기록(앱이 멈추지 않게).
  static QuizRecord parse(String? raw) {
    if (raw == null || raw.isEmpty) return const QuizRecord();
    try {
      final o = jsonDecode(raw);
      if (o is! Map) return const QuizRecord();
      int count(Object? v) => v is num && v.isFinite && v >= 0 ? v.floor() : 0;
      List<String> texts(Object? v) => v is List ? v.whereType<String>().toSet().toList() : const [];
      final t = o['byType'] is Map ? o['byType'] as Map : const {};
      final days = texts(o['days']);
      return QuizRecord(
        answered: count(o['answered']),
        correct: count(o['correct']),
        rounds: count(o['rounds']),
        perfect: count(o['perfect']),
        byType: {for (final type in DeckType.values) type: count(t[type.name])},
        learned: texts(o['learned']),
        days: days.length > _maxDays ? days.sublist(days.length - _maxDays) : days,
      );
    } catch (_) {
      return const QuizRecord();
    }
  }
}

/// 두 기기의 기록 합치기(계정 저장을 켤 때): 수는 큰 쪽, 맞힌 특산물 · 푼 날은 합침. (웹 mergeRecords 와 같음)
QuizRecord mergeRecords(QuizRecord a, QuizRecord b) {
  final days = {...a.days, ...b.days}.toList()..sort();
  return QuizRecord(
    answered: max(a.answered, b.answered),
    correct: max(a.correct, b.correct),
    rounds: max(a.rounds, b.rounds),
    perfect: max(a.perfect, b.perfect),
    byType: {for (final t in DeckType.values) t: max(a.rightIn(t), b.rightIn(t))},
    learned: {...a.learned, ...b.learned}.toList(),
    days: days.length > _maxDays ? days.sublist(days.length - _maxDays) : days,
  );
}

bool sameRecord(QuizRecord a, QuizRecord b) => jsonEncode(a.toJson()) == jsonEncode(b.toJson());

/// 이 기기의 날짜(YYYY-MM-DD)
String dayKey(DateTime d) =>
    '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

List<String> _addOnce(List<String> list, String item) => list.contains(item) ? list : [...list, item];

/// 문제 하나를 푼 것을 기록합니다.
QuizRecord recordAnswer(QuizRecord r, {required DeckType type, required String specialtyId, required bool right, required String day}) {
  final days = _addOnce(r.days, day);
  return r.copyWith(
    answered: r.answered + 1,
    correct: r.correct + (right ? 1 : 0),
    byType: right ? {...r.byType, type: r.rightIn(type) + 1} : r.byType,
    learned: right ? _addOnce(r.learned, specialtyId) : r.learned,
    days: days.length > _maxDays ? days.sublist(days.length - _maxDays) : days,
  );
}

/// 한 판(보통 3문제)을 끝낸 것을 기록합니다. 다 맞혔으면 만점 판.
QuizRecord recordRound(QuizRecord r, List<Pick> picks) {
  if (picks.isEmpty) return r;
  return r.copyWith(rounds: r.rounds + 1, perfect: r.perfect + (picks.every((p) => p.right) ? 1 : 0));
}

enum BadgeId { first, perfect, allTypes, expert, steady, days }

class BadgeStatus {
  const BadgeStatus(this.id, this.value, this.goal);
  final BadgeId id;
  final int value, goal;
  bool get earned => value >= goal;
}

int _goal(BadgeId id) => switch (id) {
      BadgeId.first => 1,
      BadgeId.perfect => 1,
      BadgeId.allTypes => 4,
      BadgeId.expert => 10,
      BadgeId.steady => 30,
      BadgeId.days => 3,
    };

int _value(BadgeId id, QuizRecord r) => switch (id) {
      BadgeId.first => r.rounds,
      BadgeId.perfect => r.perfect,
      BadgeId.allTypes => DeckType.values.where((t) => r.rightIn(t) > 0).length,
      BadgeId.expert => r.learned.length,
      BadgeId.steady => r.answered,
      BadgeId.days => r.days.length,
    };

List<BadgeStatus> badgeStatus(QuizRecord r) => [
      for (final id in BadgeId.values)
        BadgeStatus(id, _value(id, r) > _goal(id) ? _goal(id) : _value(id, r), _goal(id)),
    ];

/// before 에는 없고 after 에서 새로 받은 배지
List<BadgeId> newBadges(QuizRecord before, QuizRecord after) {
  final had = badgeStatus(before).where((b) => b.earned).map((b) => b.id).toSet();
  return [for (final b in badgeStatus(after)) if (b.earned && !had.contains(b.id)) b.id];
}

/// 기록을 이 휴대폰에 읽고 쓰는 곳. 저장소가 없으면 앱을 연 동안만 기억합니다.
class QuizRecordStore {
  QuizRecordStore([KeyValueStore? store]) : store = store ?? MemoryStore();
  final KeyValueStore store;

  QuizRecord load() {
    try {
      return QuizRecord.parse(store.read(_recordKey));
    } catch (_) {
      return const QuizRecord();
    }
  }

  Future<void> save(QuizRecord r) async {
    try {
      await store.write(_recordKey, jsonEncode(r.toJson()));
    } catch (_) {
      // 저장하지 못해도 이번 실행 동안은 화면의 기록이 그대로 보입니다.
    }
  }

  Future<void> clear() async {
    try {
      await store.remove(_recordKey);
    } catch (_) {}
  }
}

// ── 글 (4개 언어)

class BadgeText {
  const BadgeText(this.name, this.how);
  final String name, how;
}

class QuizRecordText {
  const QuizRecordText({
    required this.title,
    required this.note,
    required this.answered,
    required this.correct,
    required this.rate,
    required this.perfect,
    required this.empty,
    required this.badgesTitle,
    required this.badges,
    required this.earned,
    required this.newBadge,
    required this.clear,
    required this.clearAsk,
    required this.cancel,
    required this.deviceTitle,
    required this.deviceBody,
    required this.guestHint,
    required this.linkConsent,
    required this.link,
    required this.linkedTitle,
    required this.linkedBody,
    required this.unlink,
    required this.unlinkAsk,
    required this.syncFailed,
    required this.retryWrong,
    required this.goRegion,
  });
  final String title, note, answered, correct, rate, perfect, empty, badgesTitle, earned, newBadge, clear, clearAsk, cancel;

  /// 눈에 띄는 저장 안내 · 계정 저장(선택)
  final String deviceTitle, deviceBody, guestHint, linkConsent, link, linkedTitle, linkedBody, unlink, unlinkAsk, syncFailed;

  /// 판이 끝난 뒤 · 답을 고른 뒤
  final String Function(int n) retryWrong;
  final String Function(String name) goRegion;
  final Map<BadgeId, BadgeText> badges;

  String progress(int value, int goal) => '$value / $goal';
}

const badgeIcons = {
  BadgeId.first: '🌱',
  BadgeId.perfect: '🍊',
  BadgeId.allTypes: '🧭',
  BadgeId.expert: '📚',
  BadgeId.steady: '💪',
  BadgeId.days: '📅',
};

QuizRecordText quizRecordTextOf(Lang lang) => switch (lang) {
      Lang.ko => _ko,
      Lang.en => _en,
      Lang.ja => _ja,
      Lang.zh => _zh,
    };

const _ko = QuizRecordText(
  title: '내 퀴즈 기록',
  note: '이 기기에만 저장돼요. 회원이 아니어도 쌓여요.',
  answered: '푼 문제',
  correct: '맞힌 문제',
  rate: '정답률',
  perfect: '만점 판',
  empty: '아직 푼 문제가 없어요. 첫 판을 끝내면 첫 배지를 받아요.',
  badgesTitle: '배지',
  badges: {
    BadgeId.first: BadgeText('첫걸음', '첫 판 끝내기'),
    BadgeId.perfect: BadgeText('만점', '한 판 3문제 모두 맞히기'),
    BadgeId.allTypes: BadgeText('네 갈래', '네 유형 모두 한 번 이상 맞히기'),
    BadgeId.expert: BadgeText('특산물 박사', '서로 다른 특산물 10가지 맞히기'),
    BadgeId.steady: BadgeText('끈기', '30문제 풀기'),
    BadgeId.days: BadgeText('꾸준함', '서로 다른 3일에 풀기'),
  },
  earned: '받음',
  newBadge: '새 배지를 받았어요!',
  clear: '기록 지우기',
  clearAsk: '이 기기의 퀴즈 기록과 배지를 모두 지울까요?',
  cancel: '취소',
  deviceTitle: '이 기기에만 저장돼요',
  deviceBody: '다른 휴대폰이나 웹에서는 보이지 않고, 앱을 지우면 사라져요.',
  guestHint: '로그인하면 원할 때 내 계정에도 저장할 수 있어요.',
  linkConsent: '동의하면 퀴즈 기록(푼 수 · 맞힌 수 · 맞힌 특산물 · 푼 날)을 내 계정에 저장해 다른 기기에서도 이어 봐요. 언제든 끌 수 있고, 끄거나 탈퇴하면 서버에서 바로 지워요.',
  link: '동의하고 계정에 저장',
  linkedTitle: '내 계정에 저장 중',
  linkedBody: '로그인한 다른 기기에서도 이 기록과 배지를 이어 봐요.',
  unlink: '계정 저장 끄기',
  unlinkAsk: '서버에 저장한 퀴즈 기록을 지울까요? 이 기기의 기록은 남아요.',
  syncFailed: '계정에 저장하지 못했어요. 기록은 이 기기에 그대로 있어요.',
  retryWrong: _koRetry,
  goRegion: _koRegion,
);

const _en = QuizRecordText(
  title: 'My quiz record',
  note: 'Saved on this device only. No account needed.',
  answered: 'Answered',
  correct: 'Correct',
  rate: 'Accuracy',
  perfect: 'Perfect rounds',
  empty: 'No answers yet. Finish your first round to earn your first badge.',
  badgesTitle: 'Badges',
  badges: {
    BadgeId.first: BadgeText('First step', 'Finish your first round'),
    BadgeId.perfect: BadgeText('Perfect', 'Get all 3 right in a round'),
    BadgeId.allTypes: BadgeText('Four paths', 'Get each of the four types right at least once'),
    BadgeId.expert: BadgeText('Specialty expert', 'Get 10 different specialties right'),
    BadgeId.steady: BadgeText('Grit', 'Answer 30 questions'),
    BadgeId.days: BadgeText('Regular', 'Play on 3 different days'),
  },
  earned: 'Earned',
  newBadge: 'You earned a new badge!',
  clear: 'Clear record',
  clearAsk: 'Clear the quiz record and badges on this device?',
  cancel: 'Cancel',
  deviceTitle: 'Saved on this device only',
  deviceBody: "It won't show on other phones or the web, and deleting the app removes it.",
  guestHint: "Log in if you'd like to save it to your account too.",
  linkConsent: 'If you agree, your quiz record (questions answered, correct answers, specialties learned, days played) is saved to your account so you can continue on other devices. You can turn it off anytime; turning it off or leaving deletes it from the server right away.',
  link: 'Agree and save to my account',
  linkedTitle: 'Saving to my account',
  linkedBody: "Continue this record and your badges on other devices where you're logged in.",
  unlink: 'Stop saving to my account',
  unlinkAsk: 'Delete the quiz record saved on the server? The record on this device stays.',
  syncFailed: "Couldn't save to your account. Your record is still on this device.",
  retryWrong: _enRetry,
  goRegion: _enRegion,
);

const _ja = QuizRecordText(
  title: 'わたしのクイズ記録',
  note: 'この端末にだけ保存されます。会員でなくても記録されます。',
  answered: '解いた問題',
  correct: '正解した問題',
  rate: '正解率',
  perfect: '満点の回',
  empty: 'まだ解いた問題がありません。最初の回を終えると最初のバッジがもらえます。',
  badgesTitle: 'バッジ',
  badges: {
    BadgeId.first: BadgeText('はじめの一歩', '最初の回を終える'),
    BadgeId.perfect: BadgeText('満点', '1回の3問をすべて正解'),
    BadgeId.allTypes: BadgeText('四つの道', '4つのタイプをそれぞれ1回以上正解'),
    BadgeId.expert: BadgeText('特産物博士', '異なる特産物10種類を正解'),
    BadgeId.steady: BadgeText('根気', '30問を解く'),
    BadgeId.days: BadgeText('コツコツ', '異なる3日に解く'),
  },
  earned: '獲得',
  newBadge: '新しいバッジを獲得しました！',
  clear: '記録を消す',
  clearAsk: 'この端末のクイズ記録とバッジをすべて消しますか？',
  cancel: 'キャンセル',
  deviceTitle: 'この端末にだけ保存されます',
  deviceBody: 'ほかのスマホやウェブでは表示されず、アプリを消すと消えます。',
  guestHint: 'ログインすると、希望に応じてアカウントにも保存できます。',
  linkConsent: '同意すると、クイズ記録（解いた数・正解数・覚えた特産物・解いた日）をアカウントに保存し、ほかの端末でも続きが見られます。いつでもオフにでき、オフにするか退会するとサーバーからすぐ消えます。',
  link: '同意してアカウントに保存',
  linkedTitle: 'アカウントに保存中',
  linkedBody: 'ログインしたほかの端末でも、この記録とバッジの続きが見られます。',
  unlink: 'アカウント保存をオフ',
  unlinkAsk: 'サーバーに保存したクイズ記録を消しますか？この端末の記録は残ります。',
  syncFailed: 'アカウントに保存できませんでした。記録はこの端末に残っています。',
  retryWrong: _jaRetry,
  goRegion: _jaRegion,
);

const _zh = QuizRecordText(
  title: '我的答题记录',
  note: '只保存在这台设备上，不注册也会记录。',
  answered: '已答题',
  correct: '答对',
  rate: '正确率',
  perfect: '满分轮',
  empty: '还没有答题。完成第一轮就能获得第一枚徽章。',
  badgesTitle: '徽章',
  badges: {
    BadgeId.first: BadgeText('第一步', '完成第一轮'),
    BadgeId.perfect: BadgeText('满分', '一轮 3 题全部答对'),
    BadgeId.allTypes: BadgeText('四条路', '四种题型各答对至少一次'),
    BadgeId.expert: BadgeText('特产博士', '答对 10 种不同的特产'),
    BadgeId.steady: BadgeText('坚持', '答完 30 题'),
    BadgeId.days: BadgeText('持之以恒', '在 3 个不同的日子答题'),
  },
  earned: '已获得',
  newBadge: '获得了新徽章！',
  clear: '清除记录',
  clearAsk: '要清除这台设备上的答题记录和徽章吗？',
  cancel: '取消',
  deviceTitle: '只保存在这台设备上',
  deviceBody: '在其他手机或网页上看不到，删除应用后会消失。',
  guestHint: '登录后，可按需保存到你的账号。',
  linkConsent: '同意后，答题记录（答题数、答对数、学到的特产、答题日期）会保存到你的账号，在其他设备上也能继续查看。可随时关闭，关闭或注销后会立即从服务器删除。',
  link: '同意并保存到账号',
  linkedTitle: '正在保存到我的账号',
  linkedBody: '在已登录的其他设备上也能继续查看这份记录和徽章。',
  unlink: '停止保存到账号',
  unlinkAsk: '要删除保存在服务器上的答题记录吗？这台设备上的记录会保留。',
  syncFailed: '未能保存到账号。记录仍在这台设备上。',
  retryWrong: _zhRetry,
  goRegion: _zhRegion,
);

String _koRetry(int n) => '틀린 문제 다시 풀기 ($n)';
String _koRegion(String name) => '$name 지도에서 보기';
String _enRetry(int n) => 'Retry wrong answers ($n)';
String _enRegion(String name) => 'See $name on the map';
String _jaRetry(int n) => '間違えた問題をもう一度 ($n)';
String _jaRegion(String name) => '$nameを地図で見る';
String _zhRetry(int n) => '重做答错的题 ($n)';
String _zhRegion(String name) => '在地图上看$name';

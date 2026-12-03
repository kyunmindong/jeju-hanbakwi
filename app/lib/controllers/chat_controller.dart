import 'dart:math';

import 'package:flutter/foundation.dart';

import '../api/api_client.dart';
import '../chat.dart';
import '../guide_access.dart';
import 'guide_controller.dart';
import 'safe_notifier.dart';

/// 학습 안내자(챗봇) 대화 상태: 주고받은 말 · 설명 수준 · 기다리는 중 · 오류. (웹의 hooks/useChat.ts 와 같은 일)
/// 언어 · 지역 데이터 · 이번 달은 [guide] 에서 읽고, 안내자가 보낸 동작은 guide.applyGuideAction 으로 바로 적용합니다.
/// 대화는 앱을 연 동안만 들고 있고 저장하지 않습니다.
/// 기기마다 하루 무료 횟수가 있고, 다 쓰면 본인 Gemini 키(이 휴대폰에만 저장, [access])로 계속 묻습니다.
class ChatController extends ChangeNotifier with SafeNotifier {
  ChatController({required this.api, required this.guide, GuideAccess? access, int? seed})
      : access = access ?? GuideAccess(),
        _seedBase = seed ?? Random().nextInt(1000000);

  final ApiClient api;
  final GuideController guide;
  final GuideAccess access;

  List<ChatMessage> messages = const [];
  ChatLevel level = ChatLevel.easy;
  bool pending = false;
  ChatErrorKind? error;

  /// 오늘 남은 무료 횟수(모르면 null)
  int? freeLeft;

  /// 이 휴대폰에 저장해 둔 본인 키
  String? get userKey => access.userKey;

  // 퀴즈 문제를 고르는 씨앗: 앱을 열 때마다 다르게, 낼 때마다 1씩
  final int _seedBase;
  int _quizCount = 0;
  // "새 대화"를 누른 뒤 늦게 온 답은 버립니다.
  int _generation = 0;

  /// 퀴즈 칸이 이만큼 안쪽(최근 말)에 있을 때만 "지금 풀고 있는 퀴즈"로 서버에 알려 줍니다.
  static const _quizRecent = 6;

  String _factorName(String f) => guide.t.life.factor(f);

  List<ChatMessage> _withQuiz(List<ChatMessage> list, String? specialtyId) {
    final q = chatQuestion(guide.regions, specialtyId, null, _seedBase + _quizCount++);
    return q == null ? list : [...list, QuizMessage(ChatQuiz(q))];
  }

  List<ChatMessage> _withQuizOf(List<ChatMessage> list, StartQuiz a) {
    final q = chatQuestion(guide.regions, a.specialtyId, a.quizKind, _seedBase + _quizCount++);
    return q == null ? list : [...list, QuizMessage(ChatQuiz(q))];
  }

  ChatQuiz? _currentQuiz(List<ChatMessage> list) {
    final recent = list.length > _quizRecent ? list.sublist(list.length - _quizRecent) : list;
    for (final m in recent.reversed) {
      if (m is QuizMessage) return m.quiz;
    }
    return null;
  }

  Future<void> _ask(List<ChatMessage> list) async {
    final key = access.userKey;
    final history = historyForServer(list);
    if (history.isEmpty) return;
    final gen = _generation;
    final quiz = _currentQuiz(list);
    pending = true;
    error = null;
    notifyListeners();
    try {
      final res = await api.postGuideChat(
        messages: history,
        level: level,
        month: guide.month,
        lang: guide.lang,
        quiz: quiz == null
            ? null
            : quizForServer(quiz, guide.t.learn.quiz.ask(quiz.question.kind, quiz.question.subject), _factorName),
        deviceId: access.deviceId(),
        userKey: key,
      );
      if (isDisposed || gen != _generation) return;
      if (key == null && freeLeft != null) freeLeft = (freeLeft! - 1).clamp(0, freePerDay);
      level = res.level;
      // 퀴즈 내기는 버튼이 아니라 대화 속 문제 칸으로 바로 보여 줍니다(한 번에 한 문제).
      var next = <ChatMessage>[...list, GuideMessage(res.reply, [for (final a in res.actions) if (a is! StartQuiz) a])];
      final start = res.actions.whereType<StartQuiz>().firstOrNull;
      if (start != null) next = _withQuizOf(next, start);
      messages = next;
      for (final a in actionsToApply(res.actions)) {
        guide.applyGuideAction(a);
      }
    } on ApiException catch (e) {
      if (isDisposed || gen != _generation) return;
      error = chatErrorKind(e.statusCode, hasKey: key != null);
      if (error == ChatErrorKind.needKey) freeLeft = 0;
    }
    pending = false;
    notifyListeners();
  }

  /// 오늘 남은 무료 횟수를 서버에 묻습니다(대화 화면을 열 때). 못 받으면 모르는 채로 둡니다.
  Future<void> refreshUsage() async {
    try {
      final left = await api.getGuideUsageLeft(access.deviceId());
      if (isDisposed) return;
      freeLeft = left;
      notifyListeners();
    } on ApiException {
      // 남은 횟수는 안내일 뿐이라, 못 받아도 대화는 그대로 씁니다
    }
  }

  /// 본인 키를 이 휴대폰에 저장합니다. 모양이 아니면 false. 키가 없어 못 받은 질문이 있으면 바로 다시 묻습니다.
  Future<bool> saveKey(String raw) async {
    final key = await access.saveKey(raw);
    if (key == null) return false;
    notifyListeners();
    final waiting = error == ChatErrorKind.needKey || error == ChatErrorKind.badKey || error == ChatErrorKind.keyLimited;
    if (waiting && !pending && messages.isNotEmpty && messages.last is UserMessage) await _ask(messages);
    return true;
  }

  /// 본인 키를 이 휴대폰에서 지웁니다(다시 무료 횟수로). 지운 키에 대한 안내는 거둡니다.
  Future<void> clearKey() async {
    await access.clearKey();
    if (error == ChatErrorKind.badKey || error == ChatErrorKind.keyLimited) error = null;
    notifyListeners();
  }

  /// 사용자 글을 보내고 답을 기다립니다.
  Future<void> send(String text) async {
    final trimmed = text.trim();
    if (trimmed.isEmpty || pending) return;
    final list = [...messages, UserMessage(trimmed.length > 500 ? trimmed.substring(0, 500) : trimmed)];
    messages = list;
    notifyListeners();
    await _ask(list);
  }

  /// 오류 뒤 "다시 시도": 마지막 사용자 글로 다시 묻습니다.
  Future<void> retry() async {
    if (!pending) await _ask(messages);
  }

  /// 설명 수준을 바꿉니다(다음 답부터).
  void setLevel(ChatLevel l) {
    level = l;
    notifyListeners();
  }

  /// 대화 속 퀴즈에서 보기를 고릅니다(한 번만).
  void choose(int index, String optionId) {
    final m = messages[index];
    if (m is! QuizMessage || m.quiz.chosen != null) return;
    messages = [...messages]..[index] = QuizMessage(m.quiz.choose(optionId));
    notifyListeners();
  }

  /// 같은 특산물(없으면 아무것)로 다음 문제를 냅니다.
  void nextQuiz(String? specialtyId) {
    messages = _withQuiz(messages, specialtyId);
    notifyListeners();
  }

  /// 대화를 비우고 처음부터
  void reset() {
    _generation++;
    messages = const [];
    error = null;
    pending = false;
    level = ChatLevel.easy;
    notifyListeners();
  }
}

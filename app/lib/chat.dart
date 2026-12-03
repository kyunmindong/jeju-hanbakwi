// 특산물 학습 안내자(챗봇)의 순수 함수: 서버 응답 읽기 · 서버로 보낼 대화 고르기 · 대화 속 퀴즈. (웹의 lib/chat.ts 와 같은 일)
// 화면 없이 테스트하려고 여기 모았습니다. 서버 부르기는 api/api_client.dart, 상태는 controllers/chat_controller.dart.
import 'dart:math';

import 'models/gotgan.dart';
import 'quiz.dart';

enum ChatLevel { easy, deep }

/// 서버가 준 화면 동작 (docs/api.md 의 /guide/chat 표)
sealed class GuideAction {
  const GuideAction();
}

class SelectRegion extends GuideAction {
  const SelectRegion(this.id);
  final String id;
  @override
  bool operator ==(Object other) => other is SelectRegion && other.id == id;
  @override
  int get hashCode => Object.hash('select_region', id);
}

class OpenSpecialty extends GuideAction {
  const OpenSpecialty(this.id);
  final String id;
  @override
  bool operator ==(Object other) => other is OpenSpecialty && other.id == id;
  @override
  int get hashCode => Object.hash('open_specialty', id);
}

class OpenPlace extends GuideAction {
  const OpenPlace(this.id);
  final String id;
  @override
  bool operator ==(Object other) => other is OpenPlace && other.id == id;
  @override
  int get hashCode => Object.hash('open_place', id);
}

class FilterPlaces extends GuideAction {
  const FilterPlaces(this.kind, this.carFree);
  final String? kind;
  final bool carFree;
  @override
  bool operator ==(Object other) => other is FilterPlaces && other.kind == kind && other.carFree == carFree;
  @override
  int get hashCode => Object.hash('filter_places', kind, carFree);
}

class ShowSeason extends GuideAction {
  const ShowSeason(this.month);
  final int month;
  @override
  bool operator ==(Object other) => other is ShowSeason && other.month == month;
  @override
  int get hashCode => Object.hash('show_season', month);
}

class StartQuiz extends GuideAction {
  const StartQuiz(this.specialtyId, this.quizKind);
  final String? specialtyId;
  final QuizKind? quizKind;
  @override
  bool operator ==(Object other) => other is StartQuiz && other.specialtyId == specialtyId && other.quizKind == quizKind;
  @override
  int get hashCode => Object.hash('start_quiz', specialtyId, quizKind);
}

/// 대화 속 퀴즈: 문제와, 사용자가 고른 보기(id)
class ChatQuiz {
  const ChatQuiz(this.question, {this.chosen});
  final QuizQuestion question;
  final String? chosen;
  ChatQuiz choose(String id) => ChatQuiz(question, chosen: id);
}

sealed class ChatMessage {
  const ChatMessage();
}

class UserMessage extends ChatMessage {
  const UserMessage(this.text);
  final String text;
}

class GuideMessage extends ChatMessage {
  const GuideMessage(this.text, this.actions);
  final String text;
  final List<GuideAction> actions;
}

class QuizMessage extends ChatMessage {
  const QuizMessage(this.quiz);
  final ChatQuiz quiz;
}

const _maxTurns = 12;

/// 서버 응답의 actions 를 앱용으로. 서버는 빈 칸을 빼고 보내므로(exclude_none) 없는 칸은 null/거짓으로 읽습니다.
List<GuideAction> toGuideActions(Object? raw) {
  if (raw is! List) return const [];
  final out = <GuideAction>[];
  for (final a in raw) {
    if (a is! Map) continue;
    final id = a['id'] is String ? a['id'] as String : null;
    switch (a['type']) {
      case 'select_region' when id != null:
        out.add(SelectRegion(id));
      case 'open_specialty' when id != null:
        out.add(OpenSpecialty(id));
      case 'open_place' when id != null:
        out.add(OpenPlace(id));
      case 'filter_places':
        out.add(FilterPlaces(a['kind'] is String ? a['kind'] as String : null, a['car_free'] == true));
      case 'show_season':
        final m = a['month'];
        if (m is int && m >= 1 && m <= 12) out.add(ShowSeason(m));
      case 'start_quiz':
        final kind = QuizKind.values.where((k) => k.name == a['quiz_kind']).firstOrNull;
        out.add(StartQuiz(a['specialty_id'] is String ? a['specialty_id'] as String : null, kind));
    }
  }
  return out;
}

/// 답이 올 때 화면에 바로 적용할 동작: 종류마다 첫 번째만(나머지는 버튼으로 남김).
List<GuideAction> actionsToApply(List<GuideAction> actions) {
  final seen = <Type>{};
  return [for (final a in actions) if (seen.add(a.runtimeType)) a];
}

/// 서버로 보낼 대화: 퀴즈 칸은 빼고 글만, 최근 12개, 사용자 500자 · 안내자 2000자까지. 마지막은 사용자 글이어야 합니다.
List<Map<String, String>> historyForServer(List<ChatMessage> messages) {
  final texts = <Map<String, String>>[];
  for (final m in messages) {
    final (role, text) = switch (m) {
      UserMessage(:final text) => ('user', _cut(text, 500)),
      GuideMessage(:final text) => ('assistant', _cut(text, 2000)),
      QuizMessage() => ('', ''),
    };
    if (role.isNotEmpty && text.trim().isNotEmpty) texts.add({'role': role, 'text': text});
  }
  final recent = texts.length > _maxTurns ? texts.sublist(texts.length - _maxTurns) : texts;
  return recent.isNotEmpty && recent.last['role'] == 'user' ? recent : const [];
}

String _cut(String s, int n) => s.length > n ? s.substring(0, n) : s;

/// 보기 글 (환경 맞히기의 보기는 바람 · 흙 같은 값이라 그 언어 이름으로 바꾸는 함수를 받습니다)
String optionLabel(QuizQuestion q, String id, String Function(String) factorName) {
  final o = q.options.where((x) => x.id == id).firstOrNull;
  if (o == null) return '';
  return q.kind == QuizKind.environment ? factorName(o.label) : o.label;
}

/// 힌트 · 해설을 부탁할 때 서버에 보내는 지금 퀴즈(docs/api.md 의 quiz). 고르기 전이면 chosen 은 null.
Map<String, Object?> quizForServer(ChatQuiz quiz, String ask, String Function(String) factorName) {
  final q = quiz.question;
  return {
    'question': ask,
    'options': [for (final o in q.options) optionLabel(q, o.id, factorName)],
    'answer': optionLabel(q, q.answerId, factorName),
    'explain': q.explain,
    'specialty_id': q.specialtyId,
    'chosen': quiz.chosen == null ? null : optionLabel(q, quiz.chosen!, factorName),
  };
}

/// 대화에서 낼 퀴즈 한 문제. 특산물을 정하면 그 특산물에 대한 문제를 찾고(종류를 돌려 가며), 없으면 아무 문제나.
/// 문제는 quiz.dart 의 모호하지 않은 규칙 그대로 만듭니다(Gemini 가 문제를 짓지 않게).
QuizQuestion? chatQuestion(List<Region> regions, String? specialtyId, QuizKind? kind, int seed) {
  final kinds = kind != null ? [kind] : QuizKind.values;
  if (specialtyId != null) {
    for (var i = 0; i < 400; i++) {
      final q = makeQuestion(regions, kinds[i % kinds.length], Random(seed + i));
      if (q != null && q.specialtyId == specialtyId) return q;
    }
  }
  for (var i = 0; i < kinds.length * 3; i++) {
    final q = makeQuestion(regions, kinds[i % kinds.length], Random(seed + i));
    if (q != null) return q;
  }
  return null;
}

enum ChatErrorKind { notReady, tooFast, failed, needKey, badKey, keyLimited }

/// 서버 오류 번호 → 화면 안내의 종류. [hasKey]: 본인 키로 물었는지 (그때의 429 는 키 한도일 수 있음)
ChatErrorKind chatErrorKind(int? status, {bool hasKey = false}) => switch (status) {
      503 => ChatErrorKind.notReady,
      401 || 402 => ChatErrorKind.needKey, // 오늘 무료를 다 씀 → 본인 키
      400 => ChatErrorKind.badKey,
      429 => hasKey ? ChatErrorKind.keyLimited : ChatErrorKind.tooFast,
      _ => ChatErrorKind.failed,
    };

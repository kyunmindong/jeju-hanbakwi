// 특산물 학습 안내자(챗봇) "곳간이" 화면: 하단 "곳간이에게 묻기" 버튼으로 엽니다. (웹의 components/ChatGuide.tsx 와 같은 일)
// 답은 서버(/guide/chat)가 사이트 자료로만 만들고, 답이 오면 지도 · 장소 · 제철 상태가 바로 바뀝니다(ChatController).
// 답 아래 버튼을 누르면 그 화면으로 옮깁니다(navigation.dart 의 runGuideAction).
// 기기마다 하루 무료 3번, 그 뒤는 본인 Gemini 키(이 휴대폰에만 저장)로 묻습니다.
// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../chat.dart';
import '../controllers/chat_controller.dart';
import '../controllers/guide_controller.dart';
import '../guide.dart';
import '../guide_access.dart';
import '../i18n.dart';
import '../models/gotgan.dart';
import '../theme.dart';
import '../widgets/links.dart';
import 'navigation.dart';

class ChatScreen extends StatefulWidget {
  const ChatScreen({super.key});

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final _input = TextEditingController();
  final _scroll = ScrollController();
  final _keyInput = TextEditingController();
  bool _keyOpen = false;
  bool _keyInvalid = false;
  bool _usageAsked = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // 화면을 열 때 한 번, 오늘 남은 무료 횟수를 묻습니다.
    if (!_usageAsked) {
      _usageAsked = true;
      AppScope.of(context).chat.refreshUsage();
    }
  }

  @override
  void dispose() {
    _input.dispose();
    _scroll.dispose();
    _keyInput.dispose();
    super.dispose();
  }

  Future<void> _saveKey(ChatController chat) async {
    final ok = await chat.saveKey(_keyInput.text);
    if (!mounted) return;
    setState(() {
      _keyInvalid = !ok;
      if (ok) {
        _keyInput.clear();
        _keyOpen = false;
      }
    });
  }

  Widget _keyBar(ChatController chat, ChatKeyText k) {
    final key = chat.userKey;
    final status = key != null ? k.using(maskKey(key)) : (chat.freeLeft != null ? k.freeLeft(chat.freeLeft!, freePerDay) : '');
    return Container(
      padding: const EdgeInsets.fromLTRB(16, 2, 8, 2),
      decoration: const BoxDecoration(border: Border(top: BorderSide(color: AppColors.line), bottom: BorderSide(color: AppColors.line))),
      child: Row(
        children: [
          Expanded(
            child: Semantics(
              liveRegion: true,
              child: Text(status, style: const TextStyle(fontSize: 12, color: AppColors.muted)),
            ),
          ),
          TextButton.icon(
            onPressed: () => setState(() => _keyOpen = !_keyOpen),
            icon: const Icon(Icons.key, size: 16),
            label: Text(key != null ? k.change : k.add, style: const TextStyle(fontSize: 13)),
          ),
        ],
      ),
    );
  }

  Widget _keyPanel(ChatController chat, ChatKeyText k) {
    return Container(
      width: double.infinity,
      color: AppColors.sand,
      padding: const EdgeInsets.fromLTRB(16, 10, 16, 10),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(k.title, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
          const SizedBox(height: 4),
          Text(k.why, style: const TextStyle(fontSize: 12, height: 1.5, color: AppColors.muted)),
          TextButton(
            style: TextButton.styleFrom(padding: EdgeInsets.zero, alignment: Alignment.centerLeft),
            onPressed: () => openExternal('https://aistudio.google.com/apikey'),
            child: Text(k.get, style: const TextStyle(fontSize: 13, decoration: TextDecoration.underline)),
          ),
          Row(
            children: [
              Expanded(
                child: TextField(
                  key: const ValueKey('chat-key-input'),
                  controller: _keyInput,
                  obscureText: true,
                  autocorrect: false,
                  enableSuggestions: false,
                  decoration: InputDecoration(
                    labelText: k.label,
                    isDense: true,
                    errorText: _keyInvalid ? k.invalid : null,
                    errorMaxLines: 3,
                  ),
                  onChanged: (_) {
                    if (_keyInvalid) setState(() => _keyInvalid = false);
                  },
                  onSubmitted: (_) => _saveKey(chat),
                ),
              ),
              const SizedBox(width: 8),
              FilledButton(onPressed: () => _saveKey(chat), child: Text(k.save)),
            ],
          ),
          const SizedBox(height: 6),
          Text(k.shared, style: const TextStyle(fontSize: 12, color: AppColors.muted)),
          if (chat.userKey != null)
            TextButton(
              style: TextButton.styleFrom(padding: EdgeInsets.zero, alignment: Alignment.centerLeft),
              onPressed: chat.clearKey,
              child: Text(k.remove, style: const TextStyle(fontSize: 13)),
            ),
        ],
      ),
    );
  }

  void _toBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scroll.hasClients) _scroll.jumpTo(_scroll.position.maxScrollExtent);
    });
  }

  void _submit(ChatController chat) {
    final text = _input.text;
    if (text.trim().isEmpty || chat.pending) return;
    _input.clear();
    chat.send(text);
  }

  @override
  Widget build(BuildContext context) {
    final scope = AppScope.of(context);
    final chat = scope.chat;
    final guide = scope.guide;
    return ListenableBuilder(
      listenable: Listenable.merge([chat, guide]),
      builder: (context, _) {
        final t = guide.t;
        final c = t.chat;
        _toBottom();
        return Scaffold(
          appBar: AppBar(
            title: Row(children: [
              const GotganiFace(size: 34),
              const SizedBox(width: 10),
              Text(c.title, style: titleStyle(18, color: AppColors.sand)),
            ]),
            actions: [
              if (chat.messages.isNotEmpty)
                IconButton(tooltip: c.reset, onPressed: chat.reset, icon: const Icon(Icons.refresh)),
            ],
          ),
          body: Column(
            children: [
              _LevelAndNotice(chat: chat, c: c),
              _keyBar(chat, c.key),
              if (_keyOpen) _keyPanel(chat, c.key),
              Expanded(
                child: ListView(
                  controller: _scroll,
                  padding: const EdgeInsets.fromLTRB(16, 16, 16, 16),
                  children: [
                    if (chat.messages.isEmpty) _Intro(c: c, onAsk: chat.send),
                    for (var i = 0; i < chat.messages.length; i++)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: switch (chat.messages[i]) {
                          UserMessage(:final text) => _Bubble(text: text, mine: true),
                          GuideMessage(:final text, :final actions) => Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                _Bubble(text: text, mine: false),
                                _ActionButtons(actions: actions, guide: guide, t: t),
                              ],
                            ),
                          QuizMessage(:final quiz) => _QuizCard(
                              quiz: quiz,
                              t: t,
                              regions: guide.regions,
                              busy: chat.pending,
                              onChoose: (id) => chat.choose(i, id),
                              onAsk: chat.send,
                              onNext: () => chat.nextQuiz(quiz.question.specialtyId),
                            ),
                        },
                      ),
                    if (chat.pending)
                      Semantics(
                        liveRegion: true,
                        child: Text(c.thinking, style: const TextStyle(fontSize: 14, color: AppColors.muted)),
                      ),
                    if (chat.error != null)
                      Semantics(
                        liveRegion: true,
                        child: Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            border: Border.all(color: AppColors.primary.withValues(alpha: 0.4)),
                            borderRadius: BorderRadius.circular(AppRadius.card),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(c.errors[chat.error]!, style: const TextStyle(fontSize: 14)),
                              if (chat.error == ChatErrorKind.needKey || chat.error == ChatErrorKind.badKey)
                                TextButton(
                                  onPressed: () => setState(() => _keyOpen = true),
                                  child: Text(chat.userKey != null ? c.key.change : c.key.add),
                                )
                              else if (chat.error != ChatErrorKind.notReady)
                                TextButton(onPressed: chat.retry, child: Text(c.retry)),
                            ],
                          ),
                        ),
                      ),
                  ],
                ),
              ),
              SafeArea(
                top: false,
                child: Container(
                  padding: const EdgeInsets.fromLTRB(12, 8, 8, 8),
                  decoration: const BoxDecoration(border: Border(top: BorderSide(color: AppColors.line))),
                  child: Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _input,
                          maxLength: 500,
                          minLines: 1,
                          maxLines: 3,
                          textInputAction: TextInputAction.send,
                          onSubmitted: (_) => _submit(chat),
                          decoration: InputDecoration(
                            hintText: c.placeholder,
                            counterText: '',
                            isDense: true,
                            filled: true,
                            fillColor: AppColors.sand,
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(AppRadius.pill),
                              borderSide: const BorderSide(color: AppColors.line),
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 6),
                      IconButton.filled(
                        tooltip: c.send,
                        onPressed: chat.pending ? null : () => _submit(chat),
                        style: IconButton.styleFrom(backgroundColor: AppColors.ink, foregroundColor: AppColors.sand),
                        icon: const Icon(Icons.send, size: 18),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

/// 설명 수준(쉽게 / 더 자세히)과 "AI 답은 틀릴 수 있어요" 안내. 안내는 늘 보입니다.
class _LevelAndNotice extends StatelessWidget {
  const _LevelAndNotice({required this.chat, required this.c});
  final ChatController chat;
  final ChatText c;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      color: AppColors.sand,
      padding: const EdgeInsets.fromLTRB(16, 10, 16, 10),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Wrap(
            spacing: 8,
            children: [
              for (final l in ChatLevel.values)
                ChoiceChip(
                  label: Text(c.level[l]!),
                  selected: chat.level == l,
                  showCheckmark: false,
                  onSelected: (_) => chat.setLevel(l),
                ),
            ],
          ),
          const SizedBox(height: 6),
          Text(c.notice, style: const TextStyle(fontSize: 12, height: 1.5, color: AppColors.muted)),
        ],
      ),
    );
  }
}

/// 처음 열었을 때: 소개와 예시 질문
class _Intro extends StatelessWidget {
  const _Intro({required this.c, required this.onAsk});
  final ChatText c;
  final ValueChanged<String> onAsk;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(c.intro, style: const TextStyle(fontSize: 15, height: 1.6)),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [for (final ex in c.examples) ActionChip(label: Text(ex), onPressed: () => onAsk(ex))],
        ),
      ],
    );
  }
}

class _Bubble extends StatelessWidget {
  const _Bubble({required this.text, required this.mine});
  final String text;
  final bool mine;

  @override
  Widget build(BuildContext context) {
    final bubble = ConstrainedBox(
      constraints: BoxConstraints(maxWidth: MediaQuery.sizeOf(context).width * (mine ? 0.85 : 0.75)),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        decoration: BoxDecoration(
          color: mine ? AppColors.ink : AppColors.sand,
          border: mine ? null : Border.all(color: AppColors.line),
          borderRadius: BorderRadius.circular(AppRadius.card),
        ),
        child: Text(text, style: TextStyle(fontSize: 15, height: 1.55, color: mine ? AppColors.sand : AppColors.ink)),
      ),
    );
    if (mine) return Align(alignment: Alignment.centerRight, child: bubble);
    // 곳간이의 답: 왼쪽에 곳간이 얼굴
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [const GotganiFace(size: 30), const SizedBox(width: 8), Flexible(child: bubble)],
    );
  }
}

/// 곳간이 얼굴(꾸밈 그림 · 이름은 옆 글로 읽힘). 그림은 assets/gotgani.png (웹은 public/gotgani.png)
class GotganiFace extends StatelessWidget {
  const GotganiFace({super.key, required this.size});
  final double size;

  @override
  Widget build(BuildContext context) {
    return ExcludeSemantics(
      child: Container(
        key: const Key('gotgani-face'),
        width: size,
        height: size,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: Colors.white,
          border: Border.all(color: AppColors.line),
          image: const DecorationImage(image: AssetImage('assets/gotgani.png'), fit: BoxFit.cover),
        ),
      ),
    );
  }
}

/// 답 아래 버튼: 지도에서 보기 · 자세히 보기 · 장소 거르기 · 제철 보기
class _ActionButtons extends StatelessWidget {
  const _ActionButtons({required this.actions, required this.guide, required this.t});
  final List<GuideAction> actions;
  final GuideController guide;
  final Messages t;

  String? _label(GuideAction a) => switch (a) {
        SelectRegion(:final id) => findRegion(guide.regions, id) == null ? null : t.chat.showRegion(findRegion(guide.regions, id)!.name),
        OpenSpecialty(:final id) => findSpecialty(guide.regions, id) == null ? null : t.chat.openSpecialty(findSpecialty(guide.regions, id)!.specialty.name),
        OpenPlace(:final id) => findPlace(guide.places, id) == null ? null : t.chat.openPlace(findPlace(guide.places, id)!.name),
        FilterPlaces(:final kind, :final carFree) =>
          t.chat.filterPlaces(kind != null && placeKinds.contains(kind) ? t.kind(kind) : null, carFree),
        ShowSeason(:final month) => t.chat.showSeason(month),
        StartQuiz() => null,
      };

  @override
  Widget build(BuildContext context) {
    final buttons = [
      for (final a in actions)
        if (_label(a) case final label?) (a, label),
    ];
    if (buttons.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(top: 8),
      child: Wrap(
        spacing: 8,
        runSpacing: 8,
        children: [
          for (final (a, label) in buttons)
            OutlinedButton(
              onPressed: () => runGuideAction(context, a),
              style: OutlinedButton.styleFrom(
                foregroundColor: AppColors.secondary,
                side: const BorderSide(color: AppColors.secondary),
                visualDensity: VisualDensity.compact,
              ),
              child: Text(label),
            ),
        ],
      ),
    );
  }
}

/// 대화 속 퀴즈 한 문제: 보기 고르기 → 맞았는지 · 풀이 → 특산물 보러 가기. 고르기 전에는 힌트, 고른 뒤에는 "왜?"를 묻습니다.
class _QuizCard extends StatelessWidget {
  const _QuizCard({
    required this.quiz,
    required this.t,
    required this.regions,
    required this.busy,
    required this.onChoose,
    required this.onAsk,
    required this.onNext,
  });
  final ChatQuiz quiz;
  final Messages t;
  final List<Region> regions;
  final bool busy;
  final ValueChanged<String> onChoose;
  final ValueChanged<String> onAsk;
  final VoidCallback onNext;

  @override
  Widget build(BuildContext context) {
    final q = quiz.question;
    final qt = t.learn.quiz;
    String label(String id) => optionLabel(q, id, t.life.factor);
    final chosen = quiz.chosen;
    final right = chosen == q.answerId;
    final name = findSpecialty(regions, q.specialtyId)?.specialty.name;
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.surface,
        border: Border.all(color: AppColors.line),
        borderRadius: BorderRadius.circular(AppRadius.card),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(t.chat.quizTitle, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: AppColors.secondary)),
          const SizedBox(height: 6),
          Text(qt.ask(q.kind, q.subject), style: titleStyle(18)),
          const SizedBox(height: 10),
          for (final o in q.options) ...[
            _Option(
              label: label(o.id),
              open: chosen == null,
              answer: chosen != null && o.id == q.answerId,
              wrong: chosen != null && o.id == chosen && !right,
              onTap: () => onChoose(o.id),
            ),
            const SizedBox(height: 6),
          ],
          if (chosen != null)
            Semantics(
              liveRegion: true,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    right ? qt.correct : qt.wrong(label(q.answerId)),
                    style: TextStyle(fontWeight: FontWeight.w700, color: right ? AppColors.secondary : AppColors.primary),
                  ),
                  if (q.explain.isNotEmpty)
                    Container(
                      margin: const EdgeInsets.only(top: 6),
                      padding: const EdgeInsets.only(left: 10),
                      decoration: const BoxDecoration(border: Border(left: BorderSide(color: AppColors.secondary, width: 2))),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(qt.explain, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: AppColors.secondary)),
                          Text(q.explain, style: const TextStyle(fontSize: 14, height: 1.5)),
                        ],
                      ),
                    ),
                ],
              ),
            ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              OutlinedButton(
                onPressed: busy ? null : () => onAsk(chosen == null ? t.chat.hint : t.chat.why),
                style: OutlinedButton.styleFrom(visualDensity: VisualDensity.compact),
                child: Text(chosen == null ? t.chat.hint : t.chat.why),
              ),
              if (name != null)
                OutlinedButton(
                  onPressed: () => openSpecialty(context, q.specialtyId),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: AppColors.secondary,
                    side: const BorderSide(color: AppColors.secondary),
                    visualDensity: VisualDensity.compact,
                  ),
                  child: Text(t.chat.openSpecialty(name)),
                ),
              if (chosen != null)
                FilledButton(
                  onPressed: onNext,
                  style: FilledButton.styleFrom(backgroundColor: AppColors.ink, visualDensity: VisualDensity.compact),
                  child: Text(qt.next),
                ),
            ],
          ),
        ],
      ),
    );
  }
}

class _Option extends StatelessWidget {
  const _Option({required this.label, required this.open, required this.answer, required this.wrong, required this.onTap});
  final String label;
  final bool open, answer, wrong;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    // 고른 뒤: 정답은 바다색 테두리와 ✓, 틀리게 고른 것은 귤빛 테두리와 ✕ (색만으로 구분하지 않게)
    final (border, icon) = answer
        ? (AppColors.secondary, Icons.check)
        : wrong
            ? (AppColors.primary, Icons.close)
            : (AppColors.line, null);
    return Opacity(
      opacity: open || answer || wrong ? 1 : 0.6,
      child: OutlinedButton(
        onPressed: open ? onTap : null,
        style: OutlinedButton.styleFrom(
          alignment: Alignment.centerLeft,
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
          side: BorderSide(color: border, width: open ? 1 : 1.5),
          foregroundColor: AppColors.ink,
          disabledForegroundColor: AppColors.ink,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.card)),
        ),
        child: Row(
          children: [
            Expanded(child: Text(label, style: const TextStyle(fontSize: 15))),
            if (icon != null) Icon(icon, size: 18, color: border),
          ],
        ),
      ),
    );
  }
}

// 퀴즈 탭 (웹의 components/DeckQuiz.tsx): 섞은 덱에서 3문제씩, 보기 3개.
// 답을 고르면 맞고 틀린 까닭을 한두 문장으로 보여 주고 그 특산물 상세로 바로 갈 수 있게 합니다.
// 판이 끝나면 점수보다 "이번에 새로 알게 된 것"(풀이)을 먼저 보여 주고, 덱을 다 풀면 몇 문제 중 몇 개를 맞혔는지와 다시 풀기를 안내합니다.
// 상태 바꾸기는 quiz_deck.dart 의 함수로만 하고, 글은 문제 id 로 그때그때 그 언어로 만듭니다(풀다가 언어를 바꿔도 같은 문제).
// 점수는 앱을 연 동안만 들고 있고 저장하지 않습니다.
// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'dart:math';

import '../app_scope.dart';
import '../quiz_deck.dart';
import '../theme.dart';
import '../widgets/state_views.dart';
import 'navigation.dart';

class QuizScreen extends StatefulWidget {
  const QuizScreen({super.key, this.seed});

  /// 테스트에서 문제 차례를 고정하려고 넘깁니다. 없으면 열 때마다 새로 섞음.
  final int? seed;

  @override
  State<QuizScreen> createState() => _QuizScreenState();
}

class _QuizScreenState extends State<QuizScreen> {
  // 문제은행은 앱에 함께 넣은 파일이라 한 번만 읽습니다. 못 읽으면 지역 · 제철 문제만 냅니다.
  List<BankItem>? _bank;
  DeckState? _state;

  @override
  void initState() {
    super.initState();
    // 이미 읽어 둔 문제은행이 있으면 바로 씁니다(기다리는 동안 도는 표시가 남지 않게).
    _bank = loadedQuizBank;
    if (_bank != null) return;
    loadQuizBank().then((b) => b, onError: (Object _) => <BankItem>[]).then((b) {
      if (mounted) setState(() => _bank = b);
    });
  }

  int _newSeed() => widget.seed ?? Random().nextInt(1000000);

  @override
  Widget build(BuildContext context) {
    final guide = AppScope.of(context).guide;
    return ListenableBuilder(
      listenable: guide,
      builder: (context, _) {
        final d = guide.t.deck;
        final bank = _bank;
        final ids = bank == null ? const <String>[] : deckIds(guide.regions, guide.month, bank);
        if (bank != null && _state == null) _state = startDeck(ids, _newSeed());
        final state = _state;
        DeckQuestion? ask(String id) =>
            state == null || bank == null ? null : makeDeckQuestion(id, guide.regions, guide.lang, guide.month, state.seed, bank);
        // "자세히 보기"에는 정답 글(문장일 수 있음)이 아니라 특산물 이름을 씁니다.
        String nameOf(String id) =>
            guide.regions.expand((r) => r.specialties).where((s) => s.id == id).firstOrNull?.name ?? '';
        void open(String id) => openSpecialty(context, id);
        void update(DeckState Function(DeckState) f) => setState(() => _state = f(_state!));

        final Widget body;
        if (state == null) {
          body = const Padding(padding: EdgeInsets.all(24), child: Center(child: CircularProgressIndicator()));
        } else if (ids.isEmpty) {
          body = Text(d.empty, style: const TextStyle(fontSize: 14, color: AppColors.muted));
        } else if (deckPhase(state) == DeckPhase.question) {
          final q = ask(state.round[state.index]);
          body = q == null
              ? Text(d.empty, style: const TextStyle(fontSize: 14, color: AppColors.muted))
              : _QuestionCard(
                  state: state,
                  question: q,
                  openLabel: d.open(nameOf(q.specialtyId)),
                  onChoose: (i) => update((s) => choose(s, i, q.options[i] == q.answer)),
                  onOpen: () => open(q.specialtyId),
                  onNext: () => update(advance),
                );
        } else {
          body = _RoundResult(
            state: state,
            ask: ask,
            nameOf: nameOf,
            onOpen: open,
            onNextRound: () => update(playNextRound),
            onAgain: () => setState(() => _state = startDeck(ids, _newSeed())),
          );
        }

        return ListView(
          padding: const EdgeInsets.only(bottom: 96), // 아래 안내자 버튼에 가리지 않게
          children: [
            CenteredBody(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 28, 16, 0),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    SectionHeader(
                      title: d.title,
                      trailing: state != null && state.total > 0 && deckPhase(state) == DeckPhase.question
                          ? d.totalScore(state.correct, state.total)
                          : null,
                    ),
                    const SizedBox(height: 10),
                    Text(d.body, style: const TextStyle(fontSize: 14, height: 1.6, color: AppColors.muted)),
                    const SizedBox(height: 16),
                    body,
                  ],
                ),
              ),
            ),
          ],
        );
      },
    );
  }
}

class _Card extends StatelessWidget {
  const _Card({required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(color: AppColors.surface, borderRadius: BorderRadius.circular(AppRadius.card)),
        child: child,
      );
}

class _QuestionCard extends StatelessWidget {
  const _QuestionCard({
    required this.state,
    required this.question,
    required this.openLabel,
    required this.onChoose,
    required this.onOpen,
    required this.onNext,
  });
  final DeckState state;
  final DeckQuestion question;
  final String openLabel;
  final ValueChanged<int> onChoose;
  final VoidCallback onOpen, onNext;

  @override
  Widget build(BuildContext context) {
    final d = AppScope.of(context).guide.t.deck;
    final chosen = state.chosen;
    final right = chosen != null && question.options[chosen] == question.answer;
    return _Card(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Wrap(
            spacing: 10,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              Text(d.progress(state.index + 1, state.round.length),
                  style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: AppColors.secondary)),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                decoration: BoxDecoration(
                  border: Border.all(color: AppColors.secondary),
                  borderRadius: BorderRadius.circular(AppRadius.pill),
                ),
                child: Text(d.types[question.type]!,
                    style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: AppColors.secondary)),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Text(question.question, style: titleStyle(20)),
          const SizedBox(height: 12),
          for (final (i, o) in question.options.indexed) ...[
            _OptionButton(
              label: o,
              // 고른 뒤: 정답은 바다색 테두리와 ✓, 틀리게 고른 것은 귤빛 테두리와 ✕ (색만으로 구분하지 않게)
              state: chosen == null
                  ? _OptionState.open
                  : o == question.answer
                      ? _OptionState.answer
                      : i == chosen
                          ? _OptionState.wrong
                          : _OptionState.other,
              onTap: () => onChoose(i),
            ),
            const SizedBox(height: 8),
          ],
          // 결과는 화면 읽기 프로그램에도 바로 읽히게 liveRegion 으로 둡니다.
          if (chosen != null)
            Semantics(
              liveRegion: true,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const SizedBox(height: 4),
                  Text(
                    right ? d.correct : d.wrong(question.answer),
                    style: TextStyle(fontWeight: FontWeight.w700, color: right ? AppColors.secondary : AppColors.primary),
                  ),
                  const SizedBox(height: 8),
                  _Explain(question.explain),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 12,
                    runSpacing: 6,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      TextButton(onPressed: onOpen, child: Text(openLabel)),
                      FilledButton(
                        onPressed: onNext,
                        child: Text(state.index + 1 < state.round.length ? d.next : d.seeResult),
                      ),
                    ],
                  ),
                ],
              ),
            ),
        ],
      ),
    );
  }
}

/// 왼쪽에 바다색 줄을 두른 풀이 글
class _Explain extends StatelessWidget {
  const _Explain(this.text);
  final String text;

  @override
  Widget build(BuildContext context) => Container(
        width: double.infinity,
        padding: const EdgeInsets.only(left: 10),
        decoration: const BoxDecoration(border: Border(left: BorderSide(color: AppColors.secondary, width: 2))),
        child: Text(text, style: const TextStyle(fontSize: 14, height: 1.5)),
      );
}

/// 판 결과: "이번에 새로 알게 된 것"을 먼저, 그다음 판 점수. 덱이 끝났으면 모두의 점수와 다시 풀기.
class _RoundResult extends StatelessWidget {
  const _RoundResult({
    required this.state,
    required this.ask,
    required this.nameOf,
    required this.onOpen,
    required this.onNextRound,
    required this.onAgain,
  });
  final DeckState state;
  final DeckQuestion? Function(String id) ask;
  final String Function(String id) nameOf;
  final ValueChanged<String> onOpen;
  final VoidCallback onNextRound, onAgain;

  @override
  Widget build(BuildContext context) {
    final d = AppScope.of(context).guide.t.deck;
    final done = deckPhase(state) == DeckPhase.done;
    return Semantics(
      liveRegion: true,
      child: _Card(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(d.roundTitle, style: titleStyle(20)),
            const SizedBox(height: 12),
            for (final p in state.picks)
              if (ask(p.id) case final q?)
                Padding(
                  padding: const EdgeInsets.only(bottom: 14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Icon(p.right ? Icons.check : Icons.close,
                              size: 16,
                              color: p.right ? AppColors.secondary : AppColors.primary,
                              semanticLabel: p.right ? d.correct : d.wrong(q.answer)),
                          const SizedBox(width: 4),
                          Expanded(child: Text(q.answer, style: const TextStyle(fontWeight: FontWeight.w700))),
                        ],
                      ),
                      const SizedBox(height: 4),
                      _Explain(q.explain),
                      TextButton(onPressed: () => onOpen(q.specialtyId), child: Text(d.open(nameOf(q.specialtyId)))),
                    ],
                  ),
                ),
            Text(d.roundScore(state.picks.where((p) => p.right).length, state.picks.length), style: const TextStyle(fontSize: 14)),
            const SizedBox(height: 12),
            if (!done) ...[
              Text(d.totalScore(state.correct, state.total), style: const TextStyle(fontSize: 13, color: AppColors.muted)),
              const SizedBox(height: 8),
              Align(alignment: Alignment.centerLeft, child: FilledButton(onPressed: onNextRound, child: Text(d.nextRound))),
            ] else ...[
              const Divider(color: AppColors.line),
              const SizedBox(height: 8),
              Text(d.doneTitle, style: titleStyle(18)),
              const SizedBox(height: 6),
              Text(d.doneBody(state.correct, state.total), style: const TextStyle(fontSize: 14, height: 1.5)),
              const SizedBox(height: 10),
              Align(alignment: Alignment.centerLeft, child: FilledButton(onPressed: onAgain, child: Text(d.again))),
            ],
          ],
        ),
      ),
    );
  }
}

enum _OptionState { open, answer, wrong, other }

class _OptionButton extends StatelessWidget {
  const _OptionButton({required this.label, required this.state, required this.onTap});
  final String label;
  final _OptionState state;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final (border, icon) = switch (state) {
      _OptionState.answer => (AppColors.secondary, Icons.check),
      _OptionState.wrong => (AppColors.primary, Icons.close),
      _ => (AppColors.line, null),
    };
    return Opacity(
      opacity: state == _OptionState.other ? 0.6 : 1,
      child: OutlinedButton(
        onPressed: state == _OptionState.open ? onTap : null,
        style: OutlinedButton.styleFrom(
          alignment: Alignment.centerLeft,
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          side: BorderSide(color: border, width: state == _OptionState.open ? 1 : 1.5),
          foregroundColor: AppColors.ink,
          disabledForegroundColor: AppColors.ink,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.card)),
        ),
        child: Row(
          children: [
            Expanded(child: Text(label, style: titleStyle(17))),
            if (icon != null) Icon(icon, size: 18, color: border),
          ],
        ),
      ),
    );
  }
}

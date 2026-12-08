// 퀴즈 탭 (웹의 components/DeckQuiz.tsx): 섞은 덱에서 3문제씩, 보기 3개.
// 답을 고르면 맞고 틀린 까닭을 한두 문장으로 보여 주고 그 특산물 상세로 바로 갈 수 있게 합니다.
// 판이 끝나면 점수보다 "이번에 새로 알게 된 것"(풀이)을 먼저 보여 주고, 덱을 다 풀면 몇 문제 중 몇 개를 맞혔는지와 다시 풀기를 안내합니다.
// 상태 바꾸기는 quiz_deck.dart 의 함수로만 하고, 글은 문제 id 로 그때그때 그 언어로 만듭니다(풀다가 언어를 바꿔도 같은 문제).
// 푼 기록과 배지는 이 휴대폰에 쌓고(quiz_record.dart) 아래 "내 퀴즈 기록" 카드로 보여 주며, 판이 끝날 때 새로 받은 배지를 알려 줍니다.
// 판이 끝나면 틀린 문제만 다시 풀 수 있고, 답 · 풀이마다 그 특산물이 나는 지역을 지도에서 바로 볼 수 있습니다.
// 기록 카드 맨 위에 "이 기기에만 저장" 안내를 눈에 띄게 두고, 회원은 동의하고 계정에도 저장할 수 있습니다(켜면 기기 · 서버 기록을 합침).
// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'dart:math';

import '../app_scope.dart';
import '../models/gotgan.dart';
import '../quiz_deck.dart';
import '../quiz_record.dart';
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

  /// 이 기기의 퀴즈 기록 · 이번 판을 시작할 때의 기록 · 판이 끝나 새로 받은 배지
  QuizRecord? _record;
  QuizRecord _roundStart = const QuizRecord();
  List<BadgeId> _fresh = const [];

  /// 계정 저장(선택): 확인한 토큰 · 연결됨 · 서버에 묻는 중 · 마지막 저장 실패
  String? _checkedToken;
  bool _linked = false, _syncBusy = false, _syncFailed = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_record != null) return;
    _record = AppScope.of(context).quizRecords.load();
    _roundStart = _record!;
  }

  void _keep(QuizRecord next) {
    _record = next;
    AppScope.of(context).quizRecords.save(next);
    _push(next);
  }

  /// 계정에서 합친 기록을 화면 · 기기에 반영. 새 배지 비교 기준도 맞춥니다(합친 것을 "새로 받음"으로 보이지 않게).
  void _adopt(QuizRecord merged) {
    if (!mounted) return;
    AppScope.of(context).quizRecords.save(merged);
    setState(() {
      _record = merged;
      _roundStart = merged;
    });
  }

  /// 로그인 상태가 바뀌면 서버에 연결돼 있는지 묻고, 연결돼 있으면 기기 기록과 합쳐 양쪽을 맞춥니다.
  Future<void> _check(String? token) async {
    _checkedToken = token;
    if (token == null) {
      if (_linked) setState(() => _linked = false);
      return;
    }
    final api = AppScope.of(context).member.api;
    try {
      final v = await api.getQuizRecord(token);
      if (!mounted || _checkedToken != token) return;
      setState(() => _linked = v.linked);
      final server = v.record;
      if (!v.linked || server == null) return;
      final merged = mergeRecords(_record ?? const QuizRecord(), server);
      _adopt(merged);
      if (!sameRecord(merged, server)) await api.putQuizRecord(token, merged);
    } catch (_) {
      // 서버에 닿지 못하면 기기 기록만 씁니다.
    }
  }

  void _push(QuizRecord r) {
    final member = AppScope.of(context).member;
    final token = member.token;
    if (!_linked || token == null) return;
    member.api.putQuizRecord(token, r).then((_) {
      if (mounted && _syncFailed) setState(() => _syncFailed = false);
    }, onError: (Object _) {
      if (mounted) setState(() => _syncFailed = true);
    });
  }

  Future<void> _link() async {
    final member = AppScope.of(context).member;
    final token = member.token;
    if (token == null) return;
    setState(() => _syncBusy = true);
    try {
      final now = await member.api.getQuizRecord(token);
      final merged = mergeRecords(_record ?? const QuizRecord(), now.record ?? const QuizRecord());
      await member.api.putQuizRecord(token, merged);
      _adopt(merged);
      if (mounted) {
        setState(() {
          _linked = true;
          _syncFailed = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _syncFailed = true);
    } finally {
      if (mounted) setState(() => _syncBusy = false);
    }
  }

  Future<void> _unlink() async {
    final scope = AppScope.of(context);
    final r = quizRecordTextOf(scope.guide.lang);
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        content: Text(r.unlinkAsk),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text(r.cancel)),
          TextButton(key: const Key('quiz-unlink-ok'), onPressed: () => Navigator.pop(ctx, true), child: Text(r.unlink)),
        ],
      ),
    );
    final token = scope.member.token;
    if (ok != true || token == null || !mounted) return;
    setState(() => _syncBusy = true);
    try {
      await scope.member.api.deleteQuizRecord(token);
      if (mounted) {
        setState(() {
          _linked = false;
          _syncFailed = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _syncFailed = true);
    } finally {
      if (mounted) setState(() => _syncBusy = false);
    }
  }

  void _answer(DeckQuestion q, int i) {
    final s = _state;
    if (s == null || s.chosen != null) return;
    final right = q.options[i] == q.answer;
    setState(() {
      _state = choose(s, i, right);
      _keep(recordAnswer(_record!, type: q.type, specialtyId: q.specialtyId, right: right, day: dayKey(DateTime.now())));
    });
  }

  /// 다음 문제로. 판의 마지막 문제였으면 판을 기록하고 새 배지를 견줍니다.
  void _next() {
    final s = _state;
    if (s == null || s.chosen == null) return;
    setState(() {
      if (s.index + 1 >= s.round.length) {
        final done = recordRound(_record!, s.picks);
        _keep(done);
        _fresh = newBadges(_roundStart, done);
      }
      _state = advance(s);
    });
  }

  /// 새 판을 시작할 때: 지난 판의 새 배지 알림을 지우고 지금 기록을 기준으로.
  void _begin(DeckState next) => setState(() {
        _state = next;
        _roundStart = _record!;
        _fresh = const [];
      });

  Future<void> _forget() async {
    final scope = AppScope.of(context);
    final r = quizRecordTextOf(scope.guide.lang);
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        content: Text(r.clearAsk),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text(r.cancel)),
          TextButton(key: const Key('quiz-record-clear-ok'), onPressed: () => Navigator.pop(ctx, true), child: Text(r.clear)),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    await scope.quizRecords.clear();
    _push(const QuizRecord()); // 계정에 저장 중이면 서버 기록도 비움
    setState(() {
      _record = const QuizRecord();
      _roundStart = const QuizRecord();
      _fresh = const [];
      if (_state != null) _state = resetScore(_state!); // 위쪽 "지금까지 n문제 중 m개"도 함께 비움
    });
  }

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
    final scope = AppScope.of(context);
    final guide = scope.guide;
    final member = scope.member;
    return ListenableBuilder(
      listenable: Listenable.merge([guide, member]),
      builder: (context, _) {
        if (member.token != _checkedToken) {
          final token = member.token;
          _checkedToken = token;
          WidgetsBinding.instance.addPostFrameCallback((_) {
            if (mounted) _check(token);
          });
        }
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
        final rt = quizRecordTextOf(guide.lang);
        Region? regionOf(String specialtyId) => guide.regions.where((r) => r.specialties.any((s) => s.id == specialtyId)).firstOrNull;
        // "○○ 지도에서 보기": 그 특산물이 나는 지역을 지도 탭에서 엽니다.
        Widget regionLink(String specialtyId) {
          final region = regionOf(specialtyId);
          if (region == null) return const SizedBox.shrink();
          return TextButton.icon(
            key: Key('quiz-region-$specialtyId'),
            onPressed: () => showRegionOnMap(context, region.id, null),
            icon: const Icon(Icons.place_outlined, size: 16),
            label: Text(rt.goRegion(region.name)),
          );
        }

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
                  onChoose: (i) => _answer(q, i),
                  onOpen: () => open(q.specialtyId),
                  onNext: _next,
                  regionLink: regionLink,
                );
        } else {
          body = _RoundResult(
            state: state,
            ask: ask,
            nameOf: nameOf,
            onOpen: open,
            fresh: _fresh,
            onNextRound: () => _begin(playNextRound(state)),
            onAgain: () => _begin(startDeck(ids, _newSeed())),
            regionLink: regionLink,
            retryLabel: rt.retryWrong(wrongIds(state).length),
            onRetry: wrongIds(state).isEmpty ? null : () => _begin(retryWrong(state)),
          );
        }

        return ListView(
          // 위: 떠 있는 머리말 높이만큼(home_shell) · 아래: 안내자 버튼에 가리지 않게
          padding: EdgeInsets.only(top: MediaQuery.paddingOf(context).top, bottom: 96),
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
                    if (ids.isNotEmpty && _record != null) ...[
                      const SizedBox(height: 20),
                      _RecordCard(
                        record: _record!,
                        onClear: _forget,
                        account: (
                          isMember: member.token != null,
                          linked: member.token != null && _linked,
                          busy: _syncBusy,
                          failed: _syncFailed,
                          onLink: _link,
                          onUnlink: _unlink,
                        ),
                      ),
                    ],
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
    required this.regionLink,
    required this.onChoose,
    required this.onOpen,
    required this.onNext,
  });
  final DeckState state;
  final DeckQuestion question;
  final String openLabel;
  final ValueChanged<int> onChoose;
  final VoidCallback onOpen, onNext;
  final Widget Function(String specialtyId) regionLink;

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
                      regionLink(question.specialtyId),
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
    required this.fresh,
    required this.onNextRound,
    required this.onAgain,
    required this.regionLink,
    required this.retryLabel,
    required this.onRetry,
  });
  final DeckState state;
  final Widget Function(String specialtyId) regionLink;

  /// 틀린 문제 다시 풀기(틀린 것이 없으면 null)
  final String retryLabel;
  final VoidCallback? onRetry;

  /// 이번 판에서 새로 받은 배지
  final List<BadgeId> fresh;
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
                      Wrap(
                        spacing: 4,
                        children: [
                          TextButton(onPressed: () => onOpen(q.specialtyId), child: Text(d.open(nameOf(q.specialtyId)))),
                          regionLink(q.specialtyId),
                        ],
                      ),
                    ],
                  ),
                ),
            Text(d.roundScore(state.picks.where((p) => p.right).length, state.picks.length), style: const TextStyle(fontSize: 14)),
            const SizedBox(height: 12),
            if (fresh.isNotEmpty) ...[
              _NewBadges(fresh),
              const SizedBox(height: 12),
            ],
            if (!done) ...[
              Text(d.totalScore(state.correct, state.total), style: const TextStyle(fontSize: 13, color: AppColors.muted)),
              const SizedBox(height: 8),
              Align(alignment: Alignment.centerLeft, child: FilledButton(onPressed: onNextRound, child: Text(d.nextRound))),
              if (onRetry != null) ...[
                const SizedBox(height: 8),
                Align(
                  alignment: Alignment.centerLeft,
                  child: OutlinedButton(key: const Key('quiz-retry-wrong'), onPressed: onRetry, child: Text(retryLabel)),
                ),
              ],
            ] else ...[
              const Divider(color: AppColors.line),
              const SizedBox(height: 8),
              Text(d.doneTitle, style: titleStyle(18)),
              const SizedBox(height: 6),
              Text(d.doneBody(state.correct, state.total), style: const TextStyle(fontSize: 14, height: 1.5)),
              const SizedBox(height: 10),
              Align(alignment: Alignment.centerLeft, child: FilledButton(onPressed: onAgain, child: Text(d.again))),
              if (onRetry != null) ...[
                const SizedBox(height: 8),
                Align(
                  alignment: Alignment.centerLeft,
                  child: OutlinedButton(key: const Key('quiz-retry-wrong'), onPressed: onRetry, child: Text(retryLabel)),
                ),
              ],
            ],
          ],
        ),
      ),
    );
  }
}

/// 판이 끝나 새로 받은 배지 알림
class _NewBadges extends StatelessWidget {
  const _NewBadges(this.ids);
  final List<BadgeId> ids;

  @override
  Widget build(BuildContext context) {
    final r = quizRecordTextOf(AppScope.of(context).guide.lang);
    return Container(
      key: const Key('quiz-new-badges'),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
      decoration: BoxDecoration(
        color: AppColors.linen,
        border: Border.all(color: AppColors.onggi.withValues(alpha: 0.4)),
        borderRadius: BorderRadius.circular(AppRadius.card),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(r.newBadge, style: const TextStyle(fontWeight: FontWeight.w700, color: AppColors.onggi)),
          const SizedBox(height: 4),
          Text(ids.map((id) => '${badgeIcons[id]} ${r.badges[id]!.name}').join(' · '), style: const TextStyle(fontSize: 14)),
        ],
      ),
    );
  }
}

/// "내 퀴즈 기록" 카드: 숫자 넷과 배지 여섯 개. 아직 못 받은 배지는 흐리게, 조건과 진행도(예: 4 / 10)를 함께.
typedef _Account = ({bool isMember, bool linked, bool busy, bool failed, VoidCallback onLink, VoidCallback onUnlink});

class _RecordCard extends StatelessWidget {
  const _RecordCard({required this.record, required this.onClear, required this.account});
  final QuizRecord record;
  final VoidCallback onClear;
  final _Account account;

  @override
  Widget build(BuildContext context) {
    final r = quizRecordTextOf(AppScope.of(context).guide.lang);
    final rate = record.answered > 0 ? '${(record.correct * 100 / record.answered).round()}%' : '–';
    final stats = [
      (r.answered, '${record.answered}'),
      (r.correct, '${record.correct}'),
      (r.rate, rate),
      (r.perfect, '${record.perfect}'),
    ];
    return Container(
      key: const Key('quiz-record'),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        border: Border.all(color: AppColors.line),
        borderRadius: BorderRadius.circular(AppRadius.card),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(r.title, style: titleStyle(20)),
          const SizedBox(height: 10),
          _StorageNote(account: account),
          const SizedBox(height: 12),
          if (record.answered == 0)
            Text(r.empty, style: const TextStyle(fontSize: 14, color: AppColors.muted))
          else
            // 두 칸씩 두 줄, 칸은 폭을 반씩 나눠 씀
            for (var row = 0; row < stats.length; row += 2)
              Padding(
                padding: EdgeInsets.only(bottom: row + 2 < stats.length ? 8 : 0),
                child: Row(
                  children: [
                    for (final (i, (label, value)) in stats.sublist(row, row + 2).indexed) ...[
                      if (i > 0) const SizedBox(width: 8),
                      Expanded(
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                          decoration:
                              BoxDecoration(color: AppColors.surface, borderRadius: BorderRadius.circular(AppRadius.card)),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(label, style: const TextStyle(fontSize: 12, color: AppColors.muted)),
                              Text(value, style: titleStyle(22)),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
          const SizedBox(height: 14),
          Text(r.badgesTitle, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: AppColors.secondary)),
          const SizedBox(height: 8),
          for (final b in badgeStatus(record))
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Opacity(
                opacity: b.earned ? 1 : 0.55,
                child: Container(
                  key: Key('badge-${b.id.name}'),
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                  decoration: BoxDecoration(
                    color: b.earned ? AppColors.linen : null,
                    border: Border.all(color: b.earned ? AppColors.onggi.withValues(alpha: 0.3) : AppColors.line),
                    borderRadius: BorderRadius.circular(AppRadius.card),
                  ),
                  child: Row(
                    children: [
                      // 곳간 도장: 받은 배지는 옹기색 둥근 도장을 살짝 기울여 손으로 찍은 듯이(웹과 같음)
                      Transform.rotate(
                        angle: -0.1,
                        child: Container(
                          width: 44,
                          height: 44,
                          alignment: Alignment.center,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            border: Border.all(color: b.earned ? AppColors.onggi : AppColors.line, width: 2),
                          ),
                          child: Text(badgeIcons[b.id]!, style: const TextStyle(fontSize: 20)),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(r.badges[b.id]!.name, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
                            Text(r.badges[b.id]!.how, style: const TextStyle(fontSize: 12, color: AppColors.muted)),
                          ],
                        ),
                      ),
                      const SizedBox(width: 8),
                      Text(b.earned ? r.earned : r.progress(b.value, b.goal),
                          style: TextStyle(
                              fontSize: 12,
                              fontWeight: b.earned ? FontWeight.w700 : FontWeight.w400,
                              color: b.earned ? AppColors.onggi : AppColors.secondary)),
                    ],
                  ),
                ),
              ),
            ),
          if (record.answered > 0)
            Align(
              alignment: Alignment.centerLeft,
              child: TextButton(key: const Key('quiz-record-clear'), onPressed: onClear, child: Text(r.clear)),
            ),
        ],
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

/// 어디에 저장되는지: 기기에만(주황 테두리) · 계정에도(초록 테두리). 회원은 동의하고 켜고 끌 수 있습니다.
class _StorageNote extends StatelessWidget {
  const _StorageNote({required this.account});
  final _Account account;

  @override
  Widget build(BuildContext context) {
    final r = quizRecordTextOf(AppScope.of(context).guide.lang);
    final linked = account.linked;
    final color = linked ? AppColors.secondary : AppColors.primary;
    const muted = TextStyle(fontSize: 13, height: 1.45, color: AppColors.muted);
    return Container(
      key: Key(linked ? 'quiz-storage-linked' : 'quiz-storage-device'),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.07),
        border: Border.all(color: color.withValues(alpha: 0.6), width: 2),
        borderRadius: BorderRadius.circular(AppRadius.card),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(linked ? Icons.cloud_done_outlined : Icons.smartphone, color: color, size: 22),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(linked ? r.linkedTitle : r.deviceTitle, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
                const SizedBox(height: 4),
                Text(linked ? r.linkedBody : r.deviceBody, style: muted),
                if (!account.isMember) ...[
                  const SizedBox(height: 4),
                  Text(r.guestHint, style: muted),
                ],
                if (account.isMember && !linked) ...[
                  const SizedBox(height: 8),
                  Text(r.linkConsent, style: const TextStyle(fontSize: 12, height: 1.45)),
                  const SizedBox(height: 8),
                  FilledButton(key: const Key('quiz-link'), onPressed: account.busy ? null : account.onLink, child: Text(r.link)),
                ],
                if (linked)
                  TextButton(key: const Key('quiz-unlink'), onPressed: account.busy ? null : account.onUnlink, child: Text(r.unlink)),
                if (account.failed) ...[
                  const SizedBox(height: 4),
                  Text(r.syncFailed, style: const TextStyle(fontSize: 12, color: AppColors.primary)),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

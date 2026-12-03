// 배운 것 확인하기: 환경 맞히기 · 성분 맞히기 · 제철 맞히기 (웹의 components/Quiz.tsx).
// 답을 고르면 소개한 글 그대로 풀이를 보여 줍니다. 점수는 이 화면을 연 동안만 세고 저장하지 않아 "지금까지"라고 적습니다.
// 문제는 quiz.dart 가 지금 데이터로만 만듭니다. 문제는 "씨앗" 숫자로 정해서, 언어를 바꿔도 같은 문제가 그 언어 이름으로 다시 나옵니다.
// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'dart:math';

import '../i18n.dart';
import '../models/gotgan.dart';
import '../quiz.dart';
import '../theme.dart';
import 'state_views.dart';

class QuizView extends StatefulWidget {
  const QuizView({super.key, required this.regions, required this.t, required this.onSelectSpecialty, this.seed});
  final List<Region> regions;
  final Messages t;
  final ValueChanged<String> onSelectSpecialty;

  /// 테스트에서 문제를 고정하려고 넘깁니다. 없으면 열 때마다 다른 문제.
  final int? seed;

  @override
  State<QuizView> createState() => _QuizViewState();
}

class _QuizViewState extends State<QuizView> {
  QuizKind _kind = QuizKind.environment;
  late int _seed = widget.seed ?? Random().nextInt(1000000);
  String? _chosen;
  int _correct = 0;
  int _total = 0;

  void _choose(QuizQuestion q, String id) {
    if (_chosen != null) return;
    setState(() {
      _chosen = id;
      _total++;
      if (id == q.answerId) _correct++;
    });
  }

  void _next() => setState(() {
        _chosen = null;
        _seed++;
      });

  @override
  Widget build(BuildContext context) {
    final q = widget.t.learn.quiz;
    final question = makeQuestion(widget.regions, _kind, Random(_seed));
    // 환경 맞히기의 보기는 바람 · 흙 같은 값이라 그 언어 이름으로 바꿔 보여 줍니다.
    String label(QuizOption o) => question?.kind == QuizKind.environment ? widget.t.life.factor(o.label) : o.label;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        SectionHeader(title: q.title),
        if (_total > 0)
          Wrap(
            spacing: 8,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              Text(q.score(_correct, _total), style: const TextStyle(fontSize: 13, color: AppColors.muted)),
              TextButton(
                onPressed: () => setState(() {
                  _correct = 0;
                  _total = 0;
                }),
                child: Text(q.reset),
              ),
            ],
          ),
        const SizedBox(height: 10),
        NoteText(q.body),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final k in QuizKind.values)
              ChoiceChip(
                label: Text(q.kinds[k]!),
                selected: k == _kind,
                showCheckmark: false,
                onSelected: (_) {
                  _kind = k;
                  _next();
                },
              ),
          ],
        ),
        const SizedBox(height: 14),
        if (question == null)
          Text(q.none, style: const TextStyle(fontSize: 14, color: AppColors.muted))
        else
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(color: AppColors.surface, borderRadius: BorderRadius.circular(AppRadius.card)),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(q.ask(question.kind, question.subject), style: titleStyle(20)),
                const SizedBox(height: 12),
                for (final o in question.options) ...[
                  _OptionButton(
                    label: label(o),
                    // 고른 뒤: 정답은 바다색 테두리와 ✓, 틀리게 고른 것은 귤빛 테두리와 ✕ (색만으로 구분하지 않게)
                    state: _chosen == null
                        ? _OptionState.open
                        : o.id == question.answerId
                            ? _OptionState.answer
                            : o.id == _chosen
                                ? _OptionState.wrong
                                : _OptionState.other,
                    onTap: () => _choose(question, o.id),
                  ),
                  const SizedBox(height: 8),
                ],
                // 결과는 화면 읽기 프로그램에도 바로 읽히게 liveRegion 으로 둡니다.
                if (_chosen != null)
                  Semantics(
                    liveRegion: true,
                    child: Padding(
                      padding: const EdgeInsets.only(top: 4),
                      child: Wrap(
                        spacing: 12,
                        runSpacing: 6,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        children: [
                          Text(
                            _chosen == question.answerId
                                ? q.correct
                                : q.wrong(label(question.options.firstWhere((o) => o.id == question.answerId))),
                            style: TextStyle(
                              fontWeight: FontWeight.w700,
                              color: _chosen == question.answerId ? AppColors.secondary : AppColors.primary,
                            ),
                          ),
                          if (question.explain.isNotEmpty)
                            Container(
                              width: double.infinity,
                              padding: const EdgeInsets.only(left: 10),
                              decoration: const BoxDecoration(border: Border(left: BorderSide(color: AppColors.secondary, width: 2))),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(q.explain,
                                      style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: AppColors.secondary)),
                                  Text(question.explain, style: const TextStyle(fontSize: 14, height: 1.5)),
                                  if (question.kind == QuizKind.nutrient) NoteText(widget.t.detail.nutrientNote),
                                ],
                              ),
                            ),
                          TextButton(onPressed: () => widget.onSelectSpecialty(question.specialtyId), child: Text(q.learn)),
                          FilledButton(onPressed: _next, child: Text(q.next)),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
      ],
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

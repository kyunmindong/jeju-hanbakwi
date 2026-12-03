// 배운 것 확인하기: 지역 맞히기 · 재료 맞히기 · 제철 맞히기 (웹의 components/Quiz.tsx).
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
  QuizKind _kind = QuizKind.region;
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
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        SectionHeader(title: q.title, trailing: _total > 0 ? q.score(_correct, _total) : null),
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
                    label: o.label,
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
                                : q.wrong(question.options.firstWhere((o) => o.id == question.answerId).label),
                            style: TextStyle(
                              fontWeight: FontWeight.w700,
                              color: _chosen == question.answerId ? AppColors.secondary : AppColors.primary,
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

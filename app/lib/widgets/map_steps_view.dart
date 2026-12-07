// 지도 위 단계 안내 상자: 1 지역 → 2 특산물 → 3 자연 · 생활 이야기 → 4 만날 수 있는 곳 (웹 MapSteps.tsx 와 같음)
// 아무것도 고르지 않았으면 "이달의 제철로 시작"(추천 탐험 경로), 특산물을 골랐으면 "이야기 보기"(상세 화면).
// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../i18n.dart';
import '../map_steps.dart';
import '../models/gotgan.dart';
import '../theme.dart';

class MapStepsView extends StatelessWidget {
  const MapStepsView({
    super.key,
    required this.regions,
    required this.month,
    required this.regionId,
    required this.specialtyId,
    required this.lang,
    required this.onOpenSpecialty,
  });
  final List<Region> regions;
  final int month;
  final String? regionId;
  final String? specialtyId;
  final Lang lang;
  final ValueChanged<String> onOpenSpecialty;

  @override
  Widget build(BuildContext context) {
    final s = mapStepsOf(lang);
    final step = currentMapStep(regionId, specialtyId);
    final start = step == 1 ? suggestStart(regions, month) : null;
    return Container(
      key: const Key('map-steps'),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.surface,
        border: Border.all(color: AppColors.line),
        borderRadius: BorderRadius.circular(AppRadius.card),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(children: [
            const Icon(Icons.explore_outlined, size: 18, color: AppColors.primary),
            const SizedBox(width: 6),
            Text(s.title, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
          ]),
          const SizedBox(height: 10),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [
              for (var i = 0; i < s.steps.length; i++) _StepChip(n: i + 1, label: s.steps[i], now: i + 1 == step, done: i + 1 < step),
            ],
          ),
          const SizedBox(height: 10),
          Text(s.hints[step - 1], style: const TextStyle(fontSize: 13, color: AppColors.muted, height: 1.4)),
          if (start != null) ...[
            const SizedBox(height: 8),
            OutlinedButton(
              key: const Key('map-steps-start'),
              onPressed: () => onOpenSpecialty(start.specialtyId),
              child: Text(s.start(start.name)),
            ),
          ],
          if (step == 3 && specialtyId != null) ...[
            const SizedBox(height: 8),
            OutlinedButton(
              key: const Key('map-steps-story'),
              onPressed: () => onOpenSpecialty(specialtyId!),
              child: Text(s.story),
            ),
          ],
        ],
      ),
    );
  }
}

class _StepChip extends StatelessWidget {
  const _StepChip({required this.n, required this.label, required this.now, required this.done});
  final int n;
  final String label;
  final bool now, done;

  @override
  Widget build(BuildContext context) {
    final color = now ? AppColors.primary : (done ? AppColors.ink : AppColors.muted);
    return Semantics(
      selected: now,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
        decoration: BoxDecoration(
          color: now ? AppColors.primary.withValues(alpha: 0.1) : null,
          borderRadius: BorderRadius.circular(AppRadius.card),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            done
                ? Icon(Icons.check_circle_outline, size: 16, color: color)
                : Text('$n', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: color)),
            const SizedBox(width: 5),
            Text(label, style: TextStyle(fontSize: 13, color: color, fontWeight: now ? FontWeight.w700 : FontWeight.w400)),
          ],
        ),
      ),
    );
  }
}

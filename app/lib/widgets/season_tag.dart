// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../guide.dart';
import '../i18n.dart';
import '../theme.dart';

/// 특산물 이름 옆에 붙이는 제철 표시. "제철 12월~3월" 처럼 언제부터 언제까지인지 적고,
/// 지금이 제철이면 색을 채워 바로 눈에 띄게 합니다. [dark] 는 어두운 띠(이달의 제철) 위에서 쓸 때.
class SeasonTag extends StatelessWidget {
  const SeasonTag({super.key, required this.months, required this.month, required this.lang, this.dark = false});
  final List<int> months;
  final int month;
  final Lang lang;
  final bool dark;

  @override
  Widget build(BuildContext context) {
    final t = messagesOf(lang).season;
    // 일 년 내내 나는 것(오메기떡 · 흑돼지 등)은 "제철"이 아니라 "연중"으로, 강조하지 않음
    final yearRound = months.length >= 12;
    final now = !yearRound && isInSeason(months, month);
    // 지금이 제철이면 그 달의 계절색 이름표(곳간 항아리 이름표 모양), 아니면 옅은 테두리 알약
    final season = SeasonColors.forMonth(month);
    final (Color border, Color? fill, Color text) = now
        ? (season.tint, season.tint, season.deep)
        : dark
            ? (AppColors.sand.withValues(alpha: 0.4), null, AppColors.sand.withValues(alpha: 0.7))
            : (AppColors.line, null, AppColors.muted);
    final label = yearRound ? t.yearTag : t.tag(formatSeasonIn(months, lang));
    return Semantics(
      label: now ? '$label${t.nowSr}' : label,
      excludeSemantics: true,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
        decoration: BoxDecoration(
          color: fill,
          border: Border.all(color: border),
          borderRadius: now
              ? const BorderRadius.horizontal(left: Radius.circular(4), right: Radius.circular(AppRadius.pill))
              : BorderRadius.circular(AppRadius.pill),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (now) ...[
              // 이름표 끈 구멍
              Container(width: 5, height: 5, decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: text, width: 1.5))),
              const SizedBox(width: 5),
            ],
            Text(label, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w500, color: text)),
          ],
        ),
      ),
    );
  }
}

/// 1월~12월 막대. 제철인 달을 그 달의 계절색으로 채우고 이번 달에 테두리를 둘러 "언제부터 언제까지"를 그림으로 보여 줍니다.
class SeasonBar extends StatelessWidget {
  const SeasonBar({super.key, required this.months, required this.month, required this.lang});
  final List<int> months;
  final int month;
  final Lang lang;

  @override
  Widget build(BuildContext context) {
    final t = messagesOf(lang).season;
    return Semantics(
      label: t.barAria(formatSeasonIn(months, lang), month),
      excludeSemantics: true,
      child: Column(
        children: [
          Row(
            children: [
              for (var m = 1; m <= 12; m++)
                Expanded(
                  child: Container(
                    height: 8,
                    margin: const EdgeInsets.symmetric(horizontal: 1),
                    decoration: BoxDecoration(
                      color: months.contains(m) ? SeasonColors.forMonth(m).accent : AppColors.line,
                      borderRadius: BorderRadius.circular(2),
                      border: m == month ? Border.all(color: AppColors.primary, width: 2) : null,
                    ),
                  ),
                ),
            ],
          ),
          const SizedBox(height: 4),
          Row(
            children: [
              for (var m = 1; m <= 12; m++)
                Expanded(
                  child: Text(
                    '$m',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 10,
                      color: m == month ? AppColors.primary : AppColors.muted,
                      fontWeight: m == month ? FontWeight.w700 : FontWeight.w400,
                    ),
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }
}

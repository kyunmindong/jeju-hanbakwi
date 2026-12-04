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
    final (Color border, Color? fill, Color text) = dark
        ? (now
            ? (AppColors.catFruit, AppColors.catFruit, AppColors.basalt)
            : (AppColors.sand.withValues(alpha: 0.4), null, AppColors.sand.withValues(alpha: 0.7)))
        : (now ? (AppColors.secondary, AppColors.secondary, Colors.white) : (AppColors.line, null, AppColors.muted));
    final label = yearRound ? t.yearTag : t.tag(formatSeasonIn(months, lang));
    return Semantics(
      label: now ? '$label${t.nowSr}' : label,
      excludeSemantics: true,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
        decoration: BoxDecoration(
          color: fill,
          border: Border.all(color: border),
          borderRadius: BorderRadius.circular(AppRadius.pill),
        ),
        child: Text(label, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w500, color: text)),
      ),
    );
  }
}

/// 1월~12월 막대. 제철인 달을 채우고 이번 달에 테두리를 둘러 "언제부터 언제까지"를 그림으로 보여 줍니다.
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
                      color: months.contains(m) ? AppColors.secondary : AppColors.line,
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

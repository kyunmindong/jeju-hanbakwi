// 자료의 최신성 표시: 기준일 · 확인한 곳 한 줄(AsOfLine), 눈에 띄는 "바뀔 수 있어요" 안내 상자(ChangeNoteBox). 웹 Freshness.tsx 와 같음.
// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../fresh_i18n.dart';
import '../theme.dart';
import 'links.dart';

class AsOfLine extends StatelessWidget {
  const AsOfLine({super.key, required this.text, required this.date, this.sourceUrl = ''});
  final FreshText text;
  final String? date;
  final String sourceUrl;

  @override
  Widget build(BuildContext context) {
    const style = TextStyle(fontSize: 12, color: AppColors.muted);
    return Wrap(
      crossAxisAlignment: WrapCrossAlignment.center,
      spacing: 6,
      children: [
        const Icon(Icons.event_available_outlined, size: 13, color: AppColors.muted),
        Text(text.label(date), style: style),
        if (sourceUrl.isNotEmpty)
          InkWell(
            onTap: () => openExternal(sourceUrl),
            child: Text(text.source, style: style.copyWith(decoration: TextDecoration.underline)),
          ),
      ],
    );
  }
}

class ChangeNoteBox extends StatelessWidget {
  const ChangeNoteBox(this.text, {super.key});
  final String text;

  @override
  Widget build(BuildContext context) => Container(
        width: double.infinity,
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
        decoration: BoxDecoration(
          color: AppColors.catFruit.withValues(alpha: 0.25),
          border: Border.all(color: AppColors.catFruit),
          borderRadius: BorderRadius.circular(10),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Padding(padding: EdgeInsets.only(top: 1), child: Icon(Icons.info_outline, size: 15, color: AppColors.primary)),
            const SizedBox(width: 8),
            Expanded(child: Text(text, style: const TextStyle(fontSize: 12, height: 1.45, color: AppColors.ink))),
          ],
        ),
      );
}

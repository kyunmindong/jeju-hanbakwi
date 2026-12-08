// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../controllers/guide_controller.dart';
import '../i18n.dart';
import '../theme.dart';

/// 서버에서 데이터를 받기 전 · 받지 못했을 때 · 받았는데 비었을 때 보여 주는 안내.
/// 서버가 꺼져 있어도 화면이 하얗게 비지 않고 무슨 일인지와 할 수 있는 일을 알려 줍니다.
/// 보여 줄 것이 없으면(불러왔고 비어 있지 않음) null 을 돌려줍니다.
Widget? loadStateView({required LoadStatus status, required bool empty, required VoidCallback onRetry, required LoadText t}) {
  return switch (status) {
    LoadStatus.loading => _StateBox(
        title: t.loading,
        body: t.wait,
        leading: const CircularProgressIndicator(),
      ),
    LoadStatus.error => _StateBox(
        title: t.errorTitle,
        body: t.errorBody,
        leading: const Icon(Icons.cloud_off, size: 40, color: AppColors.muted),
        action: FilledButton(onPressed: onRetry, child: Text(t.retry)),
      ),
    LoadStatus.ready when empty => _StateBox(
        title: t.emptyTitle,
        body: t.emptyBody,
        leading: const Icon(Icons.inventory_2_outlined, size: 40, color: AppColors.muted),
      ),
    LoadStatus.ready => null,
  };
}

class _StateBox extends StatelessWidget {
  const _StateBox({required this.title, required this.body, required this.leading, this.action});
  final String title;
  final String body;
  final Widget leading;
  final Widget? action;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Container(
          padding: const EdgeInsets.all(28),
          decoration: BoxDecoration(
            color: AppColors.surface,
            border: Border.all(color: AppColors.line),
            borderRadius: BorderRadius.circular(AppRadius.card),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              leading,
              const SizedBox(height: 16),
              Text(title, textAlign: TextAlign.center, style: titleStyle(20)),
              const SizedBox(height: 8),
              Text(body, textAlign: TextAlign.center, style: const TextStyle(color: AppColors.muted)),
              if (action != null) ...[const SizedBox(height: 16), action!],
            ],
          ),
        ),
      ),
    );
  }
}

/// 구역 제목: 큰 제목 + 오른쪽 개수, 아래 진한 줄. (웹의 "border-b border-ink" 제목 줄)
class SectionHeader extends StatelessWidget {
  const SectionHeader({super.key, required this.title, this.trailing, this.dark = false});
  final String title;
  final String? trailing;
  final bool dark;

  @override
  Widget build(BuildContext context) {
    final color = dark ? AppColors.sand : AppColors.ink;
    return Container(
      padding: const EdgeInsets.only(bottom: 10),
      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: color))),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          Expanded(child: Text(title, style: titleStyle(24, color: color))),
          if (trailing != null)
            Text(trailing!, style: TextStyle(fontSize: 13, color: dark ? AppColors.sand.withValues(alpha: 0.7) : AppColors.muted)),
        ],
      ),
    );
  }
}

/// 넓은 화면(태블릿·웹)에서 내용이 너무 퍼지지 않게 가운데로 모아 줍니다.
class CenteredBody extends StatelessWidget {
  const CenteredBody({super.key, required this.child, this.maxWidth = 760});
  final Widget child;
  final double maxWidth;

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: Alignment.topCenter,
      child: ConstrainedBox(constraints: BoxConstraints(maxWidth: maxWidth), child: child),
    );
  }
}

/// 밭담 띠: 크기가 다른 현무암을 쌓은 듯한 구역 나눔(웹의 .batdam 과 같은 모양).
class Batdam extends StatelessWidget {
  const Batdam({super.key});

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
        child: SizedBox(height: 18, width: double.infinity, child: CustomPaint(painter: _BatdamPainter())),
      );
}

class _BatdamPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final big = Paint()..color = AppColors.basalt.withValues(alpha: 0.45);
    final small = Paint()..color = AppColors.muted.withValues(alpha: 0.45);
    for (double x = 0; x < size.width; x += 34) {
      canvas.drawOval(Rect.fromCenter(center: Offset(x + 10, 9), width: 28, height: 14), big);
      canvas.drawOval(Rect.fromCenter(center: Offset(x + 27, 10), width: 18, height: 12), small);
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

/// 작은 회색 안내 글.
class NoteText extends StatelessWidget {
  const NoteText(this.text, {super.key, this.color = AppColors.muted});
  final String text;
  final Color color;

  @override
  Widget build(BuildContext context) => Text(text, style: TextStyle(fontSize: 11, color: color, height: 1.4));
}

/// 종류 색 점(지도 핀과 같은 색).
class KindDot extends StatelessWidget {
  const KindDot(this.kind, {super.key, this.size = 10});
  final String kind;
  final double size;

  @override
  Widget build(BuildContext context) => Container(
        width: size,
        height: size,
        decoration: BoxDecoration(color: AppColors.pin(kind), shape: BoxShape.circle),
      );
}

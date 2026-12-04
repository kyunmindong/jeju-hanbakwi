// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../controllers/guide_controller.dart' show LoadStatus;
import '../i18n.dart';
import '../member.dart';
import '../theme.dart';

/// 개인정보 처리방침 전체. 본문은 서버가 주는 한국어 원문 그대로이고, 다른 언어에서는 그 사실을 위에 알립니다.
class PrivacyScreen extends StatefulWidget {
  const PrivacyScreen({super.key});

  @override
  State<PrivacyScreen> createState() => _PrivacyScreenState();
}

class _PrivacyScreenState extends State<PrivacyScreen> {
  @override
  void initState() {
    super.initState();
    // 첫 그리기가 끝난 뒤 부릅니다(그리는 중에 알림이 가면 오류).
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) AppScope.of(context).member.loadPrivacy();
    });
  }

  @override
  Widget build(BuildContext context) {
    final scope = AppScope.of(context);
    return ListenableBuilder(
      listenable: Listenable.merge([scope.guide, scope.member]),
      builder: (context, _) {
        final t = scope.guide.t;
        final member = scope.member;
        return Scaffold(
          appBar: AppBar(title: Text(t.member.policyTitle)),
          body: privacyLoadView(
                status: member.privacyStatus,
                t: t,
                onRetry: () => member.loadPrivacy(force: true),
              ) ??
              ListView(
                padding: const EdgeInsets.all(20),
                children: [
                  KoreanOriginalNote(text: t.member.koreanOriginal),
                  PrivacyDocView(doc: member.privacy!.policy),
                ],
              ),
        );
      },
    );
  }
}

/// 처리방침을 받는 중 · 실패일 때의 작은 안내. 받았으면 null.
Widget? privacyLoadView({required LoadStatus status, required Messages t, required VoidCallback onRetry}) =>
    switch (status) {
      LoadStatus.loading => const Padding(
          padding: EdgeInsets.all(24),
          child: Center(child: CircularProgressIndicator()),
        ),
      LoadStatus.error => Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(t.load.errorTitle, style: titleStyle(16), textAlign: TextAlign.center),
              const SizedBox(height: 12),
              FilledButton(onPressed: onRetry, child: Text(t.load.retry)),
            ],
          ),
        ),
      LoadStatus.ready => null,
    };

/// 한국어가 아닐 때 "아래는 한국어 원문" 안내 줄. 한국어(빈 글)면 아무것도 그리지 않습니다.
class KoreanOriginalNote extends StatelessWidget {
  const KoreanOriginalNote({super.key, required this.text});
  final String text;

  @override
  Widget build(BuildContext context) {
    if (text.isEmpty) return const SizedBox.shrink();
    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.secondary.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(AppRadius.card),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(Icons.translate, size: 18, color: AppColors.secondary),
          const SizedBox(width: 8),
          Expanded(child: Text(text, style: const TextStyle(fontSize: 13, color: AppColors.ink))),
        ],
      ),
    );
  }
}

/// 처리방침 · 동의서 한 편을 제목 · 묶음 제목 · 줄로 그립니다. "- " 로 시작하는 줄은 점 목록으로.
class PrivacyDocView extends StatelessWidget {
  const PrivacyDocView({super.key, required this.doc});
  final PrivacyDoc doc;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(doc.title, style: titleStyle(18)),
        for (final s in doc.sections) ...[
          const SizedBox(height: 14),
          Text(s.heading, style: titleStyle(15)),
          const SizedBox(height: 4),
          for (final line in s.lines) _DocLine(line),
        ],
      ],
    );
  }
}

class _DocLine extends StatelessWidget {
  const _DocLine(this.line);
  final String line;

  @override
  Widget build(BuildContext context) {
    const style = TextStyle(fontSize: 14, height: 1.5, color: AppColors.ink);
    if (!line.startsWith('- ')) {
      return Padding(padding: const EdgeInsets.only(top: 2), child: Text(line, style: style));
    }
    return Padding(
      padding: const EdgeInsets.only(top: 2, left: 4),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('•  ', style: style),
          Expanded(child: Text(line.substring(2), style: style)),
        ],
      ),
    );
  }
}

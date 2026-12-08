// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../fresh_i18n.dart';
import '../guide.dart';
import '../i18n.dart';
import '../models/gotgan.dart';
import '../theme.dart';
import '../widgets/fresh_parts.dart';
import '../widgets/photo_views.dart';
import '../widgets/season_tag.dart';
import '../widgets/state_views.dart';
import '../widgets/travel_parts.dart';
import 'navigation.dart';

/// 특산물 상세: 사진(맛·느낌) · 소개 다음에 배우는 순서대로 다섯 단계 (웹의 components/SpecialtyDetail.tsx 와 같은 순서).
/// ① 어디서 날까(지역 · 제철) → ② 왜 거기서 날까(지역의 자연환경) → ③ 어떻게 써 왔을까(제주의 생활과 역사)
/// → ④ 요즘은 어떻게 즐길까(음식 · 가공 특산품) → ⑤ 더 알아보기(체험 · 직접 만나 보는 곳 · 퀴즈 · 성분 참고).
/// 단계 제목은 첫 화면의 "이렇게 배워요"와 같은 글이고, 데이터가 없는 단계는 지어내지 않고 "정보 준비 중"으로 둡니다.
/// 판매 화면이 아니라 소개 화면이라 주문·담기 기능은 두지 않습니다.
class SpecialtyDetailScreen extends StatefulWidget {
  const SpecialtyDetailScreen({super.key});

  @override
  State<SpecialtyDetailScreen> createState() => _SpecialtyDetailScreenState();
}

class _SpecialtyDetailScreenState extends State<SpecialtyDetailScreen> {
  // "지도에서 보기"로 떠날 때는 고른 특산물을 남겨 두어, 지도에서 그 특산물의 장소들이 크게 보이게 합니다.
  bool _toMap = false;

  @override
  Widget build(BuildContext context) {
    final guide = AppScope.of(context).guide;
    return PopScope(
      // 뒤로 가기는 웹의 "상세 닫기"(X)와 같습니다.
      onPopInvokedWithResult: (didPop, _) {
        if (didPop && !_toMap) guide.closeSpecialty();
      },
      child: ListenableBuilder(
        listenable: guide,
        builder: (context, _) {
          final s = guide.specialty;
          final r = guide.region;
          return Scaffold(
            appBar: AppBar(title: Text(s?.name ?? guide.t.brand.name)),
            body: (s == null || r == null)
                ? loadStateView(status: guide.status, empty: true, onRetry: guide.load, t: guide.t.load)
                : CenteredBody(
                    child: _DetailBody(
                      region: r,
                      specialty: s,
                      places: placesFor(guide.places, s.id),
                      month: guide.month,
                      lang: guide.lang,
                      onSelectPlace: (id) {
                        _toMap = true;
                        showPlaceOnMap(context, id);
                      },
                      onQuiz: () {
                        _toMap = true;
                        showQuiz(context);
                      },
                    ),
                  ),
          );
        },
      ),
    );
  }
}

class _DetailBody extends StatelessWidget {
  const _DetailBody({
    required this.region,
    required this.specialty,
    required this.places,
    required this.month,
    required this.lang,
    required this.onSelectPlace,
    required this.onQuiz,
  });
  final Region region;
  final Specialty specialty;
  final List<Place> places;
  final int month;
  final Lang lang;
  final ValueChanged<String> onSelectPlace;
  final VoidCallback onQuiz;

  @override
  Widget build(BuildContext context) {
    final t = messagesOf(lang);
    final d = t.detail;
    final learn = t.learn;
    final s = specialty;
    // 단계 제목은 특산물 종류에 맞춰 고릅니다(예: 수산물은 "어디서 잡힐까", 음식은 "어떻게 이 지역 음식이 되었을까").
    final steps = learn.detailSteps[stepGroupOf(s.category, s.id)]!;
    final env = environmentFor(region, s.id);
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 40),
      children: [
        SpecialtyPhoto(specialty: s, lang: lang),
        const SizedBox(height: 20),
        Text('${region.name} · ${t.category(s.category)}',
            style: const TextStyle(fontSize: 11, letterSpacing: 1.5, color: AppColors.muted)),
        const SizedBox(height: 6),
        Wrap(
          spacing: 10,
          runSpacing: 6,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [Text(s.name, style: titleStyle(30)), SeasonTag(months: s.seasonMonths, month: month, lang: lang)],
        ),
        const SizedBox(height: 10),
        Text(s.story, style: const TextStyle(fontSize: 16, height: 1.6)),

        // ① 어디서 날까
        _Step(n: 1, title: steps[0]),
        NoteText(learn.whereLabel),
        const SizedBox(height: 2),
        Text.rich(TextSpan(children: [
          TextSpan(text: region.name, style: titleStyle(22)),
          TextSpan(text: '  · ${region.city}', style: const TextStyle(fontSize: 14, color: AppColors.muted)),
        ])),
        const SizedBox(height: 4),
        Text(region.summary, style: const TextStyle(fontSize: 14, height: 1.5, color: AppColors.muted)),
        const SizedBox(height: 14),
        NoteText(d.seasonLegend),
        const SizedBox(height: 6),
        SeasonBar(months: s.seasonMonths, month: month, lang: lang),
        const SizedBox(height: 8),
        ChangeNoteBox(freshOf(lang).season),

        // ② 왜 거기서 날까: 이 특산물을 직접 말하는 환경 글을 먼저, 지역의 나머지 글은 접어 둠(지역 설명을 그대로 되풀이하지 않게)
        _Step(n: 2, title: steps[1]),
        if (region.environment.isEmpty)
          _Pending(learn.pending)
        else if (env.linked.isNotEmpty) ...[
          EnvironmentList(items: env.linked, t: t),
          if (env.others.isNotEmpty)
            Theme(
              data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
              child: ExpansionTile(
                key: const Key('why-more'),
                tilePadding: EdgeInsets.zero,
                childrenPadding: const EdgeInsets.only(bottom: 8),
                title: Text(learn.whyMore(region.name), style: const TextStyle(fontSize: 13, color: AppColors.muted)),
                children: [Opacity(opacity: 0.8, child: EnvironmentList(items: env.others, t: t))],
              ),
            ),
        ] else ...[
          EnvironmentList(items: region.environment, t: t),
          NoteText(learn.whyNote(region.name)),
        ],

        // ③ 어떻게 써 왔을까
        _Step(n: 3, title: steps[2]),
        if (s.history.trim().isEmpty)
          _Pending(learn.pending)
        else
          Text(s.history, style: titleStyle(17).copyWith(fontWeight: FontWeight.w400, height: 1.6)),

        // ④ 요즘은 어떻게 즐길까
        _Step(n: 4, title: steps[3]),
        NoteText(d.productsTitle(shortName(s.name), s.products.length)),
        if (s.products.isEmpty) _Pending(learn.pending),
        for (final p in s.products) ...[
          const SizedBox(height: 16),
          ProductPhoto(productId: p.id, category: s.category, lang: lang),
          const SizedBox(height: 8),
          Text(p.name, style: titleStyle(19)),
          const SizedBox(height: 6),
          Text(p.description, style: const TextStyle(fontSize: 14, height: 1.5)),
          const SizedBox(height: 8),
          Container(
            padding: const EdgeInsets.only(left: 12),
            decoration: BoxDecoration(border: Border(left: BorderSide(color: AppColors.gam.withValues(alpha: 0.5), width: 2))),
            child: Text(p.history, style: const TextStyle(fontSize: 14, height: 1.5, color: AppColors.muted)),
          ),
        ],

        // ⑤ 더 알아보기: 체험 · 직접 만나 보는 곳 · 퀴즈 · 성분(참고)
        _Step(n: 5, title: learn.more),
        _SubTitle(icon: Icons.back_hand_outlined, text: d.experience),
        if (s.experiences.isEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: Text(d.noExperience, style: const TextStyle(fontSize: 14, color: AppColors.muted)),
          )
        else
          for (final e in s.experiences)
            Container(
              padding: const EdgeInsets.symmetric(vertical: 12),
              decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: AppColors.line))),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(e.name, style: titleStyle(17)),
                  const SizedBox(height: 2),
                  Text(e.description, style: const TextStyle(fontSize: 14, color: AppColors.muted, height: 1.5)),
                  const SizedBox(height: 4),
                  Row(
                    children: [
                      Text(priceText(e.price, lang), style: const TextStyle(fontSize: 13, color: AppColors.muted)),
                      const SizedBox(width: 12),
                      const Icon(Icons.schedule, size: 14, color: AppColors.muted),
                      const SizedBox(width: 4),
                      Text(e.duration, style: const TextStyle(fontSize: 13, color: AppColors.muted)),
                    ],
                  ),
                  const SizedBox(height: 4),
                  AsOfLine(text: freshOf(lang), date: e.checkedOn, sourceUrl: e.sourceUrl),
                ],
              ),
            ),
        const SizedBox(height: 24),
        _SubTitle(icon: Icons.storefront_outlined, text: d.places),
        if (places.isEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: Text(d.noPlaces, style: const TextStyle(fontSize: 14, color: AppColors.muted)),
          )
        else
          for (final pl in places)
            InkWell(
              onTap: () => onSelectPlace(pl.id),
              child: Container(
                padding: const EdgeInsets.symmetric(vertical: 12),
                decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: AppColors.line))),
                child: Row(
                  children: [
                    KindDot(pl.kind),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(pl.name, style: titleStyle(17)),
                          Text('${t.kind(pl.kind)} · ${pl.area}',
                              style: const TextStyle(fontSize: 12, color: AppColors.muted)),
                        ],
                      ),
                    ),
                    Tooltip(message: d.viewOnMap, child: const Icon(Icons.map_outlined, size: 20, color: AppColors.muted)),
                  ],
                ),
              ),
            ),
        const SizedBox(height: 8),
        NoteText(d.pinNote),
        const SizedBox(height: 16),
        Align(
          alignment: Alignment.centerLeft,
          child: OutlinedButton.icon(
            onPressed: onQuiz,
            icon: const Icon(Icons.quiz_outlined, size: 16),
            label: Text(learn.quizLink),
          ),
        ),
        const SizedBox(height: 16),
        // 성분은 배우는 흐름의 중심이 아니라 참고 정보라, 접어 두고 "치료 효과가 아님" 안내를 함께 둡니다.
        Theme(
          data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
          child: ExpansionTile(
            tilePadding: EdgeInsets.zero,
            childrenPadding: const EdgeInsets.only(bottom: 8),
            expandedCrossAxisAlignment: CrossAxisAlignment.start,
            title: Text(learn.nutrientsMore, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
            children: [
              NoteText(d.nutrients),
              const SizedBox(height: 6),
              _NutrientList(items: s.nutrients),
              for (final p in s.products.where((p) => p.nutrients.isNotEmpty)) ...[
                NoteText(p.name),
                const SizedBox(height: 4),
                _NutrientList(items: p.nutrients, compact: true),
              ],
              NoteText(d.nutrientNote),
            ],
          ),
        ),
      ],
    );
  }
}

/// 배우는 단계 하나의 머리글: 동그라미 번호 + 질문 제목. 앞에 넉넉한 틈을 둡니다.
class _Step extends StatelessWidget {
  const _Step({required this.n, required this.title});
  final int n;
  final String title;

  /// 단계 번호 테두리 색(작은 숫자는 대비를 지키려고 먹색): 어디서 · 왜(자연) = 밭담 이끼, 어떻게 써 왔나(전통) = 갈옷 감물, 요즘 = 이번 달 계절색(웹과 같음)
  Color get _tone => switch (n) {
        1 || 2 => AppColors.moss,
        3 => AppColors.gam,
        4 => SeasonColors.now.accent,
        _ => AppColors.ink,
      };

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 36, bottom: 12),
      child: Container(
        padding: const EdgeInsets.only(bottom: 8),
        decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: AppColors.line))),
        child: Row(
          children: [
            Container(
              width: 26,
              height: 26,
              alignment: Alignment.center,
              decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: _tone, width: 2)),
              child: Text('$n', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
            ),
            const SizedBox(width: 10),
            Expanded(child: Semantics(header: true, child: Text(title, style: titleStyle(20)))),
          ],
        ),
      ),
    );
  }
}

class _Pending extends StatelessWidget {
  const _Pending(this.text);
  final String text;

  @override
  Widget build(BuildContext context) => Text(text, style: const TextStyle(fontSize: 14, color: AppColors.muted));
}

class _SubTitle extends StatelessWidget {
  const _SubTitle({required this.icon, required this.text});
  final IconData icon;
  final String text;

  @override
  Widget build(BuildContext context) => Row(
        children: [
          Icon(icon, size: 16),
          const SizedBox(width: 6),
          Text(text, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
        ],
      );
}

class _NutrientList extends StatelessWidget {
  const _NutrientList({required this.items, this.compact = false});
  final List<Nutrient> items;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final size = compact ? 12.0 : 14.0;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        for (final n in items)
          Padding(
            padding: EdgeInsets.only(bottom: compact ? 4 : 10),
            child: Text.rich(
              TextSpan(
                style: TextStyle(fontSize: size, height: 1.5),
                children: [
                  TextSpan(text: n.name, style: const TextStyle(fontWeight: FontWeight.w700, color: AppColors.secondary)),
                  TextSpan(text: ' — ${n.effect}', style: const TextStyle(color: AppColors.muted)),
                ],
              ),
            ),
          ),
      ],
    );
  }
}

// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../guide.dart';
import '../i18n.dart';
import '../models/gotgan.dart';
import '../theme.dart';
import '../widgets/photo_views.dart';
import '../widgets/season_tag.dart';
import '../widgets/state_views.dart';
import 'navigation.dart';

/// 특산물 상세: 사진(맛·느낌) → 소개·제철 막대 → 제주의 역사 → 몸에 좋은 성분 → 가공 특산품 → 체험 → 만날 수 있는 곳.
/// 판매 화면이 아니라 소개 화면이라 주문·담기 기능은 두지 않습니다. (웹의 components/SpecialtyDetail.tsx)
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
  });
  final Region region;
  final Specialty specialty;
  final List<Place> places;
  final int month;
  final Lang lang;
  final ValueChanged<String> onSelectPlace;

  @override
  Widget build(BuildContext context) {
    final t = messagesOf(lang);
    final d = t.detail;
    final s = specialty;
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
        Text(s.story, style: const TextStyle(fontSize: 15, height: 1.6)),
        const SizedBox(height: 14),
        NoteText(d.seasonLegend),
        const SizedBox(height: 6),
        SeasonBar(months: s.seasonMonths, month: month, lang: lang),
        const SizedBox(height: 28),
        _SubTitle(icon: Icons.account_balance_outlined, text: d.history),
        const SizedBox(height: 8),
        Text(s.history, style: titleStyle(17).copyWith(fontWeight: FontWeight.w400, height: 1.6)),
        const SizedBox(height: 28),
        _SubTitle(icon: Icons.auto_awesome_outlined, text: d.nutrients),
        const SizedBox(height: 8),
        _NutrientList(items: s.nutrients),
        const SizedBox(height: 6),
        NoteText(d.nutrientNote),
        const SizedBox(height: 36),
        SectionHeader(title: d.productsTitle(shortName(s.name)), trailing: d.count(s.products.length)),
        for (final p in s.products) ...[
          const SizedBox(height: 20),
          ProductPhoto(productId: p.id, category: s.category, lang: lang),
          const SizedBox(height: 8),
          Text(p.name, style: titleStyle(19)),
          const SizedBox(height: 6),
          Text(p.description, style: const TextStyle(fontSize: 14, height: 1.5)),
          const SizedBox(height: 8),
          Container(
            padding: const EdgeInsets.only(left: 12),
            decoration: const BoxDecoration(border: Border(left: BorderSide(color: AppColors.line, width: 2))),
            child: Text(p.history, style: const TextStyle(fontSize: 14, height: 1.5, color: AppColors.muted)),
          ),
          const SizedBox(height: 8),
          _NutrientList(items: p.nutrients, compact: true),
        ],
        const SizedBox(height: 36),
        SectionHeader(title: d.experience),
        if (s.experiences.isEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 12),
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
                      Text(d.price(formatWon(e.price, lang)), style: const TextStyle(fontSize: 13, color: AppColors.muted)),
                      const SizedBox(width: 12),
                      const Icon(Icons.schedule, size: 14, color: AppColors.muted),
                      const SizedBox(width: 4),
                      Text(e.duration, style: const TextStyle(fontSize: 13, color: AppColors.muted)),
                    ],
                  ),
                ],
              ),
            ),
        const SizedBox(height: 36),
        SectionHeader(title: d.places),
        if (places.isEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 12),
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
      ],
    );
  }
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

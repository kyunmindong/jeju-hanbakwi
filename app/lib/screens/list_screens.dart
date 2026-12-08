// 목록 탭 세 개: 이달의 제철(+축제 달력) · 모든 특산물 · 만날 수 있는 곳.
// 특산물을 누르면 상세로, 장소를 누르면 지도 탭에서 그 핀을 고릅니다. (웹의 SeasonBand · AllSpecialties · AllPlaces)
// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../fresh_i18n.dart';
import '../guide.dart';
import '../theme.dart';
import '../travel.dart';
import '../widgets/festival_calendar.dart';
import '../widgets/fresh_parts.dart';
import '../widgets/guide_parts.dart';
import '../widgets/season_tag.dart';
import '../widgets/state_views.dart';
import '../widgets/travel_parts.dart';
import 'navigation.dart';

/// "이달의 제철" — 현무암색 바탕. 이번 달에 나는 특산물(일 년 내내 나는 것은 빼고)을 보여 주고,
/// 그 아래 밝은 바탕에 축제 달력을 둡니다. (웹은 제철 띠 바로 아래에 축제 달력이 있습니다)
class SeasonScreen extends StatelessWidget {
  const SeasonScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final scope = AppScope.of(context);
    final guide = scope.guide;
    return ListenableBuilder(
      listenable: guide,
      builder: (context, _) {
        final t = guide.t.season;
        // 학습 안내자가 다른 달을 골랐으면 그 달(제목도 "n월이 제철"), 아니면 이번 달
        final shown = guide.seasonMonth;
        final picked = shown != guide.month;
        final items = inSeason(guide.regions, shown);
        final faint = AppColors.sand.withValues(alpha: 0.65);
        // padding 을 비워 두면 ListView 가 떠 있는 머리말 높이(MediaQuery 위쪽 여백)만큼 알아서 띄웁니다.
        return ListView(
          children: [
            Container(
              color: AppColors.basalt,
              padding: const EdgeInsets.fromLTRB(16, 28, 16, 32),
              child: CenteredBody(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(t.monthOf(shown), style: TextStyle(fontSize: 12, letterSpacing: 1.5, color: SeasonColors.forMonth(shown).tint)),
                    const SizedBox(height: 8),
                    Text(picked ? t.pickedTitle(shown) : t.title, style: titleStyle(28, color: AppColors.sand)),
                    const SizedBox(height: 6),
                    Text(picked ? t.pickedBody : t.body, style: TextStyle(fontSize: 14, color: faint)),
                    const SizedBox(height: 4),
                    Text(freshOf(guide.lang).season, style: TextStyle(fontSize: 12, color: faint)),
                    if (picked)
                      TextButton(
                        onPressed: guide.resetSeason,
                        style: TextButton.styleFrom(foregroundColor: AppColors.sand, padding: EdgeInsets.zero),
                        child: Text(t.backToNow),
                      ),
                    const SizedBox(height: 20),
                    if (items.isEmpty)
                      Text(t.none, style: TextStyle(fontSize: 14, color: faint))
                    else
                      for (final x in items)
                        InkWell(
                          onTap: () => openSpecialty(context, x.specialty.id),
                          child: Container(
                            padding: const EdgeInsets.symmetric(vertical: 16),
                            decoration: BoxDecoration(
                              border: Border(bottom: BorderSide(color: AppColors.sand.withValues(alpha: 0.2))),
                            ),
                            child: Row(
                              children: [
                                Expanded(
                                  child: Wrap(
                                    spacing: 8,
                                    runSpacing: 4,
                                    crossAxisAlignment: WrapCrossAlignment.center,
                                    children: [
                                      Text(x.specialty.name, style: titleStyle(19, color: AppColors.sand)),
                                      SeasonTag(
                                        months: x.specialty.seasonMonths,
                                        month: guide.month,
                                        lang: guide.lang,
                                        dark: true,
                                      ),
                                    ],
                                  ),
                                ),
                                const SizedBox(width: 8),
                                Text(x.region.name, style: TextStyle(fontSize: 12, color: faint)),
                              ],
                            ),
                          ),
                        ),
                  ],
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 32, 16, 32),
              child: CenteredBody(
                child: FestivalCalendar(
                  events: scope.events,
                  regions: guide.regions,
                  today: guide.today,
                  lang: guide.lang,
                  onSelectSpecialty: (id) => openSpecialty(context, id),
                  onShowOnMap: (regionId, placeId) => showRegionOnMap(context, regionId, placeId),
                ),
              ),
            ),
          ],
        );
      },
    );
  }
}

/// 모든 특산물: 분류별 묶음과 개수. 지도를 거치지 않고 바로 고를 수 있게 합니다.
class AllSpecialtiesScreen extends StatelessWidget {
  const AllSpecialtiesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final guide = AppScope.of(context).guide;
    return ListenableBuilder(
      listenable: guide,
      builder: (context, _) {
        final t = guide.t;
        final all = allSpecialties(guide.regions);
        return ListView(
          // 떠 있는 머리말 높이만큼 더 띄웁니다(home_shell).
          padding: EdgeInsets.fromLTRB(16, 28 + MediaQuery.paddingOf(context).top, 16, 32),
          children: [
            CenteredBody(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  SectionHeader(title: t.allTitle, trailing: t.allCount(all.length)),
                  for (final group in categoryGroups(guide.regions)) ...[
                    const SizedBox(height: 24),
                    Container(
                      padding: const EdgeInsets.only(bottom: 6),
                      decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: AppColors.line))),
                      child: Row(
                        children: [
                          Expanded(
                            child: Text(group.categories.map(t.category).join(' · '),
                                style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
                          ),
                          Text('${group.count}', style: const TextStyle(fontSize: 14, color: AppColors.muted)),
                        ],
                      ),
                    ),
                    for (final x in all.where((x) => group.categories.contains(x.specialty.category)))
                      InkWell(
                        onTap: () => openSpecialty(context, x.specialty.id),
                        child: Padding(
                          padding: const EdgeInsets.symmetric(vertical: 10),
                          child: Row(
                            children: [
                              Expanded(
                                child: Wrap(
                                  spacing: 8,
                                  runSpacing: 4,
                                  crossAxisAlignment: WrapCrossAlignment.center,
                                  children: [
                                    Text(x.specialty.name, style: titleStyle(17)),
                                    SeasonTag(months: x.specialty.seasonMonths, month: guide.month, lang: guide.lang),
                                  ],
                                ),
                              ),
                              const SizedBox(width: 8),
                              // 여러 분류를 모은 묶음에서는 어느 분류인지도 적습니다.
                              Text(
                                group.categories.length > 1 ? '${t.category(x.specialty.category)} · ${x.region.name}' : x.region.name,
                                style: const TextStyle(fontSize: 12, color: AppColors.muted),
                              ),
                            ],
                          ),
                        ),
                      ),
                  ],
                ],
              ),
            ),
          ],
        );
      },
    );
  }
}

/// 만날 수 있는 곳 전체 목록. 범례와 같은 종류 거르기와 "차 없이 갈 수 있는 곳만" 거르기를 쓰고, 누르면 지도에서 그 핀을 고릅니다.
class PlacesScreen extends StatelessWidget {
  const PlacesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final guide = AppScope.of(context).guide;
    return ListenableBuilder(
      listenable: guide,
      builder: (context, _) {
        final t = guide.t;
        final shown = placesWithoutCar(placesOfKind(guide.places, guide.kind), guide.carFreeOnly);
        return ListView(
          // 떠 있는 머리말 높이만큼 더 띄웁니다(home_shell).
          padding: EdgeInsets.fromLTRB(16, 28 + MediaQuery.paddingOf(context).top, 16, 32),
          children: [
            CenteredBody(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  SectionHeader(title: t.placesTitle, trailing: t.placesCount(shown.length)),
                  const SizedBox(height: 14),
                  MapLegend(kind: guide.kind, onToggle: guide.toggleKind, t: t),
                  CheckboxListTile(
                    value: guide.carFreeOnly,
                    onChanged: (_) => guide.toggleCarFree(),
                    title: Text(t.travel.carFreeOnly, style: const TextStyle(fontSize: 14)),
                    controlAffinity: ListTileControlAffinity.leading,
                    contentPadding: EdgeInsets.zero,
                    dense: true,
                    activeColor: AppColors.secondary,
                  ),
                  for (final p in shown)
                    InkWell(
                      onTap: () => showPlaceOnMap(context, p.id),
                      child: Container(
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: AppColors.line))),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Wrap(
                              spacing: 8,
                              crossAxisAlignment: WrapCrossAlignment.center,
                              children: [
                                KindDot(p.kind),
                                Text(p.name, style: titleStyle(17)),
                                Text('${t.kind(p.kind)} · ${p.area}',
                                    style: const TextStyle(fontSize: 12, color: AppColors.muted)),
                              ],
                            ),
                            const SizedBox(height: 4),
                            Text(p.description, style: const TextStyle(fontSize: 14, color: AppColors.muted, height: 1.5)),
                            const SizedBox(height: 4),
                            Text(
                              p.specialtyIds.map((id) => specialtyName(guide.regions, id)).join(' · '),
                              style: const TextStyle(fontSize: 12, color: AppColors.secondary),
                            ),
                            const SizedBox(height: 8),
                            PlaceAccessView(place: p, today: guide.today, t: t, compact: true),
                            const SizedBox(height: 6),
                            AsOfLine(text: freshOf(guide.lang), date: p.checkedOn, sourceUrl: p.sourceUrl),
                          ],
                        ),
                      ),
                    ),
                  const SizedBox(height: 12),
                  NoteText(t.placesNote),
                ],
              ),
            ),
          ],
        );
      },
    );
  }
}

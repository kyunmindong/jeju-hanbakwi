// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../config.dart';
import '../i18n.dart';
import '../photos.dart';
import '../theme.dart';
import '../widgets/guide_parts.dart';
import '../widgets/jeju_map_view.dart';
import '../widgets/photo_views.dart';
import '../widgets/quiz_view.dart';
import '../widgets/state_views.dart';
import 'navigation.dart';

/// 첫 탭(배우는 탭): 인사말과 배우는 순서 → 지역과 특산물 지도(지도 · 범례 · 장소 안내 · 지역 이름 줄) → 지역 설명 → 배운 것 확인하기(퀴즈).
/// 상태는 GuideController 가 들고 있고, 여기서는 조각들을 배치만 합니다. (웹의 page.tsx + SpecialtyExplorer)
class MapScreen extends StatelessWidget {
  const MapScreen({super.key});

  /// 다른 탭에서 "지도에서 보기"를 누르면 이 자리로 화면을 올립니다(navigation.dart).
  static final mapKey = GlobalKey(debugLabel: 'jeju-map');

  /// 특산물 상세의 "퀴즈로 확인하기"를 누르면 이 자리로 화면을 올립니다(navigation.dart).
  static final quizKey = GlobalKey(debugLabel: 'quiz');

  @override
  Widget build(BuildContext context) {
    final guide = AppScope.of(context).guide;
    return ListenableBuilder(
      listenable: guide,
      builder: (context, _) {
        final t = guide.t;
        return ListView(
          padding: const EdgeInsets.only(bottom: 32),
          children: [
            // 언어가 바뀌면 인사말도 다시 그려지도록 문구를 넘겨 줍니다(const 로 두면 바뀌지 않음).
            _Hero(t: t, lang: guide.lang),
            CenteredBody(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 28, 16, 0),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    SectionHeader(title: t.map.title, trailing: t.map.counts(guide.regions.length, guide.places.length)),
                    const SizedBox(height: 10),
                    // 지도는 목적이 아니라 "어디서 무엇이 나는지" 찾는 도구라는 것을 먼저 알려 줍니다.
                    NoteText(t.learn.mapLead),
                    const SizedBox(height: 16),
                    KeyedSubtree(
                      key: mapKey,
                      child: JejuMapView(
                        regions: guide.regions,
                        selectedRegionId: guide.region?.id,
                        onSelectRegion: guide.selectRegion,
                        places: guide.places,
                        highlightedPlaceIds: guide.highlightedPlaceIds,
                        selectedPlaceId: guide.place?.id,
                        kind: guide.kind,
                        onSelectPlace: guide.selectPlace,
                        label: t.map.aria,
                      ),
                    ),
                    const SizedBox(height: 12),
                    MapLegend(kind: guide.kind, onToggle: guide.toggleKind, t: t),
                    if (guide.place != null) ...[
                      const SizedBox(height: 12),
                      PlaceCard(
                        place: guide.place!,
                        regions: guide.regions,
                        today: guide.today,
                        onSelectSpecialty: (id) => openSpecialty(context, id),
                        onClose: guide.closePlace,
                        t: t,
                      ),
                    ],
                    const SizedBox(height: 16),
                    Semantics(
                      label: t.map.pickRegion,
                      child: RegionChips(regions: guide.regions, selectedId: guide.region?.id, onSelect: guide.selectRegion),
                    ),
                    const SizedBox(height: 24),
                    RegionPanel(
                      region: guide.region,
                      facts: guide.facts,
                      selectedSpecialtyId: guide.specialty?.id,
                      onSelectSpecialty: (id) => openSpecialty(context, id),
                      month: guide.month,
                      lang: guide.lang,
                    ),
                    const SizedBox(height: 40),
                    KeyedSubtree(
                      key: quizKey,
                      child: QuizView(regions: guide.regions, t: t, onSelectSpecialty: (id) => openSpecialty(context, id)),
                    ),
                    const SizedBox(height: 32),
                    Text(t.brand.name, style: titleStyle(14)),
                    const SizedBox(height: 4),
                    NoteText(t.brand.sampleNotice),
                  ],
                ),
              ),
            ),
          ],
        );
      },
    );
  }
}

/// 첫 화면 인사말: 귤나무 사진(퍼블릭 도메인) 위에 현무암색 그라데이션을 덮고 큰 글을 둡니다.
/// 사진을 못 불러와도 현무암색 바탕 위에 글이 그대로 읽힙니다.
/// 웹은 사진이 천천히 움직이지만, 앱은 배터리와 어지럼을 생각해 멈춘 사진으로 둡니다.
class _Hero extends StatelessWidget {
  const _Hero({required this.t, required this.lang});
  final Messages t;
  final Lang lang;

  @override
  Widget build(BuildContext context) {
    return Container(
      color: AppColors.basalt,
      constraints: const BoxConstraints(minHeight: 360),
      child: Stack(
        children: [
          Positioned.fill(
            child: Image.network(
              '${Config.webUrl}${heroPhoto.path}',
              fit: BoxFit.cover,
              excludeFromSemantics: true, // 꾸밈용 배경이라 화면 읽기 프로그램에는 읽히지 않게
              webHtmlElementStrategy: WebHtmlElementStrategy.fallback,
              errorBuilder: (context, error, stack) => const SizedBox.shrink(),
            ),
          ),
          Positioned.fill(
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.bottomCenter,
                  end: Alignment.topCenter,
                  colors: [
                    AppColors.basalt.withValues(alpha: 0.92),
                    AppColors.basalt.withValues(alpha: 0.5),
                    AppColors.basalt.withValues(alpha: 0.12),
                  ],
                ),
              ),
            ),
          ),
          CenteredBody(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 96, 20, 28),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(t.brand.eyebrow, style: const TextStyle(fontSize: 12, letterSpacing: 1.5, color: AppColors.catFruit)),
                  const SizedBox(height: 12),
                  Text(t.brand.greeting, style: titleStyle(30, color: AppColors.sand)),
                  const SizedBox(height: 12),
                  Text(
                    t.brand.lead,
                    style: TextStyle(fontSize: 15, height: 1.6, color: AppColors.sand.withValues(alpha: 0.85)),
                  ),
                  const SizedBox(height: 18),
                  // 이 앱이 "배우는 곳"임을 첫 화면에서 바로 알 수 있게, 상세 화면과 같은 네 단계 순서를 미리 보여 줍니다.
                  _LearningPath(learn: t.learn),
                  const SizedBox(height: 12),
                  Align(
                    alignment: Alignment.centerRight,
                    child: PhotoCredit(photo: heroPhoto, lang: lang, color: AppColors.sand.withValues(alpha: 0.6)),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// 첫 화면의 "이렇게 배워요" 네 단계 (2칸씩 두 줄). 웹 첫 화면의 순서 목록과 같습니다.
class _LearningPath extends StatelessWidget {
  const _LearningPath({required this.learn});
  final LearnText learn;

  @override
  Widget build(BuildContext context) {
    final faint = AppColors.sand.withValues(alpha: 0.7);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(learn.pathTitle, style: TextStyle(fontSize: 12, letterSpacing: 1.5, color: faint)),
        const SizedBox(height: 8),
        LayoutBuilder(
          builder: (context, box) {
            final width = (box.maxWidth - 16) / 2;
            return Wrap(
              spacing: 16,
              runSpacing: 12,
              children: [
                for (final (i, (title, body)) in learn.steps.indexed)
                  Container(
                    width: width,
                    padding: const EdgeInsets.only(top: 8),
                    decoration: BoxDecoration(border: Border(top: BorderSide(color: AppColors.sand.withValues(alpha: 0.3)))),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text.rich(
                          TextSpan(children: [
                            TextSpan(text: '${i + 1} ', style: const TextStyle(color: AppColors.catFruit)),
                            TextSpan(text: title),
                          ]),
                          style: titleStyle(16, color: AppColors.sand),
                        ),
                        const SizedBox(height: 2),
                        Text(body, style: TextStyle(fontSize: 13, color: faint)),
                      ],
                    ),
                  ),
              ],
            );
          },
        ),
      ],
    );
  }
}

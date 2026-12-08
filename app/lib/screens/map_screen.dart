// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'dart:async';

import '../app_scope.dart';
import '../config.dart';
import '../i18n.dart';
import '../photos.dart';
import '../theme.dart';
import '../widgets/guide_parts.dart';
import '../widgets/jeju_map_view.dart';
import '../widgets/map_steps_view.dart';
import '../widgets/photo_views.dart';
import '../widgets/state_views.dart';
import 'navigation.dart';

/// 첫 탭(배우는 탭): 인사말과 배우는 순서 → 지역과 특산물 지도(지도 · 범례 · 장소 안내 · 지역 이름 줄) → 지역 설명. (퀴즈는 퀴즈 탭)
/// 상태는 GuideController 가 들고 있고, 여기서는 조각들을 배치만 합니다. (웹의 page.tsx + SpecialtyExplorer)
class MapScreen extends StatelessWidget {
  const MapScreen({super.key});

  /// 다른 탭에서 "지도에서 보기"를 누르면 이 자리로 화면을 올립니다(navigation.dart).
  static final mapKey = GlobalKey(debugLabel: 'jeju-map');

  @override
  Widget build(BuildContext context) {
    final guide = AppScope.of(context).guide;
    return ListenableBuilder(
      listenable: guide,
      builder: (context, _) {
        final t = guide.t;
        // 머리말이 본문 위에 떠 있어(home_shell), 그 높이(MediaQuery 위쪽 여백)만큼 띄우고 시작합니다.
        return ListView(
          padding: EdgeInsets.only(top: MediaQuery.paddingOf(context).top, bottom: 32),
          children: [
            // 언어가 바뀌면 인사말도 다시 그려지도록 문구를 넘겨 줍니다(const 로 두면 바뀌지 않음).
            _Hero(t: t, lang: guide.lang),
            // 밭담 띠로 인사말과 본문을 나누고, 그 아래를 이번 달 계절색에서 미색으로 옅어지게 칠합니다(웹과 같음).
            const Batdam(),
            DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [SeasonColors.now.tint, AppColors.sand],
                  stops: const [0, 0.12],
                ),
              ),
              child: CenteredBody(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(16, 28, 16, 0),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      SectionHeader(
                        title: t.map.title,
                        trailing: t.map.counts(guide.regions.length, guide.places.length),
                      ),
                      const SizedBox(height: 10),
                      // 지도는 목적이 아니라 "어디서 무엇이 나는지" 찾는 도구라는 것을 먼저 알려 줍니다.
                      NoteText(t.learn.mapLead),
                      const SizedBox(height: 12),
                      MapStepsView(
                        regions: guide.regions,
                        month: guide.month,
                        regionId: guide.region?.id,
                        specialtyId: guide.specialty?.id,
                        lang: guide.lang,
                        onOpenSpecialty: (id) => openSpecialty(context, id),
                      ),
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
                        child: RegionChips(
                          regions: guide.regions,
                          selectedId: guide.region?.id,
                          onSelect: guide.selectRegion,
                        ),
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
                      Text(t.brand.name, style: titleStyle(14)),
                      const SizedBox(height: 4),
                      NoteText(t.brand.sampleNotice),
                    ],
                  ),
                ),
              ),
            ),
          ],
        );
      },
    );
  }
}

/// 첫 화면 인사말: 감귤 · 한라산 · 백년초 · 소라 · 돌하르방 · 성산일출봉 사진(heroPhotos)이 7초마다 1.5초 동안 겹쳐 바뀌고,
/// 사진은 아주 천천히 당기고 옮겨집니다(웹의 HeroBackdrop 과 같음). 위에 현무암색 그라데이션을 덮고 큰 글을 둡니다.
/// - 저절로 움직이는 화면은 어지럼을 느끼는 사람도 있어 멈춤 버튼을 둡니다(바뀌기 · 움직임 모두 멈춤).
/// - 기기에서 "애니메이션 없애기"(동작 줄이기)를 켠 사람에게는 처음부터 움직이지도 바뀌지도 않습니다(MediaQuery.disableAnimations).
/// - 사진은 지금 장과 다음 장만 미리 불러, 첫 화면이 무거워지지 않게 합니다.
/// 사진을 못 불러와도 현무암색 바탕 위에 글이 그대로 읽힙니다.
class _Hero extends StatefulWidget {
  const _Hero({required this.t, required this.lang});
  final Messages t;
  final Lang lang;

  @override
  State<_Hero> createState() => _HeroState();
}

/// 한 장을 보여 주는 시간 · 겹쳐 바뀌는 시간
const _heroInterval = Duration(seconds: 7);
const _heroFade = Duration(milliseconds: 1500);

String _heroUrl(Photo p) => '${Config.webUrl}${p.path}';

class _HeroState extends State<_Hero> with SingleTickerProviderStateMixin {
  int _index = 0;

  /// 지금까지 보여 준 가장 먼 차례(그다음 장까지만 그려 미리 불러 둠)
  int _reached = 0;
  bool _moving = true;
  bool _reduced = false;
  Timer? _timer;

  // 천천히 당기고 옮기는 움직임(20초에 한 번 오갔다 돌아옴)
  late final AnimationController _drift = AnimationController(vsync: this, duration: const Duration(seconds: 20));

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _reduced = MediaQuery.of(context).disableAnimations;
    _sync();
  }

  @override
  void dispose() {
    _timer?.cancel();
    _drift.dispose();
    super.dispose();
  }

  /// 멈춤 · 동작 줄이기 설정에 맞춰 바뀌기와 움직임을 켜고 끕니다.
  void _sync() {
    final run = _moving && !_reduced;
    if (run && _timer == null) {
      _timer = Timer.periodic(_heroInterval, (_) => _step());
      _drift.repeat(reverse: true);
    } else if (!run) {
      _timer?.cancel();
      _timer = null;
      _drift.stop();
    }
  }

  void _step() {
    if (!mounted) return;
    setState(() {
      _index = (_index + 1) % heroPhotos.length;
      if (_index > _reached) _reached = _index;
    });
  }

  void _toggle() => setState(() {
    _moving = !_moving;
    _sync();
  });

  @override
  Widget build(BuildContext context) {
    final t = widget.t;
    final photo = heroPhotos[_index];
    return Container(
      constraints: const BoxConstraints(minHeight: 360),
      // 천천히 당기고 옮기는 사진이 인사말 밖(아래 지도 칸)으로 비어져 나오지 않게 자릅니다.
      clipBehavior: Clip.hardEdge,
      decoration: const BoxDecoration(color: AppColors.basalt),
      child: Stack(
        children: [
          for (final (i, p) in heroPhotos.indexed)
            if (i <= _reached + 1)
              Positioned.fill(
                child: AnimatedOpacity(
                  opacity: i == _index ? 1 : 0,
                  duration: _reduced ? Duration.zero : _heroFade,
                  child: AnimatedBuilder(
                    animation: _drift,
                    builder: (context, child) {
                      final v = Curves.easeInOut.transform(_drift.value);
                      return Transform.translate(
                        offset: Offset(-12 * v, -6 * v),
                        child: Transform.scale(scale: 1 + 0.08 * v, child: child),
                      );
                    },
                    child: Image.network(
                      _heroUrl(p),
                      key: ValueKey(p.path),
                      fit: BoxFit.cover,
                      excludeFromSemantics: true, // 꾸밈용 배경이라 화면 읽기 프로그램에는 읽히지 않게
                      webHtmlElementStrategy: WebHtmlElementStrategy.fallback,
                      errorBuilder: (context, error, stack) => const SizedBox.shrink(),
                    ),
                  ),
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
                  Text(
                    t.brand.eyebrow,
                    style: const TextStyle(fontSize: 12, letterSpacing: 1.5, color: AppColors.catFruit),
                  ),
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
                  Row(
                    mainAxisAlignment: MainAxisAlignment.end,
                    children: [
                      // 지금 보이는 사진의 저작자 · 라이선스
                      Flexible(
                        child: PhotoCredit(
                          photo: photo,
                          lang: widget.lang,
                          color: AppColors.sand.withValues(alpha: 0.6),
                        ),
                      ),
                      // 동작 줄이기를 켠 사람에게는 움직이는 것이 없으니 버튼도 감춥니다.
                      if (!_reduced) ...[
                        const SizedBox(width: 8),
                        IconButton(
                          onPressed: _toggle,
                          tooltip: _moving ? t.heroPause : t.heroResume,
                          icon: Icon(_moving ? Icons.pause : Icons.play_arrow, size: 18),
                          color: AppColors.sand,
                          style: IconButton.styleFrom(
                            side: BorderSide(color: AppColors.sand.withValues(alpha: 0.4)),
                            backgroundColor: AppColors.basalt.withValues(alpha: 0.4),
                          ),
                        ),
                      ],
                    ],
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
                    decoration: BoxDecoration(
                      border: Border(top: BorderSide(color: AppColors.sand.withValues(alpha: 0.3))),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text.rich(
                          TextSpan(
                            children: [
                              TextSpan(
                                text: '${i + 1} ',
                                style: const TextStyle(color: AppColors.catFruit),
                              ),
                              TextSpan(text: title),
                            ],
                          ),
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

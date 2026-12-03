// 여행자를 위한 조각 둘: 장소의 "가는 길"과 지역의 "왜 여기서 잘 자랄까 · 마을 이야기".
// (웹의 components/PlaceAccess.tsx · RegionLife.tsx 와 같은 내용)
// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../i18n.dart';
import '../models/gotgan.dart';
import '../theme.dart';
import '../travel.dart';
import 'state_views.dart';

const _modeIcons = <String, IconData>{
  '버스': Icons.directions_bus_outlined,
  '도보': Icons.directions_walk,
  '배': Icons.directions_boat_outlined,
  '차': Icons.directions_car_outlined,
};

const _factorIcons = <String, IconData>{
  '바람': Icons.air,
  '흙': Icons.grass,
  '바다': Icons.waves,
  '지형': Icons.terrain,
  '햇볕': Icons.wb_sunny_outlined,
  '물': Icons.water_drop_outlined,
};

/// 장소의 가는 길. 차 없이 다니는 여행자를 위해 버스 · 걷기 · 배를 그림으로 구분하고,
/// 오일장이면 다음 장날을 계산해 보여 줍니다. [compact] 는 목록 한 줄용(그림과 장날만).
class PlaceAccessView extends StatelessWidget {
  const PlaceAccessView({super.key, required this.place, required this.today, required this.t, this.compact = false});
  final Place place;
  final DateTime today;
  final Messages t;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final tr = t.travel;
    // 옛 서버는 가는 길을 주지 않습니다. 그럴 때는 아무것도 그리지 않습니다.
    if (place.modes.isEmpty && place.howToGet.isEmpty) return const SizedBox.shrink();

    final next = nextMarketDay(today, place.marketDays);
    final chips = Wrap(
      spacing: 6,
      runSpacing: 6,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        if (place.carFree) _Pill(text: tr.carFree, fill: AppColors.secondary, color: Colors.white),
        for (final m in place.modes) _Pill(text: tr.mode(m), icon: _modeIcons[m]),
      ],
    );
    final market = next == null
        ? null
        : Row(
            children: [
              const Icon(Icons.calendar_today_outlined, size: 13, color: AppColors.primary),
              const SizedBox(width: 4),
              Flexible(
                child: Text(
                  '${tr.marketDays(marketDaysLabel(place.marketDays))} · '
                  '${isSameDay(next, today) ? tr.todayMarket : tr.nextMarket(t.formatDay(next))}',
                  style: const TextStyle(fontSize: 12, color: AppColors.primary),
                ),
              ),
            ],
          );

    if (compact) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [chips, if (market != null) ...[const SizedBox(height: 6), market]],
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Divider(height: 24),
        Text(tr.title, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: AppColors.muted)),
        const SizedBox(height: 8),
        chips,
        if (place.howToGet.isNotEmpty) ...[
          const SizedBox(height: 8),
          Text(place.howToGet, style: const TextStyle(fontSize: 14, height: 1.5)),
        ],
        if (market != null) ...[const SizedBox(height: 8), market],
        if (place.walkTip.isNotEmpty || place.olle.isNotEmpty) ...[
          const SizedBox(height: 10),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(12),
            color: AppColors.sand,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const Icon(Icons.route, size: 14, color: AppColors.secondary),
                    const SizedBox(width: 4),
                    Text(tr.walk,
                        style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: AppColors.secondary)),
                  ],
                ),
                if (place.walkTip.isNotEmpty) ...[
                  const SizedBox(height: 4),
                  Text(place.walkTip, style: const TextStyle(fontSize: 14, height: 1.5)),
                ],
                if (place.olle.isNotEmpty) ...[
                  const SizedBox(height: 4),
                  NoteText(place.olle.map(tr.olle).join(' · ')),
                ],
              ],
            ),
          ),
        ],
        const SizedBox(height: 8),
        NoteText(tr.note),
      ],
    );
  }
}

/// 작은 둥근 표시(그림 + 글). 가는 방법과 "차 없이 갈 수 있어요"에 씁니다.
class _Pill extends StatelessWidget {
  const _Pill({required this.text, this.icon, this.fill, this.color = AppColors.ink});
  final String text;
  final IconData? icon;
  final Color? fill;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: fill,
        border: Border.all(color: fill ?? AppColors.line),
        borderRadius: BorderRadius.circular(AppRadius.pill),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[Icon(icon, size: 13, color: color), const SizedBox(width: 3)],
          Text(text, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w500, color: color)),
        ],
      ),
    );
  }
}

/// 지역의 자연환경(바람 · 흙 · 바다 · 지형 …)과 해녀 · 오일장 같은 마을 이야기.
/// 옛 서버처럼 둘 다 비어 있으면 아무것도 그리지 않습니다.
/// 자연환경 목록. 지역 설명과 특산물 상세의 "왜 거기서 날까" 단계가 함께 씁니다(웹의 EnvironmentList).
class EnvironmentList extends StatelessWidget {
  const EnvironmentList({super.key, required this.items, required this.t});
  final List<RegionEnvironment> items;
  final Messages t;

  @override
  Widget build(BuildContext context) {
    final life = t.life;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        for (final e in items)
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  width: 30,
                  height: 30,
                  decoration: const BoxDecoration(color: AppColors.sea, shape: BoxShape.circle),
                  child: Icon(_factorIcons[e.factor] ?? Icons.eco_outlined, size: 16, color: AppColors.secondary),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(life.factor(e.factor),
                          style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: AppColors.secondary)),
                      Text(e.text, style: const TextStyle(fontSize: 14, height: 1.5)),
                    ],
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }
}

class RegionLifeView extends StatelessWidget {
  const RegionLifeView({super.key, required this.region, required this.t});
  final Region region;
  final Messages t;

  @override
  Widget build(BuildContext context) {
    final life = t.life;
    if (region.environment.isEmpty && region.stories.isEmpty) return const SizedBox.shrink();
    const eyebrow = TextStyle(fontSize: 11, letterSpacing: 1.5, color: AppColors.muted);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (region.environment.isNotEmpty) ...[
          Text(life.why, style: eyebrow),
          const SizedBox(height: 8),
          EnvironmentList(items: region.environment, t: t),
        ],
        if (region.stories.isNotEmpty) ...[
          const SizedBox(height: 8),
          Text(life.stories, style: eyebrow),
          const SizedBox(height: 8),
          for (final s in region.stories)
            Container(
              width: double.infinity,
              margin: const EdgeInsets.only(bottom: 10),
              padding: const EdgeInsets.all(14),
              decoration: const BoxDecoration(
                color: AppColors.surface,
                border: Border(left: BorderSide(color: AppColors.primary, width: 3)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(s.title, style: titleStyle(17)),
                  const SizedBox(height: 4),
                  Text(s.text, style: const TextStyle(fontSize: 14, height: 1.6, color: AppColors.ink)),
                ],
              ),
            ),
        ],
      ],
    );
  }
}

// 지도 탭과 목록 탭이 함께 쓰는 조각: 핀 범례(거르기) · 장소 안내 카드 · 지역 설명 · 지역 이름 버튼 줄.
// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../guide.dart';
import '../fresh_i18n.dart';
import '../i18n.dart';
import '../models/gotgan.dart';
import '../theme.dart';
import 'fresh_parts.dart';
import 'links.dart';
import 'season_tag.dart';
import 'travel_parts.dart';
import 'state_views.dart';

/// 지도 핀 범례 겸 거르기. 종류를 누르면 그 종류의 핀만 보이고, 다시 누르면 전부 보입니다.
class MapLegend extends StatelessWidget {
  const MapLegend({super.key, required this.kind, required this.onToggle, required this.t});
  final String? kind;
  final ValueChanged<String> onToggle;
  final Messages t;

  @override
  Widget build(BuildContext context) {
    return Wrap(
      spacing: 6,
      runSpacing: 6,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        Text(t.map.legend, style: const TextStyle(fontSize: 12, color: AppColors.muted)),
        for (final k in placeKinds)
          _LegendButton(
            label: t.kind(k),
            kind: k,
            active: kind == k,
            dimmed: kind != null && kind != k,
            onTap: () => onToggle(k),
          ),
      ],
    );
  }
}

class _LegendButton extends StatelessWidget {
  const _LegendButton({required this.label, required this.kind, required this.active, required this.dimmed, required this.onTap});
  final String label;
  final String kind;
  final bool active;
  final bool dimmed;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      selected: active,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(AppRadius.pill),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
          decoration: BoxDecoration(
            color: active ? AppColors.ink : null,
            border: Border.all(color: active ? AppColors.ink : AppColors.line),
            borderRadius: BorderRadius.circular(AppRadius.pill),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              KindDot(kind),
              const SizedBox(width: 6),
              Text(
                label,
                style: TextStyle(fontSize: 12, color: active ? Colors.white : (dimmed ? AppColors.muted : AppColors.ink)),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// 지도에서 핀을 누르면 나오는 장소 안내. 여기서 만날 수 있는 특산물을 누르면 상세로 갑니다.
/// 우리 지도는 그림이라, 정확한 자리는 "카카오맵에서 보기"로 카카오맵 검색을 바깥 브라우저(또는 카카오맵 앱)에 엽니다.
class PlaceCard extends StatelessWidget {
  const PlaceCard({
    super.key,
    required this.place,
    required this.regions,
    required this.today,
    required this.onSelectSpecialty,
    required this.onClose,
    required this.t,
  });
  final Place place;
  final List<Region> regions;
  final DateTime today; // 오일장 다음 장날을 셀 기준 날
  final ValueChanged<String> onSelectSpecialty;
  final VoidCallback onClose;
  final Messages t;

  @override
  Widget build(BuildContext context) {
    final specialties = [
      for (final x in allSpecialties(regions))
        if (place.specialtyIds.contains(x.specialty.id)) x.specialty,
    ];
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppColors.surface,
        border: Border.all(color: AppColors.line),
        borderRadius: BorderRadius.circular(AppRadius.card),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Padding(padding: const EdgeInsets.only(top: 4), child: KindDot(place.kind, size: 12)),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(t.kind(place.kind),
                        style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: AppColors.pin(place.kind))),
                    Text(place.name, style: titleStyle(20)),
                    Row(
                      children: [
                        const Icon(Icons.place_outlined, size: 13, color: AppColors.muted),
                        const SizedBox(width: 2),
                        Flexible(child: Text(place.area, style: const TextStyle(fontSize: 12, color: AppColors.muted))),
                      ],
                    ),
                  ],
                ),
              ),
              IconButton(
                onPressed: onClose,
                tooltip: t.placeClose,
                icon: const Icon(Icons.close, size: 20, color: AppColors.muted),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Text(place.description, style: const TextStyle(fontSize: 14, height: 1.5)),
          if (place.mapUrl.isNotEmpty) ...[
            const SizedBox(height: 10),
            OutlinedButton.icon(
              onPressed: () => openExternal(place.mapUrl),
              icon: const Icon(Icons.place_outlined, size: 16),
              label: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(t.placeKakaoMap, style: const TextStyle(fontWeight: FontWeight.w700)),
                  const SizedBox(width: 4),
                  const Icon(Icons.open_in_new, size: 13),
                ],
              ),
              style: OutlinedButton.styleFrom(
                shape: const StadiumBorder(),
                side: const BorderSide(color: AppColors.line),
                foregroundColor: AppColors.ink,
                visualDensity: VisualDensity.compact,
              ),
            ),
          ],
          const SizedBox(height: 10),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              Text(t.placeSpecialties, style: const TextStyle(fontSize: 12, color: AppColors.muted)),
              for (final s in specialties)
                OutlinedButton(
                  onPressed: () => onSelectSpecialty(s.id),
                  style: OutlinedButton.styleFrom(
                    shape: const StadiumBorder(),
                    side: const BorderSide(color: AppColors.line),
                    foregroundColor: AppColors.ink,
                    visualDensity: VisualDensity.compact,
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                  ),
                  child: Text(s.name),
                ),
            ],
          ),
          PlaceAccessView(place: place, today: today, t: t),
          const SizedBox(height: 10),
          AsOfLine(text: t.fresh, date: place.checkedOn, sourceUrl: place.sourceUrl),
          const SizedBox(height: 8),
          ChangeNoteBox(t.fresh.place),
        ],
      ),
    );
  }
}

/// 지도 아래 지역 이름 버튼 줄. 지도 글씨가 작은 휴대폰에서도 이름으로 고를 수 있게 합니다.
/// 고르면 그 지역의 색으로 채워집니다(지도 구역과 같은 색).
class RegionChips extends StatelessWidget {
  const RegionChips({super.key, required this.regions, required this.selectedId, required this.onSelect});
  final List<Region> regions;
  final String? selectedId;
  final ValueChanged<String> onSelect;

  @override
  Widget build(BuildContext context) {
    return Wrap(
      spacing: 8,
      runSpacing: 8,
      children: [
        for (final r in regions)
          ChoiceChip(
            label: Text(r.name),
            selected: r.id == selectedId,
            onSelected: (_) => onSelect(r.id),
            showCheckmark: false,
            shape: StadiumBorder(side: BorderSide(color: r.id == selectedId ? AppColors.region(r.id) : AppColors.line)),
            backgroundColor: AppColors.surface,
            selectedColor: AppColors.region(r.id),
            // 칩 글자에는 글꼴과 크기를 꼭 함께 적습니다(웹 실행에서 한글 너비가 틀어지지 않게).
            labelStyle: TextStyle(
              fontFamily: 'Pretendard',
              fontSize: 14,
              fontWeight: FontWeight.w500,
              color: r.id == selectedId ? Colors.white : AppColors.ink,
            ),
          ),
      ],
    );
  }
}

/// 지도 아래 설명: 고른 지역의 소개 · 공공데이터 숫자 · 특산물 목록. 아직 고르지 않았으면 안내를 보여 줍니다.
class RegionPanel extends StatelessWidget {
  const RegionPanel({
    super.key,
    required this.region,
    required this.facts,
    required this.selectedSpecialtyId,
    required this.onSelectSpecialty,
    required this.month,
    required this.lang,
  });
  final Region? region;
  final List<RegionFact> facts;
  final String? selectedSpecialtyId;
  final ValueChanged<String> onSelectSpecialty;
  final int month;
  final Lang lang;

  @override
  Widget build(BuildContext context) {
    final t = messagesOf(lang);
    const eyebrow = TextStyle(fontSize: 11, letterSpacing: 1.5, color: AppColors.muted);
    final r = region;
    if (r == null) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(t.region.guide, style: eyebrow),
          const SizedBox(height: 6),
          Text(t.region.pickPrompt, style: titleStyle(22)),
          const SizedBox(height: 6),
          Text(t.region.pickBody, style: const TextStyle(fontSize: 14, color: AppColors.muted, height: 1.5)),
        ],
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(r.city, style: eyebrow),
        const SizedBox(height: 4),
        Text(r.name, style: titleStyle(28)),
        const SizedBox(height: 6),
        Text(r.summary, style: const TextStyle(fontSize: 14, color: AppColors.muted, height: 1.5)),
        // 공공데이터로 본 숫자. 자료에 없는 지역(한라산 등)은 이 칸을 그리지 않습니다.
        if (facts.isNotEmpty) ...[
          const SizedBox(height: 16),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(16),
            color: AppColors.surface,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(t.region.publicData, style: eyebrow),
                const SizedBox(height: 8),
                // 숫자마다 기준 · 단위 · 출처가 길게 붙으므로 위아래로 쌓습니다.
                for (final f in facts)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(f.label, style: const TextStyle(fontSize: 12, color: AppColors.muted)),
                        Text(f.value, style: titleStyle(22)),
                        if (f.note != null) NoteText(f.note!),
                        const SizedBox(height: 2),
                        NoteText(f.source),
                      ],
                    ),
                  ),
                NoteText(t.region.source),
              ],
            ),
          ),
        ],
        const SizedBox(height: 12),
        const Divider(),
        for (final s in r.specialties) ...[
          InkWell(
            onTap: () => onSelectSpecialty(s.id),
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 14),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Wrap(
                          spacing: 8,
                          runSpacing: 4,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          children: [
                            Text(
                              s.name,
                              style: titleStyle(17, color: s.id == selectedSpecialtyId ? AppColors.primary : AppColors.ink),
                            ),
                            SeasonTag(months: s.seasonMonths, month: month, lang: lang),
                          ],
                        ),
                        const SizedBox(height: 2),
                        Text(
                          t.region.summary(t.category(s.category), s.products.length, s.experiences.isNotEmpty),
                          style: const TextStyle(fontSize: 12, color: AppColors.muted),
                        ),
                      ],
                    ),
                  ),
                  const Icon(Icons.arrow_forward, size: 16),
                ],
              ),
            ),
          ),
          const Divider(),
        ],
        // 왜 여기서 잘 자랄까(바람 · 흙 · 바다 · 지형) · 해녀 · 오일장 같은 마을 이야기
        const SizedBox(height: 24),
        RegionLifeView(region: r, t: t),
      ],
    );
  }
}

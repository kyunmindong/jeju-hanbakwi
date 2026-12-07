// 축제 달력: 열두 달 중 하나를 고르면 그 달의 특산물 축제와, 그 달이 제철인 특산물의 체험을 보여 줍니다.
// 축제마다 날짜 · 장소 · 주제 특산물 · 체험 여부 · 공식 링크 · 확인한 날을 함께 적고,
// 주제 특산물은 상세로, "지도에서 보기"는 지도의 지역(과 장소 핀)으로 이어집니다. (웹의 FestivalCalendar.tsx)
// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../controllers/events_controller.dart';
import '../controllers/guide_controller.dart' show LoadStatus;
import '../guide.dart';
import '../fresh_i18n.dart';
import '../i18n.dart';
import '../models/gotgan.dart';
import '../theme.dart';
import '../travel.dart';
import 'fresh_parts.dart';
import 'links.dart';
import 'state_views.dart';

class FestivalCalendar extends StatelessWidget {
  const FestivalCalendar({
    super.key,
    required this.events,
    required this.regions,
    required this.today,
    required this.lang,
    required this.onSelectSpecialty,
    required this.onShowOnMap,
  });
  final EventsController events;
  final List<Region> regions;
  final DateTime today;
  final Lang lang;
  final ValueChanged<String> onSelectSpecialty;
  final void Function(String regionId, String? placeId) onShowOnMap;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: events,
      builder: (context, _) {
        final t = messagesOf(lang);
        final c = t.calendar;
        final month = events.month;
        final counts = eventCountsByMonth(events.events);
        final festivals = eventsInMonth(events.events, month);
        final next = festivals.isEmpty ? nextFestivalMonth(counts, month) : null;
        final experiences = experiencesInMonth(regions, month);
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            SectionHeader(title: c.title),
            const SizedBox(height: 6),
            Text(c.body, style: const TextStyle(fontSize: 14, color: AppColors.muted, height: 1.5)),
            const SizedBox(height: 14),
            // 열두 달을 여섯 칸씩 두 줄로: 옆으로 밀지 않아도 모든 달이 보입니다. 점은 그 달의 축제 수.
            for (final row in const [
              [1, 2, 3, 4, 5, 6],
              [7, 8, 9, 10, 11, 12],
            ])
              Padding(
                padding: const EdgeInsets.only(bottom: 6),
                child: Row(
                  children: [
                    for (final m in row)
                      Expanded(
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 3),
                          child: _MonthButton(
                            label: t.season.month(m),
                            count: counts[m - 1],
                            countLabel: c.count(counts[m - 1]),
                            active: m == month,
                            onTap: () => events.setMonth(m),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            const SizedBox(height: 18),
            Text(c.festivals(month), style: titleStyle(22)),
            const SizedBox(height: 10),
            ChangeNoteBox(freshOf(lang).festival),
            const SizedBox(height: 10),
            if (events.status == LoadStatus.loading)
              Text(t.load.wait, style: const TextStyle(fontSize: 14, color: AppColors.muted)),
            if (events.status == LoadStatus.error)
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: AppColors.surface,
                  border: Border.all(color: AppColors.line),
                  borderRadius: BorderRadius.circular(AppRadius.card),
                ),
                child: Row(
                  children: [
                    Expanded(child: Text(t.load.errorTitle, style: const TextStyle(fontSize: 14))),
                    FilledButton(onPressed: events.load, child: Text(t.load.retry)),
                  ],
                ),
              ),
            if (events.status == LoadStatus.ready && festivals.isEmpty) ...[
              Text(c.none, style: const TextStyle(fontSize: 14, color: AppColors.muted)),
              // 빈 달에서 멈추지 않게, 다음으로 축제가 있는 달로 바로 옮겨 가는 버튼
              if (next != null)
                Align(
                  alignment: Alignment.centerLeft,
                  child: OutlinedButton(
                    key: const Key('next-festival'),
                    onPressed: () => events.setMonth(next),
                    child: Text('${c.nextFestival(next)} →'),
                  ),
                ),
            ],
            for (final e in festivals) ...[
              _FestivalCard(
                event: e,
                regions: regions,
                today: today,
                t: t,
                onSelectSpecialty: onSelectSpecialty,
                onShowOnMap: onShowOnMap,
              ),
              const SizedBox(height: 12),
            ],
            const SizedBox(height: 28),
            Text(c.experiences, style: titleStyle(22)),
            const SizedBox(height: 8),
            if (experiences.isNotEmpty) ...[ChangeNoteBox(freshOf(lang).experience), const SizedBox(height: 4)],
            if (experiences.isEmpty)
              Text(c.noExperiences, style: const TextStyle(fontSize: 14, color: AppColors.muted))
            else
              for (final x in experiences)
                InkWell(
                  onTap: () => onSelectSpecialty(x.specialty.id),
                  child: Container(
                    width: double.infinity,
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: AppColors.line))),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(x.experience.name, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                        const SizedBox(height: 2),
                        Text(
                          '${x.specialty.name} · ${x.region.name} · ${x.experience.duration} · ${priceText(x.experience.price, lang)}',
                          style: const TextStyle(fontSize: 12, color: AppColors.muted),
                        ),
                        Text(freshOf(lang).label(x.experience.checkedOn), style: const TextStyle(fontSize: 12, color: AppColors.muted)),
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

/// 달 하나. 고른 달은 현무암색으로 채우고, 축제 수만큼 점을 찍습니다.
class _MonthButton extends StatelessWidget {
  const _MonthButton({
    required this.label,
    required this.count,
    required this.countLabel,
    required this.active,
    required this.onTap,
  });
  final String label;
  final int count;
  final String countLabel;
  final bool active;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      selected: active,
      label: count > 0 ? '$label $countLabel' : label,
      excludeSemantics: true,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(AppRadius.card),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 8),
          decoration: BoxDecoration(
            color: active ? AppColors.basalt : AppColors.surface,
            border: Border.all(color: active ? AppColors.basalt : AppColors.line),
            borderRadius: BorderRadius.circular(AppRadius.card),
          ),
          child: Column(
            children: [
              Text(label, style: TextStyle(fontSize: 13, color: active ? AppColors.sand : AppColors.ink)),
              const SizedBox(height: 4),
              SizedBox(
                height: 6,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    for (var i = 0; i < count; i++)
                      Container(
                        width: 5,
                        height: 5,
                        margin: const EdgeInsets.symmetric(horizontal: 1),
                        decoration: BoxDecoration(
                          color: active ? AppColors.catFruit : AppColors.primary,
                          shape: BoxShape.circle,
                        ),
                      ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _FestivalCard extends StatelessWidget {
  const _FestivalCard({
    required this.event,
    required this.regions,
    required this.today,
    required this.t,
    required this.onSelectSpecialty,
    required this.onShowOnMap,
  });
  final FestivalEvent event;
  final List<Region> regions;
  final DateTime today;
  final Messages t;
  final ValueChanged<String> onSelectSpecialty;
  final void Function(String regionId, String? placeId) onShowOnMap;

  @override
  Widget build(BuildContext context) {
    final e = event;
    final c = t.calendar;
    final region = findRegion(regions, e.regionId);
    final themes = [
      for (final x in allSpecialties(regions))
        if (e.specialtyIds.contains(x.specialty.id)) x.specialty,
    ];
    final days = [e.lastStart, e.lastEnd].whereType<DateTime>().toList();
    final dates = days.isEmpty ? c.noDates : '${c.lastDates}: ${days.first.year} · ${days.map(t.formatDay).join(' – ')}';
    const small = TextStyle(fontSize: 12, color: AppColors.muted);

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
          Text(e.name, style: titleStyle(20)),
          const SizedBox(height: 6),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 2),
            decoration: BoxDecoration(
              color: e.hasExperience ? AppColors.secondary : null,
              border: Border.all(color: e.hasExperience ? AppColors.secondary : AppColors.line),
              borderRadius: BorderRadius.circular(AppRadius.pill),
            ),
            child: Text(
              e.hasExperience ? c.experienceYes : c.experienceNo,
              style: TextStyle(fontSize: 11, fontWeight: FontWeight.w500, color: e.hasExperience ? Colors.white : AppColors.muted),
            ),
          ),
          const SizedBox(height: 10),
          _IconLine(
            icon: Icons.calendar_today_outlined,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(dates, style: const TextStyle(fontSize: 14)),
                if (e.schedule.isNotEmpty) Text(e.schedule, style: small),
              ],
            ),
          ),
          const SizedBox(height: 4),
          _IconLine(
            icon: Icons.place_outlined,
            child: Text.rich(
              TextSpan(
                style: const TextStyle(fontSize: 14),
                children: [
                  TextSpan(text: e.venue),
                  if (region != null) TextSpan(text: ' · ${region.name}', style: const TextStyle(color: AppColors.muted)),
                ],
              ),
            ),
          ),
          if (isPast(e, today)) ...[
            const SizedBox(height: 6),
            Text(c.past, style: const TextStyle(fontSize: 12, color: AppColors.primary)),
          ],
          const SizedBox(height: 10),
          Text(e.summary, style: const TextStyle(fontSize: 14, height: 1.5, color: AppColors.muted)),
          if (e.experience.isNotEmpty) ...[
            const SizedBox(height: 10),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(12),
              color: AppColors.sand,
              child: Text(e.experience, style: const TextStyle(fontSize: 14, height: 1.5)),
            ),
          ],
          if (themes.isNotEmpty) ...[
            const SizedBox(height: 10),
            Wrap(
              spacing: 6,
              runSpacing: 6,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                Text(c.themes, style: small),
                for (final s in themes)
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
          ],
          const Divider(height: 24),
          // 일정이 바뀔 수 있어 공식 홈페이지 · 일정 출처 링크와 확인한 날을 늘 함께 보여 줍니다.
          Wrap(
            spacing: 4,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              if (e.officialUrl.isNotEmpty)
                _LinkButton(label: c.official, icon: Icons.open_in_new, color: AppColors.primary, onTap: () => openExternal(e.officialUrl)),
              if (e.sourceUrl.isNotEmpty)
                _LinkButton(label: c.source, icon: Icons.open_in_new, color: AppColors.secondary, onTap: () => openExternal(e.sourceUrl)),
              if (region != null)
                _LinkButton(label: c.showOnMap, icon: Icons.place_outlined, color: AppColors.ink, onTap: () => onShowOnMap(e.regionId, e.placeId)),
            ],
          ),
          const SizedBox(height: 4),
          Align(alignment: Alignment.centerRight, child: Text(c.checked(e.checkedOn), style: small)),
        ],
      ),
    );
  }
}

class _IconLine extends StatelessWidget {
  const _IconLine({required this.icon, required this.child});
  final IconData icon;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(padding: const EdgeInsets.only(top: 3), child: Icon(icon, size: 14, color: AppColors.muted)),
        const SizedBox(width: 6),
        Expanded(child: child),
      ],
    );
  }
}

class _LinkButton extends StatelessWidget {
  const _LinkButton({required this.label, required this.icon, required this.color, required this.onTap});
  final String label;
  final IconData icon;
  final Color color;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return TextButton.icon(
      onPressed: onTap,
      icon: Icon(icon, size: 14),
      label: Text(label, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
      style: TextButton.styleFrom(
        foregroundColor: color,
        visualDensity: VisualDensity.compact,
        padding: const EdgeInsets.symmetric(horizontal: 6),
      ),
    );
  }
}

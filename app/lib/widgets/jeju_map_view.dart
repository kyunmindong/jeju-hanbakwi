import 'dart:math' as math;

// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../i18n.dart';
import '../jeju_map.dart';
import '../models/gotgan.dart';
import '../theme.dart';

/// 그린 제주 지도. 지역(구역)을 누르면 그 지역을, 핀을 누르면 그 장소를 고릅니다.
/// 모양 계산은 jeju_map.dart 에 있고, 여기서는 그리기와 누르기만 합니다. (웹의 components/JejuMap.tsx)
class JejuMapView extends StatelessWidget {
  const JejuMapView({
    super.key,
    required this.regions,
    required this.selectedRegionId,
    required this.onSelectRegion,
    required this.places,
    required this.highlightedPlaceIds,
    required this.selectedPlaceId,
    required this.kind,
    required this.onSelectPlace,
    required this.label,
  });

  final List<Region> regions;
  final String? selectedRegionId;
  final ValueChanged<String> onSelectRegion;
  final List<Place> places;
  final Set<String> highlightedPlaceIds;
  final String? selectedPlaceId;
  final String? kind;
  final ValueChanged<String> onSelectPlace;
  final String label; // 화면 읽기 프로그램에 읽어 줄 설명

  List<Place> get _visiblePlaces => [for (final p in places) if (kind == null || p.kind == kind) p];

  /// 누른 자리(지도 좌표)에서 장소 핀 → 지역 순서로 찾습니다. 핀이 구역 위에 그려지므로 핀이 먼저입니다.
  void _onTap(Pt at) {
    Place? nearest;
    var best = double.infinity;
    for (final p in _visiblePlaces) {
      final (x, y) = mapPoint(p.at.$1, p.at.$2);
      final d = math.sqrt(math.pow(x - at.$1, 2) + math.pow(y - at.$2, 2));
      if (d < best) {
        best = d;
        nearest = p;
      }
    }
    // 손가락은 마우스보다 굵어서, 핀 둘레를 넉넉히(지도 단위 16) 누른 것으로 봅니다.
    if (nearest != null && best <= 16) {
      onSelectPlace(nearest.id);
      return;
    }
    final id = regionAt(regions, at);
    if (id != null) onSelectRegion(id);
  }

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: label,
      container: true,
      child: Container(
        // 액자처럼: 바깥 테두리와 미색 여백 안에 지도를 넣습니다(웹과 같음).
        padding: const EdgeInsets.all(6),
        decoration: BoxDecoration(
          color: AppColors.surface,
          border: Border.all(color: AppColors.muted.withValues(alpha: 0.4)),
          borderRadius: BorderRadius.circular(AppRadius.card),
        ),
        child: AspectRatio(
          aspectRatio: mapWidth / mapHeight,
          child: LayoutBuilder(
            builder: (context, box) {
              final scale = box.maxWidth / mapWidth;
              return GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTapUp: (d) => _onTap((d.localPosition.dx / scale, d.localPosition.dy / scale)),
                child: CustomPaint(
                  size: Size(box.maxWidth, box.maxHeight),
                  painter: _MapPainter(
                    regions: regions,
                    selectedRegionId: selectedRegionId,
                    places: _visiblePlaces,
                    highlightedPlaceIds: highlightedPlaceIds,
                    selectedPlaceId: selectedPlaceId,
                  ),
                ),
              );
            },
          ),
        ),
      ),
    );
  }
}

/// 지도 좌표 [at] 에 있는 지역 id. 섬 밖(바다)이면 null. 한라산은 가운데 위에 겹쳐 있으므로 먼저 봅니다.
String? regionAt(List<Region> regions, Pt at) {
  for (final r in regions) {
    if (r.angles == null && pointInPolygon(at, hallaOutline())) return r.id;
  }
  // 우도는 섬 밖의 작은 동그라미라 따로 봅니다(성산 구역).
  final (ux, uy) = udoCenter;
  if (math.sqrt(math.pow(at.$1 - ux, 2) + math.pow(at.$2 - uy, 2)) <= udoRadius + 4) {
    for (final r in regions) {
      if (r.id == 'seongsan') return r.id;
    }
  }
  if (!pointInPolygon(at, islandOutline())) return null;
  for (final r in regions) {
    if (r.angles != null && pointInPolygon(at, wedgeOutline(r.angles!))) return r.id;
  }
  return null;
}

Path _path(List<Pt> points) {
  final path = Path()..moveTo(points.first.$1, points.first.$2);
  for (final (x, y) in points.skip(1)) {
    path.lineTo(x, y);
  }
  return path..close();
}

class _MapPainter extends CustomPainter {
  _MapPainter({
    required this.regions,
    required this.selectedRegionId,
    required this.places,
    required this.highlightedPlaceIds,
    required this.selectedPlaceId,
  });

  final List<Region> regions;
  final String? selectedRegionId;
  final List<Place> places;
  final Set<String> highlightedPlaceIds;
  final String? selectedPlaceId;

  // 모양은 늘 같으니 한 번만 계산해 둡니다.
  static final _island = _path(islandOutline());
  static final _halla = _path(hallaOutline());

  @override
  void paint(Canvas canvas, Size size) {
    // 지도 좌표(800 × 380)로 그리고, 화면 크기에 맞춰 통째로 늘이거나 줄입니다.
    canvas.scale(size.width / mapWidth);
    final rect = const Rect.fromLTWH(0, 0, mapWidth, mapHeight);
    canvas.drawRRect(RRect.fromRectAndRadius(rect, const Radius.circular(4)), Paint()..color = AppColors.sea);

    // 안쪽 테두리: 옛 인쇄 지도의 테두리선
    canvas.drawRRect(
      RRect.fromRectAndRadius(rect.deflate(10), const Radius.circular(3)),
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1
        ..color = AppColors.muted.withValues(alpha: 0.6),
    );

    // 방위 표시
    _text(canvas, 'N', const Offset(mapWidth - 28, 22), const TextStyle(fontSize: 13, color: AppColors.muted));
    canvas.drawPath(
      Path()
        ..moveTo(mapWidth - 28, 36)
        ..lineTo(mapWidth - 33, 50)
        ..lineTo(mapWidth - 23, 50)
        ..close(),
      Paint()..color = AppColors.muted,
    );

    final border = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 3
      ..strokeJoin = StrokeJoin.round
      ..color = AppColors.sand;

    // 한라산은 가운데 위에 겹쳐 그려야 하므로 맨 마지막에 그립니다.
    final ordered = [...regions.where((r) => r.angles != null), ...regions.where((r) => r.angles == null)];
    for (final region in ordered) {
      final selected = region.id == selectedRegionId;
      final fill = Paint()
        ..color = selected ? AppColors.region(region.id) : (region.angles != null ? AppColors.land : AppColors.forest);
      if (region.angles != null) {
        final wedge = _path(wedgeOutline(region.angles!));
        canvas.save();
        canvas.clipPath(_island);
        canvas.drawPath(wedge, fill);
        canvas.drawPath(wedge, border);
        canvas.restore();
      } else {
        canvas.drawPath(_halla, fill);
        canvas.drawPath(_halla, border);
      }
      if (region.id == 'seongsan') {
        canvas.drawCircle(Offset(udoCenter.$1, udoCenter.$2), udoRadius, fill);
      }
    }

    // 지역 이름은 모든 구역을 그린 뒤에 그려야 옆 구역에 가려지지 않습니다.
    for (final region in ordered) {
      final selected = region.id == selectedRegionId;
      final (lx, ly) = labelPoint(region.angles);
      final label = mapLabelLines(shortName(region.name), labelMaxLength(region.angles));
      final sub = mapSubLabel([for (final s in region.specialties) shortName(s.name)]);
      final lineHeight = label.small ? 13.0 : 16.0;
      final top = ly - 4 - (label.lines.length - 1) * lineHeight / 2;
      final nameStyle = TextStyle(
        fontFamily: 'Pretendard',
        fontSize: label.small ? 12 : 15,
        fontWeight: FontWeight.w700,
        color: selected ? Colors.white : AppColors.ink,
      );
      for (var i = 0; i < label.lines.length; i++) {
        // SVG 의 글자 기준선(y)에 맞추려고 글자 높이의 약 0.8 만큼 위로 올려 그립니다.
        _text(canvas, label.lines[i], Offset(lx, top + i * lineHeight - nameStyle.fontSize! * 0.8), nameStyle);
      }
      if (sub != null) {
        final subStyle = TextStyle(
          fontFamily: 'Pretendard',
          fontSize: label.small ? 9 : 11,
          color: selected ? Colors.white : AppColors.muted,
        );
        final y = top + (label.lines.length - 1) * lineHeight + (label.small ? 13 : 18);
        _text(canvas, sub, Offset(lx, y - subStyle.fontSize! * 0.8), subStyle);
      }
    }

    // 섬 테두리는 구역 위에 한 번 더 그려 해안선을 또렷하게
    canvas.drawPath(
      _island,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.5
        ..color = AppColors.muted.withValues(alpha: 0.5),
    );

    // 만날 수 있는 곳 핀. 고른 지역·특산물과 관련된 곳은 크게, 이름까지 보여 줍니다. 큰 핀은 작은 핀 위에.
    final anyHighlighted = highlightedPlaceIds.isNotEmpty;
    bool isBig(Place p) => highlightedPlaceIds.contains(p.id) || p.id == selectedPlaceId;
    final ordering = [...places.where((p) => !isBig(p)), ...places.where(isBig)];
    for (final place in ordering) {
      final (x, y) = mapPoint(place.at.$1, place.at.$2);
      final big = isBig(place);
      final faded = anyHighlighted && !big;
      final c = Offset(x, y);
      if (place.id == selectedPlaceId) {
        canvas.drawCircle(
          c,
          14,
          Paint()
            ..style = PaintingStyle.stroke
            ..strokeWidth = 2
            ..color = AppColors.ink,
        );
      }
      final r = big ? 8.0 : 5.5;
      canvas.drawCircle(c, r, Paint()..color = AppColors.pin(place.kind).withValues(alpha: faded ? 0.4 : 1));
      canvas.drawCircle(
        c,
        r,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2
          ..color = Colors.white.withValues(alpha: faded ? 0.4 : 1),
      );
      if (big) {
        // 지역 이름과 겹치지 않게, 남쪽 해안의 핀만 이름을 아래(바다 쪽)에 답니다.
        final below = math.sin(place.at.$1 * math.pi / 180) > 0 && place.at.$2 >= 0.8;
        const style = TextStyle(fontFamily: 'Pretendard', fontSize: 12, fontWeight: FontWeight.w700);
        final at = Offset(x, below ? y + 12 : y - 27);
        // 바탕색 테두리를 먼저 그리고 그 위에 글자를 그려, 어떤 바탕 위에서도 읽히게 합니다.
        _text(
          canvas,
          place.name,
          at,
          style.copyWith(
            foreground: Paint()
              ..style = PaintingStyle.stroke
              ..strokeWidth = 4
              ..strokeJoin = StrokeJoin.round
              ..color = AppColors.sand,
          ),
        );
        _text(canvas, place.name, at, style.copyWith(color: AppColors.ink));
      }
    }
  }

  /// [at] 을 가운데 위 기준으로 글자를 그립니다.
  void _text(Canvas canvas, String text, Offset at, TextStyle style) {
    final tp = TextPainter(text: TextSpan(text: text, style: style), textDirection: TextDirection.ltr)..layout();
    tp.paint(canvas, Offset(at.dx - tp.width / 2, at.dy));
  }

  @override
  bool shouldRepaint(_MapPainter old) =>
      old.regions != regions ||
      old.selectedRegionId != selectedRegionId ||
      old.places != places ||
      old.selectedPlaceId != selectedPlaceId ||
      !_sameSet(old.highlightedPlaceIds, highlightedPlaceIds);

  static bool _sameSet(Set<String> a, Set<String> b) => a.length == b.length && a.containsAll(b);
}

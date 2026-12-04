// 그린 제주 지도의 모양을 계산합니다(순수 함수). 그리기는 widgets/jeju_map_view.dart 가 합니다.
// 웹의 web/src/lib/jejuMap.ts 와 같은 계산이라, 웹과 앱의 지도가 같은 모양으로 나옵니다.
// 실제 해안선 자료 대신, 동서로 긴 타원에 물결을 조금 더해 섬 모양을 흉내 냅니다.
// 지역은 한라산(가운데)에서 바깥으로 뻗는 구불구불한 경계로 나누고, 섬 모양으로 잘라 냅니다.
// 진짜 행정 경계가 아니라 "어느 쪽에 있는지" 알려 주는 그림 지도입니다.
import 'dart:math' as math;

/// 지도 위 점 (x, y). 지도 전체 크기는 [mapWidth] × [mapHeight] 이고, 화면에 맞춰 늘이거나 줄여 그립니다.
typedef Pt = (double, double);

const double mapWidth = 800;
const double mapHeight = 380;
const double _cx = 392, _cy = 192, _rx = 350, _ry = 148, _tilt = -7;

double _rad(double deg) => deg * math.pi / 180;
double _round(double n) => (n * 10).roundToDouble() / 10;

/// 섬 둘레가 매끈한 타원처럼 보이지 않게 곳에 따라 반지름을 조금씩 바꿉니다.
double _wobble(double t) => 1 + 0.035 * math.sin(3 * t + 0.6) + 0.025 * math.sin(7 * t + 1.3) + 0.012 * math.sin(13 * t);

/// 섬 기준 각도(도)와 크기 배율로 지도 위 점을 구합니다. 섬이 동북쪽으로 살짝 들린 모양이라 기울입니다.
Pt mapPoint(double deg, [double scale = 1]) {
  final t = _rad(deg);
  final x = _rx * math.cos(t) * scale;
  final y = _ry * math.sin(t) * scale;
  final a = _rad(_tilt);
  return (
    _round(_cx + x * math.cos(a) - y * math.sin(a)),
    _round(_cy + x * math.sin(a) + y * math.cos(a)),
  );
}

/// 섬 둘레
List<Pt> islandOutline() => [for (var deg = 0; deg < 360; deg += 4) mapPoint(deg.toDouble(), _wobble(_rad(deg.toDouble())))];

// ── 구불구불한 경계 ──
// 같은 각도의 경계는 언제나 같은 모양이라, 이웃한 두 구역이 같은 선을 나눠 써서 틈이나 겹침이 생기지 않습니다.

const double _borderReach = 1.4; // 섬 밖까지 넉넉히(그린 뒤 섬 모양으로 잘라 씀)
const double _borderStep = 0.05;

/// 경계선이 옆으로 흔들리는 정도(도). s = 가운데에서 떨어진 정도(0 = 한라산, 1 = 해안).
double _borderSwing(double deg, double s) {
  final phase = ((deg % 360) + 360) % 360 * 0.37;
  // 이름이 놓이는 높이(s = 0.66)에서는 거의 곧게: 좁은 구역의 이름 위로 옆 구역이 넘어오지 않게.
  final calm = math.min(1.0, 0.25 + 1.5 * (s - 0.66).abs());
  return calm * (3 * math.sin(5.5 * s + phase) + 1.2 * math.sin(13 * s + 2 * phase));
}

/// 한라산에서 바깥으로 뻗는 경계선 위의 점들 (가운데 → 바깥)
List<Pt> borderLine(double deg) {
  final points = <Pt>[];
  for (var i = 0; i * _borderStep <= _borderReach + 1e-9; i++) {
    final s = i * _borderStep;
    points.add(mapPoint(deg + _borderSwing(deg, s), s));
  }
  return points;
}

/// [시작, 끝] 각도 구역의 둘레. 시작 경계를 따라 나갔다가, 섬 밖을 돌아, 끝 경계를 따라 돌아옵니다.
List<Pt> wedgeOutline((double, double) angles) {
  final (from, to) = angles;
  final end = to <= from ? to + 360 : to; // 345 → 25 처럼 동쪽(0도)을 지나는 구역
  final outer = <Pt>[for (var deg = from + 5; deg < end; deg += 5) mapPoint(deg, _borderReach)];
  return [...borderLine(from), ...outer, ...borderLine(end).reversed];
}

/// 한라산 구역 크기 (가운데)
const double hallaRx = 78, hallaRy = 46;

/// 한라산 구역: 정확한 타원 대신 둘레가 조금씩 들고 나는 모양
List<Pt> hallaOutline() {
  final points = <Pt>[];
  for (var deg = 0; deg < 360; deg += 6) {
    final t = _rad(deg.toDouble());
    final r = 1 + 0.07 * math.sin(3 * t + 0.4) + 0.04 * math.sin(5 * t + 1.1) + 0.02 * math.sin(9 * t);
    points.add((_round(_cx + hallaRx * r * math.cos(t)), _round(_cy + hallaRy * r * math.sin(t))));
  }
  return points;
}

/// 구역 이름을 놓을 자리: 부채꼴 가운데 방향, 해안과 한라산 사이쯤
Pt labelPoint((double, double)? angles) {
  if (angles == null) return (_cx, _cy);
  final (from, to) = angles;
  final end = to <= from ? to + 360 : to;
  return mapPoint((from + end) / 2, 0.66);
}

/// 우도 자리 (성산 바로 앞 동북쪽 바다)와 반지름
final Pt udoCenter = mapPoint(352, 1.1);
const double udoRadius = 13;

/// 그림 지도 위 지역 이름을 줄로 나눕니다. 짧으면 한 줄, 길면 "·" 에서, 그래도 길면 띄어쓰기에서 끊습니다.
/// 세 줄 이상이거나 긴 줄이 남으면 글자도 줄입니다(small = true).
({List<String> lines, bool small}) mapLabelLines(String name, [int maxLength = 10]) {
  if (name.length <= maxLength) return (lines: [name], small: false);
  final lines = name
      .split(RegExp(r'\s*[·・]\s*')) // 일본어는 가운뎃점이 전각(・)
      .where((p) => p.isNotEmpty)
      .expand((part) => part.length > 12 ? _packWords(part.split(RegExp(r'\s+')), 12) : [part])
      .toList();
  final longest = lines.map((l) => l.length).fold(0, math.max);
  return (lines: lines, small: lines.length > 2 || longest > 12);
}

/// 낱말을 한 줄에 limit 글자까지 차례로 채웁니다("Jeju City Center" → "Jeju City" / "Center", 세 줄로 흩어지지 않게).
List<String> _packWords(List<String> words, int limit) {
  final lines = <String>[];
  for (final word in words) {
    if (lines.isNotEmpty && lines.last.length + 1 + word.length <= limit) {
      lines.last = '${lines.last} $word';
    } else {
      lines.add(word);
    }
  }
  return lines;
}

/// 이 구역에서 한 줄에 둘 이름 길이. 좁은 구역(25도 이하, 서귀포·남원)은 짧게 끊습니다.
int labelMaxLength((double, double)? angles) {
  if (angles == null) return 10;
  final width = (angles.$2 - angles.$1 + 360) % 360;
  return width <= 25 ? 6 : 10;
}

/// 지역 이름 아래 작은 특산물 줄. 다 적으면 길 때는 첫 이름 + 나머지 개수, 그래도 길면 그리지 않습니다(null).
String? mapSubLabel(List<String> names, [int max = 24]) {
  final text = names.join(' · ');
  if (text.length <= max) return text;
  // 다 적으면 길 때는 첫 이름 + 나머지 개수("Carrots +2"), 그래도 길면 그리지 않음
  final short = '${names.first} +${names.length - 1}';
  return short.length <= max ? short : null;
}

/// 점이 다각형 안에 있는지(짝홀 규칙). 지도를 눌렀을 때 어느 구역인지 찾는 데 씁니다.
bool pointInPolygon(Pt p, List<Pt> polygon) {
  var inside = false;
  final (x, y) = p;
  for (var i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    final (xi, yi) = polygon[i];
    final (xj, yj) = polygon[j];
    if ((yi > y) != (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

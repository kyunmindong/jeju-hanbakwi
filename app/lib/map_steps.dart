// 지도 단계 안내: "지역 고르기 → 특산물 고르기 → 자연 · 생활 이야기 → 만날 수 있는 곳" (웹 lib/mapSteps.ts 와 같음)
// 처음 온 사람이 어디부터 누를지 망설이지 않게, 지금 몇 단계인지와 추천 시작점(이달의 제철)을 보여 줍니다.
import 'guide.dart';
import 'i18n.dart';
import 'models/gotgan.dart';

/// 지금 단계(1~3). 1: 지역을 아직 안 고름, 2: 지역만 고름, 3: 특산물을 골라 이야기를 볼 차례.
int currentMapStep(String? regionId, String? specialtyId) {
  if (regionId == null) return 1;
  if (specialtyId == null) return 2;
  return 3;
}

/// 추천 시작점: 이번 달 제철인 특산물 하나(없으면 첫 지역의 첫 특산물). 같은 달이면 늘 같은 것.
({String regionId, String specialtyId, String name})? suggestStart(List<Region> regions, int month) {
  final seasonal = inSeason(regions, month);
  if (seasonal.isNotEmpty) {
    final pick = seasonal[month % seasonal.length];
    return (regionId: pick.region.id, specialtyId: pick.specialty.id, name: pick.specialty.name);
  }
  for (final r in regions) {
    if (r.specialties.isNotEmpty) return (regionId: r.id, specialtyId: r.specialties.first.id, name: r.specialties.first.name);
  }
  return null;
}

class MapStepsText {
  const MapStepsText({required this.title, required this.steps, required this.hints, required this.start, required this.story});
  final String title;
  final List<String> steps; // 넷
  final List<String> hints; // 셋 (1~3단계)
  final String Function(String name) start;
  final String story;
}

const _ko = MapStepsText(
  title: '이렇게 둘러보세요',
  steps: ['지역 고르기', '특산물 고르기', '자연 · 생활 이야기', '만날 수 있는 곳'],
  hints: ['지도나 아래 이름에서 지역을 하나 골라 보세요.', '아래 지역 설명에서 특산물을 하나 눌러 보세요.', '왜 거기서 나는지, 어떻게 먹고 써 왔는지 읽고, 만날 수 있는 곳까지 이어 보세요.'],
  start: _koStart,
  story: '이야기 보기',
);
String _koStart(String name) => "처음이라면: 이달의 제철 '$name'로 시작";

const _en = MapStepsText(
  title: 'How to explore',
  steps: ['Pick a region', 'Pick a specialty', 'Nature & daily life', 'Where to find it'],
  hints: ['Pick a region on the map or from the names below.', 'Tap a specialty in the region panel below.', 'Read why it grows there and how people have used it, then see where to find it.'],
  start: _enStart,
  story: 'Read the story',
);
String _enStart(String name) => 'New here? Start with $name, in season now';

const _ja = MapStepsText(
  title: 'こんな順で見てみましょう',
  steps: ['地域を選ぶ', '特産物を選ぶ', '自然と暮らしの話', '出会える場所'],
  hints: ['地図か下の名前から地域を一つ選んでください。', '下の地域説明から特産物を一つ押してください。', 'なぜそこで採れるのか、どう食べ使ってきたのかを読み、出会える場所までつなげてみましょう。'],
  start: _jaStart,
  story: '話を見る',
);
String _jaStart(String name) => 'はじめての方は：今月が旬の「$name」から';

const _zh = MapStepsText(
  title: '这样逛一逛',
  steps: ['选择地区', '选择特产', '自然与生活故事', '可以去的地方'],
  hints: ['在地图或下方名称中选一个地区。', '在下方地区介绍里点一个特产。', '读一读它为什么产在那里、人们如何食用和利用它，再看看可以去的地方。'],
  start: _zhStart,
  story: '看故事',
);
String _zhStart(String name) => '第一次来？从本月当季的「$name」开始';

MapStepsText mapStepsOf(Lang lang) => switch (lang) {
      Lang.ko => _ko,
      Lang.en => _en,
      Lang.ja => _ja,
      Lang.zh => _zh,
    };

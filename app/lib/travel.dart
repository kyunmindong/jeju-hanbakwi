// 여행자에게 쓸모 있는 계산: 오일장 다음 장날 · 차 없이 갈 수 있는 곳 · 달마다 열리는 축제와 체험.
// 화면 없이 테스트할 수 있게 순수 함수로만 둡니다(test/travel_test.dart). 웹의 web/src/lib/travel.ts 와 같은 일입니다.
import 'guide.dart';
import 'models/gotgan.dart';

/// 오일장은 날짜의 끝자리로 섭니다(예: 2·7 → 2·7·12·17·22·27일).
/// 닷새 차례를 지키려고, 끝자리 1 인 장(1·6일장)은 31일이 있는 달엔 31일에 서고 다음 날 1일은 쉽니다(대정오일장 안내).
bool isMarketDay(DateTime date, List<int> marketDays) {
  if (date.day == 1 && marketDays.contains(1)) {
    // DateTime(해, 달, 0) 은 지난달의 마지막 날입니다.
    final lastDayOfPrevMonth = DateTime(date.year, date.month, 0).day;
    if (lastDayOfPrevMonth == 31) return false;
  }
  return marketDays.contains(date.day % 10);
}

/// [today](그날 포함)부터 가장 가까운 장날. 오일장이 아니면 null. 날짜만 보고 시간은 무시합니다.
DateTime? nextMarketDay(DateTime today, List<int> marketDays) {
  if (marketDays.isEmpty) return null;
  // 끝자리가 둘이면 길어야 엿새 안에 한 번은 옵니다. 달이 바뀌는 때를 넘기려고 넉넉히 봅니다.
  for (var i = 0; i < 15; i++) {
    // 하루씩 더할 때 Duration 대신 날짜 칸을 늘려야 서머타임이 있는 곳에서도 하루가 밀리지 않습니다.
    final day = DateTime(today.year, today.month, today.day + i);
    if (isMarketDay(day, marketDays)) return day;
  }
  return null;
}

/// 같은 날인지(시간은 보지 않음).
bool isSameDay(DateTime a, DateTime b) => a.year == b.year && a.month == b.month && a.day == b.day;

/// 장날 끝자리를 사람이 읽는 모양으로: [5, 0] → "5·10", [2, 7] → "2·7". (끝자리 0 은 10일로 읽습니다)
String marketDaysLabel(List<int> marketDays) {
  final days = [for (final d in marketDays) d == 0 ? 10 : d]..sort();
  return days.join('·');
}

/// "차 없이 갈 수 있는 곳만"을 켜면 그런 곳만, 끄면 모두.
List<Place> placesWithoutCar(List<Place> places, bool carFreeOnly) =>
    carFreeOnly ? places.where((p) => p.carFree).toList() : places;

/// 그 달에 열리는 축제 (원래 차례 그대로).
List<FestivalEvent> eventsInMonth(List<FestivalEvent> events, int month) =>
    events.where((e) => e.months.contains(month)).toList();

/// 달력 위 열두 칸에 표시할 달마다의 축제 수. 0번 칸이 1월입니다.
List<int> eventCountsByMonth(List<FestivalEvent> events) =>
    [for (var m = 1; m <= 12; m++) eventsInMonth(events, m).length];

/// 고른 달 다음으로(해를 넘겨 돌아) 축제가 있는 달. 축제가 하나도 없으면 null. counts 는 eventCountsByMonth 의 결과.
int? nextFestivalMonth(List<int> counts, int month) {
  for (var k = 1; k <= 12; k++) {
    final m = (month - 1 + k) % 12 + 1;
    if (counts[m - 1] > 0) return m;
  }
  return null;
}

typedef SeasonalExperience = ({Region region, Specialty specialty, Experience experience});

/// 그 달이 제철인 특산물의 체험. 체험에는 따로 달이 없어 특산물의 제철을 따릅니다.
List<SeasonalExperience> experiencesInMonth(List<Region> regions, int month) => [
      for (final region in regions)
        for (final specialty in region.specialties)
          if (isInSeason(specialty.seasonMonths, month))
            for (final experience in specialty.experiences) (region: region, specialty: specialty, experience: experience),
    ];

/// 확인한 회차가 이미 지났는지. 지났으면 화면이 "다음 일정은 공식 안내를 확인하세요"를 붙입니다.
bool isPast(FestivalEvent event, DateTime today) {
  final end = event.lastEnd ?? event.lastStart;
  if (end == null) return false;
  return end.isBefore(DateTime(today.year, today.month, today.day));
}

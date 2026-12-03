import 'package:flutter/foundation.dart';

import '../api/api_client.dart';
import '../chat.dart';
import '../guide.dart';
import '../i18n.dart';
import '../models/gotgan.dart';
import 'safe_notifier.dart';

enum LoadStatus { loading, error, ready }

/// 특산물 안내의 상태: 언어 · 서버에서 받은 데이터 · 고른 지역 · 고른 특산물 · 고른 장소 · 장소 종류 거르기.
/// 지도·목록·상세가 같은 선택을 함께 보도록 한 곳에 모읍니다. (웹의 hooks/useGuide.ts 와 같은 일)
class GuideController extends ChangeNotifier with SafeNotifier {
  GuideController({required this.api, Lang lang = Lang.ko, int? month, DateTime? today})
      : _lang = lang,
        _month = month,
        _today = today;

  final ApiClient api;

  // 제철 표시의 기준 달. 테스트에서는 정해 둔 달을 넣고, 앱에서는 오늘의 달을 씁니다.
  final int? _month;
  int get month => _month ?? today.month;

  // 오일장 다음 장날을 셀 기준 날. 테스트에서는 정해 둔 날을 넣습니다.
  final DateTime? _today;
  DateTime get today => _today ?? DateTime.now();

  // 제철 탭에 보여 줄 달: 처음에는 이번 달, 학습 안내자가 "n월 제철 보기"를 고르면 그 달
  int? _seasonMonth;
  int get seasonMonth => _seasonMonth ?? month;

  Lang _lang;
  Lang get lang => _lang;

  /// 지금 언어의 화면 문구.
  Messages get t => messagesOf(_lang);

  LoadStatus status = LoadStatus.loading;
  GuideData data = GuideData.empty;
  List<Region> get regions => data.regions;
  List<Place> get places => data.places;

  String? _regionId;
  String? _specialtyId;
  String? _placeId;

  /// 지도 핀 거르기(장소 종류). null 이면 전부.
  String? kind;

  /// 만날 곳 목록에서 "차 없이 갈 수 있는 곳만" 보기.
  bool carFreeOnly = false;

  // 언어를 빠르게 바꿨을 때, 앞서 보낸 요청이 늦게 와서 새 언어의 데이터를 덮지 않게 차례 번호를 붙입니다.
  int _request = 0;

  Region? get region => findRegion(regions, _regionId);
  Specialty? get specialty => _specialtyId == null ? null : findSpecialty(regions, _specialtyId!)?.specialty;
  Place? get place => findPlace(places, _placeId);

  /// 지도에서 크게 보여 줄 장소: 특산물을 골랐으면 그 특산물의 장소, 지역만 골랐으면 그 지역의 장소.
  Set<String> get highlightedPlaceIds {
    final s = specialty;
    final r = region;
    final list = s != null ? placesFor(places, s.id) : (r != null ? placesForRegion(places, r) : const <Place>[]);
    return {for (final p in list) p.id};
  }

  /// 고른 지역을 공공데이터 숫자로 (감귤 생산량 · 가공시설 수)
  List<RegionFact> get facts => region == null ? const [] : regionFacts(region!, t.facts);

  /// 서버에서 지역과 장소를 불러옵니다. 실패해도 앱은 죽지 않고 status 가 error 가 됩니다.
  Future<void> load() async {
    final request = ++_request;
    status = LoadStatus.loading;
    notifyListeners();
    try {
      final loaded = await api.getGuideData(lang: _lang);
      if (isDisposed || request != _request) return;
      data = loaded;
      status = LoadStatus.ready;
    } on ApiException catch (e) {
      if (isDisposed || request != _request) return;
      debugPrint('제주 곳간 데이터를 불러오지 못했어요: $e');
      status = LoadStatus.error;
    }
    notifyListeners();
  }

  /// 언어를 바꾸면 그 언어로 다시 불러옵니다. 고른 지역·특산물은 id 로 기억하므로 그대로 남습니다.
  Future<void> setLang(Lang lang) async {
    if (lang == _lang) return;
    _lang = lang;
    await load();
  }

  /// 지역을 고르면 앞서 고른 특산물·장소는 닫습니다(다른 지역 것이 남지 않게). 같은 지역을 다시 누르면 선택 해제.
  void selectRegion(String id) {
    _regionId = _regionId == id ? null : id;
    _specialtyId = null;
    _placeId = null;
    notifyListeners();
  }

  /// 특산물을 고르면 그 지역도 함께 골라 지도에 표시합니다.
  void selectSpecialty(String id) {
    final hit = findSpecialty(regions, id);
    if (hit == null) return;
    _regionId = hit.region.id;
    _specialtyId = id;
    _placeId = null;
    notifyListeners();
  }

  void closeSpecialty() {
    _specialtyId = null;
    notifyListeners();
  }

  /// 같은 장소를 다시 누르면 닫습니다.
  void selectPlace(String id) {
    _placeId = _placeId == id ? null : id;
    notifyListeners();
  }

  /// 목록에서 장소를 골라 지도로 갈 때: 다시 눌러도 닫히지 않고 늘 그 장소를 엽니다.
  void showPlace(String id) {
    _placeId = id;
    notifyListeners();
  }

  void closePlace() {
    _placeId = null;
    notifyListeners();
  }

  void toggleCarFree() {
    carFreeOnly = !carFreeOnly;
    notifyListeners();
  }

  /// 축제 달력의 "지도에서 보기": 그 지역을 고르고(다시 눌러도 풀리지 않게), 축제 장소가 있으면 그 핀도 엽니다.
  void showOnMap(String regionId, String? placeId) {
    _regionId = regionId;
    _specialtyId = null;
    _placeId = placeId;
    notifyListeners();
  }

  /// 제철 탭을 다른 달로 (학습 안내자의 "n월 제철 보기")
  void showSeason(int m) {
    _seasonMonth = m == month ? null : m;
    notifyListeners();
  }

  /// 제철 탭을 이번 달로 되돌립니다.
  void resetSeason() {
    _seasonMonth = null;
    notifyListeners();
  }

  /// 학습 안내자가 보낸 화면 동작을 상태에 적용합니다(화면 이동은 하지 않음 · 웹 SpecialtyExplorer 의 runGuideAction 과 같은 일).
  void applyGuideAction(GuideAction a) {
    switch (a) {
      case SelectRegion(:final id):
        if (findRegion(regions, id) != null) showOnMap(id, null);
      case OpenSpecialty(:final id):
        selectSpecialty(id);
      case OpenPlace(:final id):
        if (findPlace(places, id) != null) showPlace(id);
      case FilterPlaces(kind: final k, :final carFree):
        kind = k != null && placeKinds.contains(k) ? k : null;
        carFreeOnly = carFree;
        notifyListeners();
      case ShowSeason(month: final m):
        showSeason(m);
      case StartQuiz():
        break; // 퀴즈는 대화 안에서 냅니다(ChatController)
    }
  }

  /// 범례를 누르면 그 종류만, 같은 종류를 다시 누르면 전부.
  void toggleKind(String k) {
    kind = kind == k ? null : k;
    notifyListeners();
  }
}

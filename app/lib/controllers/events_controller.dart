import 'package:flutter/foundation.dart';

import '../api/api_client.dart';
import '../i18n.dart';
import '../models/gotgan.dart';
import 'guide_controller.dart' show LoadStatus;
import 'safe_notifier.dart';

/// 축제 달력의 상태: 서버에서 받은 축제 목록 · 고른 달. (웹의 hooks/useEvents.ts 와 같은 일)
/// 특산물 안내(GuideController)와 따로 둡니다. 축제를 못 받아도 지도·특산물은 그대로 보여야 하기 때문입니다.
class EventsController extends ChangeNotifier with SafeNotifier {
  EventsController({required this.api, Lang lang = Lang.ko, int? month})
      : _lang = lang,
        month = month ?? DateTime.now().month;

  final ApiClient api;

  Lang _lang;
  Lang get lang => _lang;

  /// 달력에서 고른 달(1~12). 처음은 이번 달.
  int month;

  LoadStatus status = LoadStatus.loading;
  List<FestivalEvent> events = const [];

  // 언어를 빠르게 바꿨을 때 늦게 온 앞 요청이 새 언어의 목록을 덮지 않게 합니다(GuideController 와 같은 방법).
  int _request = 0;

  Future<void> load() async {
    final request = ++_request;
    status = LoadStatus.loading;
    notifyListeners();
    try {
      final loaded = await api.getEvents(lang: _lang);
      if (isDisposed || request != _request) return;
      events = loaded;
      status = LoadStatus.ready;
    } on ApiException catch (e) {
      if (isDisposed || request != _request) return;
      debugPrint('축제 달력을 불러오지 못했어요: $e');
      status = LoadStatus.error;
    }
    notifyListeners();
  }

  /// 언어가 바뀌면 그 언어로 다시 받습니다. 고른 달은 그대로 둡니다.
  Future<void> setLang(Lang lang) async {
    if (lang == _lang) return;
    _lang = lang;
    await load();
  }

  void setMonth(int m) {
    if (m < 1 || m > 12 || m == month) return;
    month = m;
    notifyListeners();
  }
}

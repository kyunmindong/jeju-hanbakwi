// 탭과 화면 사이를 오가는 이동. 여러 화면(지도 · 제철 · 모든 특산물 · 만날 곳 · 상세)이 함께 씁니다.
// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../chat.dart';
import 'map_screen.dart';
import 'specialty_detail_screen.dart';

/// 특산물을 고르고 상세 화면을 엽니다. 그 특산물의 지역도 함께 골라져 지도에 표시됩니다.
void openSpecialty(BuildContext context, String id) {
  AppScope.of(context).guide.selectSpecialty(id);
  Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const SpecialtyDetailScreen()));
}

/// 장소를 지도에서 보여 줍니다: 지도 탭으로 옮기고, 그 장소를 고르고, 지도가 보이게 화면을 올립니다.
void showPlaceOnMap(BuildContext context, String placeId) {
  AppScope.of(context).guide.showPlace(placeId);
  _goToMap(context);
}

/// 축제 달력의 "지도에서 보기": 축제가 열리는 지역을 고르고(장소가 있으면 그 핀도) 지도로 갑니다.
void showRegionOnMap(BuildContext context, String regionId, String? placeId) {
  AppScope.of(context).guide.showOnMap(regionId, placeId);
  _goToMap(context);
}

/// 특산물 상세의 "퀴즈로 확인하기": 퀴즈 탭으로 옮깁니다(상세 화면은 닫힘).
void showQuiz(BuildContext context) {
  AppScope.of(context).shell.goTab(ShellController.quizTab);
  Navigator.of(context).popUntil((route) => route.isFirst);
}

/// 학습 안내자 답 아래 버튼: 그 동작을 적용하고 그 화면으로 옮깁니다(대화 화면은 닫힘 · 상세는 대화 위에 열림).
void runGuideAction(BuildContext context, GuideAction a) {
  final scope = AppScope.of(context);
  switch (a) {
    case SelectRegion(:final id):
      showRegionOnMap(context, id, null);
    case OpenSpecialty(:final id):
      openSpecialty(context, id);
    case OpenPlace(:final id):
      showPlaceOnMap(context, id);
    case FilterPlaces():
      scope.guide.applyGuideAction(a);
      scope.shell.goTab(ShellController.placesTab);
      Navigator.of(context).popUntil((route) => route.isFirst);
    case ShowSeason():
      scope.guide.applyGuideAction(a);
      scope.shell.goTab(ShellController.seasonTab);
      Navigator.of(context).popUntil((route) => route.isFirst);
    case StartQuiz():
      break;
  }
}

void _goToMap(BuildContext context, [GlobalKey? target]) {
  final scope = AppScope.of(context);
  scope.shell.goTab(ShellController.mapTab);
  Navigator.of(context).popUntil((route) => route.isFirst);
  // 탭이 바뀌어 지도 화면이 그려진 다음에 옮겨야 지도의 자리를 알 수 있습니다.
  WidgetsBinding.instance.addPostFrameCallback((_) {
    final mapContext = (target ?? MapScreen.mapKey).currentContext;
    if (mapContext != null && mapContext.mounted) {
      Scrollable.ensureVisible(mapContext, duration: const Duration(milliseconds: 300));
    }
  });
}

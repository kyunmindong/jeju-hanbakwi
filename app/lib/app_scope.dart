// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import 'api/api_client.dart';
import 'controllers/chat_controller.dart';
import 'controllers/events_controller.dart';
import 'controllers/guide_controller.dart';
import 'controllers/member_controller.dart';
import 'header_fade.dart';
import 'quiz_record.dart';

/// 하단 탭 이동을 맡는 작은 컨트롤러. (다른 탭에서 "지도에서 보기"를 누르면 지도 탭으로 옮기려고)
class ShellController extends ChangeNotifier {
  int tab = 0;

  static const mapTab = 0;
  static const seasonTab = 1;
  static const placesTab = 3;
  static const quizTab = 4;

  /// 머리말 보임 · 숨김. 아래로 내리면 흐려지며 사라지고, 위로 올리거나 맨 위면 다시 나타납니다.
  final header = HeaderFade();

  void goTab(int index) {
    if (index == tab) return;
    tab = index;
    header.reset(); // 탭마다 스크롤 자리가 달라서, 새 탭에서는 머리말부터 보여 줍니다.
    notifyListeners();
  }

  /// 탭 화면의 세로 스크롤 위치. 머리말 보임이 바뀔 때만 다시 그립니다.
  void onScroll(double offset) {
    if (header.update(offset)) notifyListeners();
  }
}

/// 화면 어디서든 api · 특산물 안내 상태 · 축제 달력 상태 · 탭 컨트롤러를 꺼내 쓰게 해 주는 통로.
/// (provider 같은 패키지 없이 Flutter 기본 InheritedWidget 만 씁니다.)
class AppScope extends InheritedWidget {
  const AppScope({
    super.key,
    required this.api,
    required this.guide,
    required this.events,
    required this.shell,
    required this.chat,
    required this.member,
    required this.quizRecords,
    required super.child,
  });

  final ApiClient api;
  final GuideController guide;
  final EventsController events;
  final ShellController shell;

  /// 학습 안내자 대화 (앱을 연 동안만 들고 있음)
  final ChatController chat;

  /// 사이트 회원(선택). 로그인하지 않아도 다른 기능은 그대로입니다.
  final MemberController member;

  /// 퀴즈 기록 · 배지를 이 기기에 읽고 쓰는 곳
  final QuizRecordStore quizRecords;

  static AppScope of(BuildContext context) {
    final scope = context.dependOnInheritedWidgetOfExactType<AppScope>();
    assert(scope != null, 'AppScope 가 위젯 트리에 없어요.');
    return scope!;
  }

  // 안에 든 객체들은 바뀌지 않으므로 다시 그릴 필요가 없습니다. (바뀌는 값은 ListenableBuilder 로 듣습니다)
  @override
  bool updateShouldNotify(AppScope oldWidget) => false;
}

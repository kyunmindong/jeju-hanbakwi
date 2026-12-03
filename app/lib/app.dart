// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import 'api/api_client.dart';
import 'app_scope.dart';
import 'brand.dart';
import 'controllers/chat_controller.dart';
import 'controllers/events_controller.dart';
import 'controllers/guide_controller.dart';
import 'guide_access.dart';
import 'i18n.dart';
import 'screens/home_shell.dart';
import 'theme.dart';

/// 앱의 뿌리. api 를 밖에서 받으므로 테스트에서 가짜 서버를 넣을 수 있습니다.
class JejuApp extends StatefulWidget {
  const JejuApp({super.key, required this.api, this.lang = Lang.ko, this.access});
  final ApiClient api;

  /// 기기 번호 · 본인 키를 저장하는 곳(main.dart 가 휴대폰 저장소로 만듦). 없으면 앱을 연 동안만 기억.
  final GuideAccess? access;

  /// 처음 보여 줄 언어(기기 언어로 고름, main.dart).
  final Lang lang;

  @override
  State<JejuApp> createState() => _JejuAppState();
}

class _JejuAppState extends State<JejuApp> {
  late final ShellController _shell = ShellController();
  late final GuideController _guide = GuideController(api: widget.api, lang: widget.lang)..load();
  late final EventsController _events = EventsController(api: widget.api, lang: widget.lang)..load();
  late final ChatController _chat = ChatController(api: widget.api, guide: _guide, access: widget.access);

  @override
  void initState() {
    super.initState();
    // 언어는 머리말에서 GuideController 로 바꿉니다. 축제 달력도 같은 언어로 따라 바꿔 받습니다.
    _guide.addListener(_followLang);
  }

  void _followLang() => _events.setLang(_guide.lang);

  @override
  void dispose() {
    _guide.removeListener(_followLang);
    _guide.dispose();
    _events.dispose();
    _chat.dispose();
    _shell.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AppScope(
      api: widget.api,
      guide: _guide,
      events: _events,
      shell: _shell,
      chat: _chat,
      child: MaterialApp(
        title: Brand.name,
        debugShowCheckedModeBanner: false,
        theme: buildTheme(),
        home: const HomeShell(),
      ),
    );
  }
}

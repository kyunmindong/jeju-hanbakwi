import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';

/// 바깥 브라우저로 주소를 엽니다(사진 원본 · 축제 공식 홈페이지 · 일정 출처).
/// 브라우저를 열 수 없는 기기(테스트 등)에서는 주소를 복사해 두어 직접 열 수 있게 합니다.
Future<void> openExternal(String url) async {
  final ok = await launchUrl(Uri.parse(url), mode: LaunchMode.externalApplication).catchError((_) => false);
  if (!ok) await Clipboard.setData(ClipboardData(text: url));
}

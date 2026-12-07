import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';

/// DB · API 에서 온 주소 가운데 http(s) 만 통과시킵니다 (OWASP — intent: · file: · javascript: 같은 주소 막기).
Uri? safeWebUri(String url) {
  final uri = Uri.tryParse(url.trim());
  if (uri == null || !(uri.scheme == 'https' || uri.scheme == 'http') || uri.host.isEmpty) return null;
  return uri;
}

/// 바깥 브라우저로 주소를 엽니다(사진 원본 · 축제 공식 홈페이지 · 일정 출처).
/// 브라우저를 열 수 없는 기기(테스트 등)에서는 주소를 복사해 두어 직접 열 수 있게 합니다.
/// http(s) 가 아닌 주소는 열지도 복사하지도 않습니다.
Future<void> openExternal(String url) async {
  final uri = safeWebUri(url);
  if (uri == null) return;
  final ok = await launchUrl(uri, mode: LaunchMode.externalApplication).catchError((_) => false);
  if (!ok) await Clipboard.setData(ClipboardData(text: uri.toString()));
}

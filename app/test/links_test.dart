import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/widgets/links.dart';

void main() {
  test('http(s) 주소만 연다', () {
    expect(safeWebUri('https://www.visitjeju.net/kr')?.host, 'www.visitjeju.net');
    expect(safeWebUri(' http://example.org/a ')?.scheme, 'http');
  });

  test('javascript: · intent: · file: · 빈 주소는 막는다', () {
    expect(safeWebUri('javascript:alert(1)'), isNull);
    expect(safeWebUri('intent://scan#Intent;scheme=zxing;end'), isNull);
    expect(safeWebUri('file:///data/data/x'), isNull);
    expect(safeWebUri('https://'), isNull);
    expect(safeWebUri(''), isNull);
  });
}

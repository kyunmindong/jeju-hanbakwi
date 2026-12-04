// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/i18n.dart';
import 'package:jeju_hanbakwi/widgets/season_tag.dart';
import 'package:jeju_hanbakwi/models/gotgan.dart';
import 'package:jeju_hanbakwi/photos.dart';
import 'package:jeju_hanbakwi/quiz.dart';

/// 언어별 문구와 날짜·금액 표기. 웹의 i18n.test.ts 와 같은 결과가 나와야 합니다.
void main() {
  test('네 언어 모두 배우는 순서가 같은 네 단계, 퀴즈 종류마다 이름과 문제 글이 있다', () {
    for (final lang in Lang.values) {
      final learn = messagesOf(lang).learn;
      expect(learn.steps.length, 4, reason: lang.code);
      for (final (title, body) in learn.steps) {
        expect(title.trim(), isNotEmpty, reason: lang.code);
        expect(body.trim(), isNotEmpty, reason: lang.code);
      }
      for (final kind in QuizKind.values) {
        expect(learn.quiz.kinds[kind], isNotNull, reason: '${lang.code} $kind');
        expect(learn.quiz.ask(kind, '3'), isNotEmpty);
      }
    }
    expect(messagesOf(Lang.en).learn.quiz.ask(QuizKind.season, '3'), 'Which specialty is in season in March?');
  });

  test('상세 단계 제목은 종류에 맞게: 원재료는 자랄까 · 잡힐까, 음식은 이 지역 음식 · 상품', () {
    expect(stepGroupOf('과일'), StepGroup.grown);
    expect(stepGroupOf('수산물'), StepGroup.caught);
    expect(stepGroupOf('수산물', 'agar-seaweed'), StepGroup.grown); // 우뭇가사리(바다풀)는 "어디서 자랄까"
    expect(stepGroupOf('축산물'), StepGroup.raised);
    expect(stepGroupOf('전통 음식'), StepGroup.food);
    final ko = messagesOf(Lang.ko).learn.detailSteps;
    expect(ko[StepGroup.caught]![0], '어디서 잡힐까');
    expect(ko[StepGroup.food]![1], '어떻게 이 지역 음식이 되었을까');
    expect(ko[StepGroup.food]![3], '어떻게 상품으로 이어졌을까');
    for (final lang in Lang.values) {
      for (final g in StepGroup.values) {
        final titles = messagesOf(lang).learn.detailSteps[g]!;
        expect(titles.length, 4, reason: '${lang.code} $g');
        expect(titles.every((x) => x.trim().isNotEmpty), isTrue);
      }
    }
  });

  test("특산품 문장: 받침에 맞춰 을/를 — '오메기떡을 활용한 특산품 2가지'", () {
    expect(objectParticle('오메기떡'), '을');
    expect(objectParticle('고사리'), '를');
    expect(objectParticle('Omegi'), '을(를)');
    expect(messagesOf(Lang.ko).detail.productsTitle('오메기떡', 2), '오메기떡을 활용한 특산품 2가지');
    expect(messagesOf(Lang.ko).detail.productsTitle('우뭇가사리', 2), '우뭇가사리를 활용한 특산품 2가지');
    expect(messagesOf(Lang.en).detail.productsTitle('Buckwheat', 1), '1 product made with Buckwheat');
  });

  test('detectLang: 기기 언어로 고르고, 한·일·중이 아니면 영어', () {
    expect(detectLang(['ja-JP', 'en-US']), Lang.ja);
    expect(detectLang(['zh-Hans-CN']), Lang.zh);
    expect(detectLang(['ko_KR']), Lang.ko);
    expect(detectLang(['fr-FR']), Lang.en);
    expect(detectLang([]), Lang.ko);
  });

  test('formatSeasonIn: 이어진 달은 범위로, 끊기면 나눠서, 일 년 내내는 따로', () {
    expect(formatSeasonIn([12, 1, 2], Lang.ko), '12월~2월');
    expect(formatSeasonIn([12, 1, 2], Lang.en), 'Dec–Feb');
    expect(formatSeasonIn([3, 4, 10, 11], Lang.ja), '3月〜4月 · 10月〜11月');
    expect(formatSeasonIn([5], Lang.zh), '5月');
    expect(formatSeasonIn(List.generate(12, (i) => i + 1), Lang.ko), '일 년 내내');
    expect(formatSeasonIn([], Lang.ko), '');
  });

  test('formatWon · groupDigits', () {
    expect(formatWon(25000, Lang.ko), '25,000원');
    expect(formatWon(25000, Lang.en), '₩25,000');
    expect(groupDigits(127474), '127,474');
    expect(groupDigits(999), '999');
    expect(groupDigits(1000000), '1,000,000');
  });

  test('licenseName: 퍼블릭 도메인은 그 언어로, CC 이름은 그대로 (사진 표 전체에 한글이 남지 않음)', () {
    expect(licenseName('퍼블릭 도메인', Lang.en), 'Public domain');
    expect(licenseName('퍼블릭 도메인', Lang.ja), 'パブリックドメイン');
    expect(licenseName('퍼블릭 도메인', Lang.zh), '公有领域');
    expect(licenseName('퍼블릭 도메인', Lang.ko), '퍼블릭 도메인');
    expect(licenseName('CC BY-SA 2.0 KR', Lang.en), 'CC BY-SA 2.0 KR');
    final all = [...heroPhotos, ...specialtyPhotos.values, ...productPhotos.values];
    for (final lang in [Lang.en, Lang.ja, Lang.zh]) {
      final left = all.where((p) => RegExp('[가-힣]').hasMatch(licenseName(p.license, lang)));
      expect(left, isEmpty, reason: lang.code);
    }
  });

  test('authorName: 기관 이름은 그 언어로, 사람이 쓴 이름은 그대로 (웹과 같은 결과)', () {
    expect(authorName('미국 농무부', Lang.en), 'U.S. Department of Agriculture');
    expect(authorName('국립국어원', Lang.ja), '国立国語院');
    expect(authorName('가와하라 게이가 (시볼트 수집품)', Lang.zh), '川原庆贺（西博尔德收藏）');
    expect(authorName('미국 농무부', Lang.ko), '미국 농무부');
    expect(authorName('Batholith', Lang.en), 'Batholith');
    final all = [...heroPhotos, ...specialtyPhotos.values, ...productPhotos.values];
    for (final lang in [Lang.en, Lang.ja, Lang.zh]) {
      final left = {for (final p in all) authorName(p.author, lang)}.where((a) => RegExp('[가-힣]').hasMatch(a)).toList()
        ..sort();
      expect(left, ['공석배', '대경라이프', '세미짱', '신동혁'], reason: lang.code);
    }
  });

  test('shortName: 괄호 속 풀이를 뺀다 (전각 괄호도)', () {
    expect(shortName('Omegi-tteok (millet rice cake)'), 'Omegi-tteok');
    expect(shortName('オメギトック（粟の餅）'), 'オメギトック');
    expect(shortName('오메기떡'), '오메기떡');
  });

  test('네 언어 모두 서버의 분류 · 장소 종류 · 가는 방법 · 자라는 까닭을 번역해 둔다', () {
    for (final lang in Lang.values) {
      final t = messagesOf(lang);
      for (final c in categories) {
        expect(t.categories.containsKey(c), isTrue, reason: '${lang.code} 분류 $c');
      }
      for (final k in placeKinds) {
        expect(t.kinds.containsKey(k), isTrue, reason: '${lang.code} 종류 $k');
      }
      for (final m in travelModes) {
        expect(t.travel.modes.containsKey(m), isTrue, reason: '${lang.code} 가는 방법 $m');
      }
      for (final f in envFactors) {
        expect(t.life.factors.containsKey(f), isTrue, reason: '${lang.code} 자라는 까닭 $f');
      }
      expect(t.brand.name, isNotEmpty);
    }
    expect(messagesOf(Lang.en).category('과일'), 'Fruit');
    expect(messagesOf(Lang.ko).category('모르는 분류'), '모르는 분류');
  });

  testWidgets('연중 배지: 일 년 내내 나는 것은 "제철" 대신 "연중", 제철인 것은 "제철 …"', (tester) async {
    await tester.pumpWidget(MaterialApp(
      home: Column(children: [
        SeasonTag(months: List.generate(12, (i) => i + 1), month: 12, lang: Lang.ko),
        const SeasonTag(months: [12, 1, 2], month: 12, lang: Lang.ko),
      ]),
    ));
    expect(find.text('연중'), findsOneWidget);
    expect(find.text('제철 일 년 내내'), findsNothing);
    expect(find.text('제철 12월~2월'), findsOneWidget);
    expect([for (final l in Lang.values) messagesOf(l).season.yearTag], ['연중', 'Year-round', '通年', '全年']);
  });

  test('참고 비용: 0원은 무료, 그 밖에는 1인 금액 (웹과 같음)', () {
    expect(priceText(0, Lang.ko), '무료');
    expect(priceText(0, Lang.en), 'Free');
    expect(priceText(15000, Lang.ko), '참고 비용 1인 15,000원');
  });
}

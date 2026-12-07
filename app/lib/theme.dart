// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

/// 디자인 토큰(docs/design.md 의 "내 주제: 제주 곳간"). 웹의 globals.css 와 같은 값입니다.
/// 참고한 분위기: 차분한 미색 바탕 + 흙빛 강조색 + 큰 제목 (편집 잡지 같은 페이지)
class AppColors {
  static const primary = Color(0xFFB4532A); // 귤빛 흙색: 선택된 지역, 주요 버튼
  static const primaryDark = Color(0xFF93421F); // 버튼 눌림
  static const secondary = Color(0xFF4B6B78); // 바다 청회색: 제철 표시
  static const ink = Color(0xFF2A2622); // 본문 글자
  static const muted = Color(0xFF75706A); // 보조 글자
  static const line = Color(0xFFE2DDD4); // 테두리
  static const sand = Color(0xFFF5F2EC); // 페이지 바탕
  static const surface = Color(0xFFFBFAF7); // 카드 바탕
  static const basalt = Color(0xFF34302C); // 현무암: 머리말 · 어두운 띠

  // 그린 지도
  static const land = Color(0xFFE6DFD2);
  static const forest = Color(0xFFCFD8C4); // 한라산
  static const sea = Color(0xFFE9EEF0);

  // 사진 대신 쓰는 분류별 그림 바탕
  static const catFruit = Color(0xFFF0C9A4);
  static const catVeg = Color(0xFFCDDBB8);
  static const catSea = Color(0xFFC3D5DC);
  static const catMade = Color(0xFFE4D3BB);
  static const catForest = Color(0xFFC9D1B5);
  static const catMeat = Color(0xFFE3C7BB);

  /// 지도 핀: 만날 수 있는 곳의 종류 → 색
  static const pins = <String, Color>{
    '시장': Color(0xFFB4532A),
    '식당': Color(0xFF7B4F8A),
    '카페': Color(0xFF3F6F86),
    '체험·전시': Color(0xFF4F7A45),
  };

  /// 지역 색: 지역을 고르면 이름 버튼·지도 구역을 칠합니다. 대표 특산물에서 따온 색, 흰 글자와 대비 5:1 이상.
  static const regions = <String, Color>{
    'jeju-city': Color(0xFFA3412A), // 제주시내 — 붉은 흙빛 (오메기떡·흑돼지)
    'gujwa': Color(0xFFB4531F), // 구좌·조천 — 당근 주황
    'seongsan': Color(0xFF2B6A8A), // 성산·우도 — 바다 쪽빛
    'pyoseon': Color(0xFF6A5590), // 표선 — 메밀꽃 보랏빛
    'namwon': Color(0xFF9A5A0C), // 남원 — 귤빛 금색
    'seogwipo': Color(0xFFA33F5C), // 서귀포 시내·중문 — 한라봉 장밋빛
    'andeok': Color(0xFF2F7357), // 안덕 — 찻잎 초록
    'daejeong': Color(0xFF7A3D6E), // 대정·모슬포 — 마늘 껍질 자주
    'west': Color(0xFF566F24), // 애월·한림·한경 — 브로콜리 올리브 초록
    'halla': Color(0xFF4C5A3A), // 한라산 중산간 — 짙은 숲 초록
  };

  // 갈옷 · 밭담 (디자인 컨셉 "열두 달 곳간", 2026-12-07): 제주 사람들이 입고 쓰던 물건의 색
  static const gam = Color(0xFFA0643A); // 감물 들인 갈옷 — 전통 음식
  static const moss = Color(0xFF6E7A54); // 밭담 이끼 — 자연 이야기
  static const linen = Color(0xFFECE3D2); // 무명 — 풀이 · 안내 상자
  static const onggi = Color(0xFF5C3B2A); // 옹기 — 퀴즈 도장

  /// 핀 색. 모르는 종류는 보조 글자색.
  static Color pin(String kind) => pins[kind] ?? muted;

  /// 지역 색. 목록에 없는 지역(새로 더한 지역 등)은 기본 강조색.
  static Color region(String id) => regions[id] ?? primary;
}

enum Season { spring, summer, autumn, winter }

/// 달 → 계절. 3~5월 봄, 6~8월 여름, 9~11월 가을, 12~2월 겨울. 범위를 벗어난 값은 12로 나눈 나머지로.
Season seasonOf(int month) {
  final m = ((month - 1) % 12 + 12) % 12 + 1;
  if (m >= 3 && m <= 5) return Season.spring;
  if (m >= 6 && m <= 8) return Season.summer;
  if (m >= 9 && m <= 11) return Season.autumn;
  return Season.winter;
}

/// 한국 시간 기준 오늘의 달. 해외에서 열어도 제주의 철을 따릅니다.
int kstMonth([DateTime? now]) => (now ?? DateTime.now()).toUtc().add(const Duration(hours: 9)).month;

/// 사계절 색: 계절을 대표하는 특산물에서 딴 색. [tint] 바탕 · [accent] 강조 · [deep] 글자(tint 위 대비 4.5:1 이상). 웹 globals.css 와 같은 값.
class SeasonColors {
  const SeasonColors(this.tint, this.accent, this.deep);
  final Color tint;
  final Color accent;
  final Color deep;

  static const spring = SeasonColors(Color(0xFFF5ECC8), Color(0xFFC9A227), Color(0xFF6B5710)); // 유채 · 고사리
  static const summer = SeasonColors(Color(0xFFD9E8EF), Color(0xFF2B6A8A), Color(0xFF1E4E66)); // 바다 쪽빛 · 은갈치
  static const autumn = SeasonColors(Color(0xFFE7E1F0), Color(0xFF6A5590), Color(0xFF4E3D6E)); // 메밀꽃 보랏빛
  static const winter = SeasonColors(Color(0xFFF8E3CC), Color(0xFFD0741F), Color(0xFF8A4510)); // 감귤 귤빛

  static SeasonColors of(Season s) => switch (s) {
        Season.spring => spring,
        Season.summer => summer,
        Season.autumn => autumn,
        Season.winter => winter,
      };

  /// 그 달의 계절색.
  static SeasonColors forMonth(int month) => of(seasonOf(month));

  /// 오늘(한국 시간)의 계절색.
  static SeasonColors get now => forMonth(kstMonth());
}

class AppRadius {
  static const double card = 10; // 선반 칸 (6 → 10, 2026-12-07)
  static const double pill = 999;
}

/// 제목 글자. 웹은 명조체(Noto Serif KR)지만, 앱은 글꼴 파일을 늘리지 않으려고 Pretendard 굵은 글씨로 대신합니다.
TextStyle titleStyle(double size, {Color color = AppColors.ink}) =>
    TextStyle(fontFamily: 'Pretendard', fontSize: size, fontWeight: FontWeight.w700, height: 1.3, color: color);

ThemeData buildTheme() {
  final scheme = ColorScheme.fromSeed(seedColor: AppColors.primary, brightness: Brightness.light).copyWith(
    primary: AppColors.primary,
    secondary: AppColors.secondary,
    surface: AppColors.surface,
    onSurface: AppColors.ink,
    outline: AppColors.line,
  );
  return ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    scaffoldBackgroundColor: AppColors.sand,
    // 글꼴은 앱에 함께 넣은 Pretendard 를 씁니다. (pubspec.yaml 의 fonts)
    // textTheme 은 따로 주지 않습니다. Typography.xxx 를 넣으면 그 안의 Roboto 가 한글 너비를 틀어지게 합니다.
    fontFamily: 'Pretendard',
    // 머리말은 현무암색 바탕에 밝은 글자로 본문과 구분합니다(웹과 같음).
    appBarTheme: const AppBarTheme(
      backgroundColor: AppColors.basalt,
      foregroundColor: AppColors.sand,
      elevation: 0,
      scrolledUnderElevation: 0,
    ),
    dividerTheme: const DividerThemeData(color: AppColors.line, space: 1, thickness: 1),
    filledButtonTheme: FilledButtonThemeData(
      style: ButtonStyle(
        shape: const WidgetStatePropertyAll(StadiumBorder()),
        backgroundColor: WidgetStateProperty.resolveWith(
          (s) => s.contains(WidgetState.pressed) ? AppColors.primaryDark : AppColors.primary,
        ),
        foregroundColor: const WidgetStatePropertyAll(Colors.white),
      ),
    ),
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: AppColors.surface,
      indicatorColor: AppColors.primary.withValues(alpha: 0.15),
    ),
  );
}

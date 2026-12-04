// 화면 문구를 언어별로 한 곳에 모았습니다. (특산물 이름·설명 같은 "내용"은 서버가 ?lang= 으로 번역해 줍니다)
// 웹의 web/src/lib/i18n.ts 와 같은 문구입니다. 한쪽을 고치면 다른 쪽도 함께 고쳐 주세요.
// 새 문구를 더할 때는 Messages 에 먼저 필드를 적으면, 네 언어 중 빠진 곳을 분석기가 알려 줍니다.
// 번역은 AI 로 만든 초안입니다. 원어민 검수를 받으면 여기만 고치면 됩니다.

import 'chat.dart';
import 'member_i18n.dart';
import 'quiz.dart';
import 'quiz_deck.dart';

enum Lang {
  ko('한국어'),
  en('English'),
  ja('日本語'),
  zh('中文');

  const Lang(this.label);

  /// 언어 고르기 메뉴에 보여 줄 이름(그 언어로 적은 이름).
  final String label;

  /// 서버의 ?lang= 값과 같습니다.
  String get code => name;
}

/// 기기 언어 목록(예: ['ja-JP', 'en-US'])으로 처음 보여 줄 언어를 고릅니다. 한·일·중이 아니면 영어.
Lang detectLang(List<String> preferred) {
  for (final tag in preferred) {
    final base = tag.toLowerCase().split(RegExp('[-_]')).first;
    for (final l in Lang.values) {
      if (l.code == base) return l;
    }
  }
  return preferred.isEmpty ? Lang.ko : Lang.en;
}

/// 127474 → "127,474" (intl 패키지 없이 세 자리마다 쉼표)
String groupDigits(int n) {
  final s = n.abs().toString();
  final out = StringBuffer(n < 0 ? '-' : '');
  for (var i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 == 0) out.write(',');
    out.write(s[i]);
  }
  return out.toString();
}

/// 원화 금액. 한국어는 "25,000원", 다른 언어는 "₩25,000"
String formatWon(int won, Lang lang) => lang == Lang.ko ? '${groupDigits(won)}원' : '₩${groupDigits(won)}';

/// 체험의 참고 비용 한 줄. 0원이면 "1인 0원" 대신 "무료". (웹 priceText 와 같음)
String priceText(int won, Lang lang) {
  final d = messagesOf(lang).detail;
  return won <= 0 ? d.free : d.price(formatWon(won, lang));
}

/// 제철 달 목록을 그 언어로. [12,1,2] → "12월~2월" / "Dec–Feb", 일 년 내내 → "일 년 내내" / "all year"
String formatSeasonIn(List<int> months, Lang lang) {
  final s = messagesOf(lang).season;
  if (months.length >= 12) return s.yearRound;
  if (months.isEmpty) return '';
  // 달이 이어지지 않으면(예: 3,4,10,11) 끊긴 곳마다 나눠서 적습니다.
  final runs = <List<int>>[];
  for (final m in months) {
    if (runs.isNotEmpty && runs.last.last % 12 + 1 == m) {
      runs.last.add(m);
    } else {
      runs.add([m]);
    }
  }
  return runs
      .map((r) => r.length == 1 ? s.month(r.first) : '${s.month(r.first)}${s.rangeSep}${s.month(r.last)}')
      .join(' · ');
}

/// 사진 라이선스를 화면 언어로. 사진 표(photos.dart)는 한국어 "퍼블릭 도메인"으로 적어 두고 보여 줄 때만 바꿉니다.
/// "CC BY-SA 4.0" 같은 CC 이름은 나라와 상관없는 이름이라 그대로 둡니다. (웹의 licenseName 과 같음)
String licenseName(String license, Lang lang) =>
    license == '퍼블릭 도메인' ? messagesOf(lang).photoPublicDomain : license;

/// 사진 저작자 중 기관 이름(과 한글로 옮겨 적은 외국 화가 이름)을 그 언어로. 사진 표는 한국어로 그대로 둡니다.
/// 사람이 직접 올린 사진의 이름(신동혁 · 세미짱 같은 위키미디어 사용자 이름)은 본인이 쓴 이름이라 바꾸지 않습니다. (웹의 authorName 과 같음)
const _authorNames = <String, Map<Lang, String>>{
  '대한민국 정부(Korea.net)': {Lang.en: 'Government of the Republic of Korea (Korea.net)', Lang.ja: '大韓民国政府（Korea.net）', Lang.zh: '大韩民国政府（Korea.net）'},
  'Korea.net(해외문화홍보원)': {Lang.en: 'Korea.net (Korean Culture and Information Service)', Lang.ja: 'Korea.net（海外文化広報院）', Lang.zh: 'Korea.net（海外文化宣传院）'},
  '국립국어원': {Lang.en: 'National Institute of Korean Language', Lang.ja: '国立国語院', Lang.zh: '国立国语院'},
  '미국 농무부': {Lang.en: 'U.S. Department of Agriculture', Lang.ja: 'アメリカ合衆国農務省', Lang.zh: '美国农业部'},
  'Peggy Greb (미국 농무부)': {Lang.en: 'Peggy Greb (U.S. Department of Agriculture)', Lang.ja: 'Peggy Greb（アメリカ合衆国農務省）', Lang.zh: 'Peggy Greb（美国农业部）'},
  '가와하라 게이가 (시볼트 수집품)': {Lang.en: 'Kawahara Keiga (Siebold Collection)', Lang.ja: '川原慶賀（シーボルト・コレクション）', Lang.zh: '川原庆贺（西博尔德收藏）'},
};

String authorName(String author, Lang lang) => _authorNames[author]?[lang] ?? author;

/// 괄호 속 풀이를 뺀 짧은 이름. "Omegi-tteok (millet rice cake)" → "Omegi-tteok".
/// 그림 지도처럼 자리가 좁은 곳에 씁니다. 한국어 이름에는 괄호가 없어 그대로입니다.
/// 한국어 낱말 뒤 목적격 조사: 받침이 있으면 "을", 없으면 "를". 한글로 끝나지 않으면 "을(를)" (웹의 objectParticle).
String objectParticle(String word) {
  final w = word.trim();
  if (w.isEmpty) return '을(를)';
  final code = w.codeUnitAt(w.length - 1);
  if (code < 0xAC00 || code > 0xD7A3) return '을(를)';
  return (code - 0xAC00) % 28 == 0 ? '를' : '을';
}

/// 상세 단계 제목을 고르는 묶음: 기르는 것 · 잡는 것 · 가축 · 음식 (웹의 stepGroupOf)
enum StepGroup { grown, caught, raised, food }

// 바다풀은 수산물이지만 물고기처럼 잡는 것이 아니라 바다에서 자라는 것이라 "어디서 자랄까"로 묻습니다.
const _seaPlants = {'agar-seaweed'};

StepGroup stepGroupOf(String category, [String specialtyId = '']) {
  if (_seaPlants.contains(specialtyId)) return StepGroup.grown;
  return switch (category) {
    '수산물' => StepGroup.caught,
    '축산물' => StepGroup.raised,
    '전통 음식' => StepGroup.food,
    _ => StepGroup.grown,
  };
}

String shortName(String name) {
  final short = name.replaceAll(RegExp(r'\s*[（(][^)）]*[)）]'), '').trim();
  return short.isEmpty ? name : short;
}

class BrandText {
  const BrandText({
    required this.name,
    required this.tagline,
    required this.eyebrow,
    required this.greeting,
    required this.lead,
    required this.sampleNotice,
    required this.sampleBadge,
  });
  final String name, tagline, eyebrow, greeting, lead, sampleNotice, sampleBadge;
}

class NavText {
  const NavText({
    required this.map,
    required this.season,
    required this.seasonTab,
    required this.all,
    required this.places,
    required this.quiz,
    required this.language,
  });
  // seasonTab: 앱은 하단 탭을 넷으로 두려고 제철과 축제 달력을 한 탭에 담습니다(웹은 메뉴가 따로).
  final String map, season, seasonTab, all, places, quiz, language;
}

class LoadText {
  const LoadText({
    required this.loading,
    required this.wait,
    required this.errorTitle,
    required this.errorBody,
    required this.retry,
    required this.emptyTitle,
    required this.emptyBody,
  });
  final String loading, wait, errorTitle, errorBody, retry, emptyTitle, emptyBody;
}

class MapText {
  const MapText({required this.title, required this.counts, required this.aria, required this.pickRegion, required this.legend});
  final String title;
  final String Function(int regions, int places) counts;
  final String aria, pickRegion, legend;
}

class RegionText {
  const RegionText({
    required this.guide,
    required this.pickPrompt,
    required this.pickBody,
    required this.publicData,
    required this.source,
    required this.summary,
  });
  final String guide, pickPrompt, pickBody, publicData, source;
  final String Function(String category, int products, bool hasExperience) summary;
}

class FactsText {
  const FactsText({
    required this.citrusLabel,
    required this.tons,
    required this.citrusNote,
    required this.facilitiesLabel,
    required this.facilitiesValue,
    required this.facilitiesNote,
    required this.citrusSource,
    required this.facilitiesSource,
  });
  final String Function(int year) citrusLabel;
  final String Function(int n) tons;
  final String citrusNote;
  final String facilitiesLabel;
  final String Function(int n) facilitiesValue;
  final String facilitiesNote;

  /// 숫자마다 붙는 기준(연도 · 날짜) · 단위 · 출처 (웹의 facts.citrusSource · facilitiesSource)
  final String Function(int year) citrusSource;
  final String facilitiesSource;
}

class SeasonText {
  const SeasonText({
    required this.monthOf,
    required this.title,
    required this.body,
    required this.none,
    required this.tag,
    required this.nowSr,
    required this.barAria,
    required this.yearRound,
    required this.yearTag,
    required this.month,
    required this.rangeSep,
    required this.pickedTitle,
    required this.pickedBody,
    required this.backToNow,
  });
  final String Function(int month) monthOf;
  final String title, body, none;
  final String Function(String range) tag;
  final String nowSr;
  final String Function(String range, int month) barAria;
  final String yearRound;

  /// 일 년 내내 나는 것의 배지("제철" 대신): 연중
  final String yearTag;
  final String Function(int month) month;
  final String rangeSep;

  /// 학습 안내자가 다른 달을 골라 보여 줄 때의 제목 · 설명 · 이번 달로 돌아가기
  final String Function(int month) pickedTitle;
  final String pickedBody, backToNow;
}

/// 특산물 학습 안내자(챗봇). 답은 서버가 사이트 자료로만 만들고(Gemini), 퀴즈 문제는 quiz.dart 가 만듭니다.
class ChatText {
  const ChatText({
    required this.open,
    required this.title,
    required this.close,
    required this.intro,
    required this.notice,
    required this.placeholder,
    required this.send,
    required this.thinking,
    required this.reset,
    required this.examples,
    required this.level,
    required this.errors,
    required this.retry,
    required this.showRegion,
    required this.openSpecialty,
    required this.openPlace,
    required this.filterPlaces,
    required this.showSeason,
    required this.hint,
    required this.why,
    required this.quizTitle,
    required this.key,
  });
  final String open, title, close, intro;

  /// AI 답이 틀릴 수 있다는 안내 (늘 보이게)
  final String notice;
  final String placeholder, send, thinking, reset;
  final List<String> examples;
  final Map<ChatLevel, String> level;
  final Map<ChatErrorKind, String> errors;
  final String retry;
  final String Function(String name) showRegion, openSpecialty, openPlace;

  /// kind: 그 언어의 장소 종류 이름(없으면 전체)
  final String Function(String? kind, bool carFree) filterPlaces;
  final String Function(int month) showSeason;
  final String hint, why, quizTitle;

  /// 하루 무료 횟수 · 본인 Gemini 키
  final ChatKeyText key;
}

/// 학습 안내자의 하루 무료 횟수 · 본인 Gemini 키 칸 (웹 i18n.ts 의 chat.key 와 같은 글)
class ChatKeyText {
  const ChatKeyText({
    required this.freeLeft,
    required this.using,
    required this.add,
    required this.change,
    required this.title,
    required this.why,
    required this.get,
    required this.label,
    required this.save,
    required this.remove,
    required this.invalid,
    required this.shared,
  });
  final String Function(int left, int limit) freeLeft;
  final String Function(String masked) using;
  final String add, change, title, why, get, label, save, remove, invalid, shared;
}

class DetailText {
  const DetailText({
    required this.seasonLegend,
    required this.history,
    required this.nutrients,
    required this.nutrientNote,
    required this.productsTitle,
    required this.experience,
    required this.noExperience,
    required this.price,
    required this.free,
    required this.places,
    required this.noPlaces,
    required this.viewOnMap,
    required this.pinNote,
  });
  final String seasonLegend, history, nutrients, nutrientNote;
  /// 4단계 첫 줄: "오메기떡을 활용한 특산품 2가지" (조사는 받침에 맞춰 붙입니다)
  final String Function(String name, int n) productsTitle;
  final String experience, noExperience;
  final String Function(String won) price;

  /// 참고 비용이 0원일 때
  final String free;
  final String places, noPlaces, viewOnMap, pinNote;
}

/// 가는 길 (장소 안내 · 만날 곳 목록)
class TravelText {
  const TravelText({
    required this.title,
    required this.modes,
    required this.carFree,
    required this.carFreeOnly,
    required this.walk,
    required this.olle,
    required this.marketDays,
    required this.nextMarket,
    required this.todayMarket,
    required this.note,
  });
  final String title;
  final Map<String, String> modes; // 서버의 한국어 값(버스 · 도보 · 배 · 차) → 그 언어
  final String carFree, carFreeOnly, walk;
  final String Function(String course) olle;
  final String Function(String days) marketDays;
  final String Function(String day) nextMarket;
  final String todayMarket, note;

  String mode(String m) => modes[m] ?? m;
}

/// 지역의 자연환경과 이야기 (지역 설명)
class LifeText {
  const LifeText({required this.why, required this.stories, required this.factors});
  final String why, stories;
  final Map<String, String> factors; // 서버의 한국어 까닭(바람 · 흙 …) → 그 언어

  String factor(String f) => factors[f] ?? f;
}

/// 축제 달력
class CalendarText {
  const CalendarText({
    required this.title,
    required this.body,
    required this.festivals,
    required this.nextFestival,
    required this.none,
    required this.experiences,
    required this.noExperiences,
    required this.count,
    required this.themes,
    required this.experienceYes,
    required this.experienceNo,
    required this.lastDates,
    required this.noDates,
    required this.past,
    required this.official,
    required this.source,
    required this.checked,
    required this.changeNote,
    required this.showOnMap,
  });
  final String title, body;
  final String Function(int month) festivals;
  final String none, experiences, noExperiences;

  /// 축제가 없는 달에서, 다음으로 축제가 있는 달로 옮기는 버튼
  final String Function(int month) nextFestival;
  final String Function(int n) count;
  final String themes, experienceYes, experienceNo, lastDates, noDates, past, official, source;
  final String Function(String date) checked;
  final String changeNote, showOnMap;
}

/// 배우는 순서 · 특산물 상세의 단계 · 퀴즈 (웹의 path · detail 단계 · quiz 와 같은 글)
class LearnText {
  const LearnText({
    required this.pathTitle,
    required this.steps,
    required this.mapLead,
    required this.more,
    required this.whereLabel,
    required this.whyNote,
    required this.whyMore,
    required this.pending,
    required this.nutrientsMore,
    required this.quizLink,
    required this.detailSteps,
    required this.quiz,
  });
  final String pathTitle;
  final List<(String, String)> steps; // 네 단계 [제목, 설명]: 어디서 → 왜 거기서 → 어떻게 써 왔나 → 요즘은 어떻게 즐기나
  final String mapLead; // 지도는 "찾아보는 학습 도구"라는 설명
  final String more, whereLabel;
  final String Function(String region) whyNote; // 이 특산물과 바로 이어진 글이 없을 때: 지역 공통 바탕이라는 안내
  final String Function(String region) whyMore; // 바로 이어진 글 뒤에 접어 둔 "이 지역의 다른 자연환경" 제목
  final String pending, nutrientsMore, quizLink;

  /// 상세 다섯 단계 중 ①~④ 제목. 원재료(기르는 것 · 잡는 것 · 가축)와 음식마다 자연스러운 물음이 달라요(웹의 detail.steps).
  final Map<StepGroup, List<String>> detailSteps;
  final QuizText quiz;
}

class QuizText {
  const QuizText({
    required this.title,
    required this.body,
    required this.kinds,
    required this.ask,
    required this.correct,
    required this.wrong,
    required this.learn,
    required this.next,
    required this.score,
    required this.reset,
    required this.explain,
    required this.none,
  });
  final String title, body;
  final Map<QuizKind, String> kinds;
  final String Function(QuizKind kind, String subject) ask;
  final String correct;
  final String Function(String answer) wrong;
  final String learn, next;
  /// 이 화면을 연 뒤 지금까지 푼 점수(저장하지 않음 · 앱을 새로 열면 0부터)
  final String Function(int correct, int total) score;
  final String reset, explain;
  final String none;
}

/// 퀴즈 탭: 재료와 음식 · 지역과 특산물 · 제철 감각 · 제주 생활 이야기 (quiz_deck.dart, 웹의 deck 과 같은 글)
class DeckText {
  const DeckText({
    required this.title,
    required this.body,
    required this.types,
    required this.progress,
    required this.correct,
    required this.wrong,
    required this.open,
    required this.next,
    required this.seeResult,
    required this.roundTitle,
    required this.roundScore,
    required this.totalScore,
    required this.nextRound,
    required this.doneTitle,
    required this.doneBody,
    required this.again,
    required this.empty,
    required this.askRegion,
    required this.explainRegion,
    required this.askSeason,
    required this.explainSeason,
    required this.seasons,
  });
  final String title, body;
  final Map<DeckType, String> types;
  final String Function(int n, int total) progress;
  final String correct;
  final String Function(String answer) wrong;

  /// "자세히 보기" 버튼. 정답 글(문장일 수 있음)이 아니라 특산물 이름을 넣습니다.
  final String Function(String name) open;
  final String next, seeResult, roundTitle;
  final String Function(int correct, int total) roundScore, totalScore;
  final String nextRound, doneTitle;
  final String Function(int correct, int total) doneBody;
  final String again, empty;
  final String Function(String region) askRegion;
  final String Function(String region, List<String> names) explainRegion;
  final String Function(int month, String season) askSeason;
  final String Function(String name, String range) explainSeason;

  /// 봄 · 여름 · 가을 · 겨울 차례
  final List<String> seasons;
}

class Messages {
  const Messages({
    required this.brand,
    required this.nav,
    required this.heroViewMap,
    required this.heroPause,
    required this.heroResume,
    required this.photoBy,
    required this.photoCommons,
    required this.photoPublicDomain,
    required this.load,
    required this.map,
    required this.region,
    required this.facts,
    required this.season,
    required this.detail,
    required this.placeClose,
    required this.placeSpecialties,
    required this.placeKakaoMap,
    required this.allTitle,
    required this.allCount,
    required this.placesTitle,
    required this.placesCount,
    required this.placesNote,
    required this.categories,
    required this.kinds,
    required this.travel,
    required this.life,
    required this.calendar,
    required this.learn,
    required this.deck,
    required this.chat,
    required this.member,
    required this.formatDay,
  });
  final BrandText brand;
  final NavText nav;
  final String heroViewMap;

  /// 첫 화면 배경 사진 바뀌기 · 움직임 멈추기 / 다시 켜기 버튼(화면 읽기 프로그램용 이름)
  final String heroPause, heroResume;
  final String photoBy, photoCommons;
  final String photoPublicDomain; // 사진 표의 "퍼블릭 도메인"을 그 언어로
  final LoadText load;
  final MapText map;
  final RegionText region;
  final FactsText facts;
  final SeasonText season;
  final DetailText detail;
  final String placeClose, placeSpecialties;
  final String placeKakaoMap; // 카카오맵에서 이 장소를 여는 버튼
  final String allTitle;
  final String Function(int n) allCount;
  final String placesTitle;
  final String Function(int n) placesCount;
  final String placesNote;
  final Map<String, String> categories; // 서버의 한국어 분류 → 그 언어
  final Map<String, String> kinds; // 서버의 한국어 장소 종류 → 그 언어
  final TravelText travel;
  final LifeText life;
  final CalendarText calendar;
  final LearnText learn;
  final DeckText deck;
  final ChatText chat;

  /// 회원 화면 문구 (member_i18n.dart)
  final MemberText member;

  /// 날짜를 그 언어 모양으로 (예: 12월 7일 (월)). intl 패키지 없이 씁니다.
  final String Function(DateTime day) formatDay;

  String category(String c) => categories[c] ?? c;
  String kind(String k) => kinds[k] ?? k;
}

Messages messagesOf(Lang lang) => switch (lang) {
      Lang.ko => _ko,
      Lang.en => _en,
      Lang.ja => _ja,
      Lang.zh => _zh,
    };

// DateTime.weekday 는 월요일이 1, 일요일이 7 입니다. (% 7 로 일요일을 0번 칸에)
const _weekKo = ['일', '월', '화', '수', '목', '금', '토'];
const _weekJa = ['日', '月', '火', '水', '木', '金', '土'];
const _weekZh = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const _weekEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const _enMonthsFull = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const _enMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

final _ko = Messages(
  brand: const BrandText(
    name: '제주 곳간',
    tagline: '제주 특산물이 자라고 이어지는 이야기',
    eyebrow: '제주 특산물 배움터 · 학습용',
    greeting: '제주의 땅과 바다가 키운 재료, 사람들의 손으로 이어진 맛.',
    lead: '지역을 고르고, 그곳의 자연이 어떤 재료를 키웠는지, 사람들이 그 재료를 어떻게 먹고 다뤄 왔는지, 오늘 어떤 음식과 특산품으로 이어지는지 차례로 알아보세요.',
    sampleNotice: '학습용 샘플 — 내용은 참고용이에요. 성분 설명은 일반적인 영양 정보이며, 가게 영업 여부는 방문 전에 확인하세요.',
    sampleBadge: '학습용 샘플',
  ),
  nav: const NavText(map: '지도', season: '제철', seasonTab: '제철·축제', all: '모든 특산물', places: '만날 곳', quiz: '퀴즈', language: '언어'),
  heroViewMap: '지도 보기',
  heroPause: '배경 움직임 멈추기',
  heroResume: '배경 움직임 다시 켜기',
  photoBy: '사진',
  photoCommons: '위키미디어 공용',
  photoPublicDomain: '퍼블릭 도메인',
  load: const LoadText(
    loading: '특산물 지도를 불러오는 중이에요…',
    wait: '잠시만 기다려 주세요.',
    errorTitle: '서버에 연결할 수 없어요.',
    errorBody: '인터넷 연결을 확인하거나 잠시 뒤에 다시 시도해 주세요.',
    retry: '다시 시도',
    emptyTitle: '아직 등록된 특산물이 없어요.',
    emptyBody: 'DB 에 특산물 데이터를 넣으면 여기에 나와요.',
  ),
  map: MapText(
    title: '지역과 특산물 지도',
    counts: (r, p) => '$r개 지역 · $p곳',
    aria: '제주 지역 지도. 지역을 누르면 특산물을, 핀을 누르면 만날 수 있는 곳을 볼 수 있어요.',
    pickRegion: '지역 고르기',
    legend: '만날 수 있는 곳',
  ),
  region: RegionText(
    guide: '안내',
    pickPrompt: '지도에서 지역을 눌러 보세요.',
    pickBody: '그 지역의 자연환경과 특산물이 나와요. 특산물을 누르면 사람들이 어떻게 써 왔는지, 오늘 어떤 특산품이 되었는지 이어서 볼 수 있어요. 색깔 핀은 특산물을 직접 만나 보는 시장 · 식당 · 카페 · 박물관이에요.',
    publicData: '공공데이터로 본 이 지역',
    source: '공공데이터포털(data.go.kr) 자료예요. 숫자마다 기준 · 단위 · 출처를 따로 적었어요..',
    summary: (c, n, e) => '$c · 특산품 $n가지${e ? ' · 체험 있음' : ''}',
  ),
  facts: FactsText(
    citrusLabel: (y) => '$y년 감귤 생산량',
    tons: (n) => '${groupDigits(n)}톤',
    citrusNote: '온주밀감·만감류 등 모두 더한 값',
    facilitiesLabel: '농산물 가공시설 수',
    facilitiesValue: (n) => '$n곳',
    facilitiesNote: '이 구역 읍·면·동 주소로 센 시설 수',
    citrusSource: (y) => '기준 연도 $y년 · 단위 톤 · 출처: 서귀포시 감귤 생산 정보 (공공데이터포털, 2024-05-13 기준 자료)',
    facilitiesSource: '기준일 2022-11-03 · 단위 곳 · 출처: 제주 권역별 농산물가공시설 현황 (공공데이터포털)',
  ),
  season: SeasonText(
    monthOf: (m) => '$m월의 제주',
    title: '지금이 제철',
    body: '이번 달이 제철인 특산물이에요. 누르면 어디서 나고 어떻게 쓰이는지 볼 수 있어요.',
    none: '이번 달에 제철인 특산물이 아직 없어요.',
    tag: (r) => '제철 $r',
    nowSr: ' (지금 제철)',
    barAria: (r, m) => '제철 $r, 지금은 $m월',
    yearRound: '일 년 내내',
    yearTag: '연중',
    month: (m) => '$m월',
    rangeSep: '~',
    pickedTitle: (m) => '$m월이 제철',
    pickedBody: '안내자가 고른 달의 제철 특산물이에요. 누르면 어디서 나고 어떻게 쓰이는지 볼 수 있어요.',
    backToNow: '이번 달로 돌아가기',
  ),
  detail: DetailText(
    seasonLegend: '한 해 중 제철 (테두리: 이번 달)',
    history: '제주의 역사와 함께',
    nutrients: '몸에 좋은 성분',
    nutrientNote: '일반적인 영양 정보이며 치료 효과를 뜻하지 않아요.',
    productsTitle: (name, n) => '$name${objectParticle(name)} 활용한 특산품 $n가지',
    experience: '체험',
    noExperience: '이 특산물은 아직 소개할 체험 프로그램이 없어요.',
    price: (won) => '참고 비용 1인 $won',
    free: '무료',
    places: '만날 수 있는 곳',
    noPlaces: '아직 소개할 곳이 없어요.',
    viewOnMap: '지도에서 보기',
    pinNote: '핀 위치는 그림 지도 위 대략적인 자리예요. 영업 여부는 방문 전에 확인하세요.',
  ),
  placeClose: '장소 안내 닫기',
  placeSpecialties: '만날 수 있는 특산물',
  placeKakaoMap: '카카오맵에서 보기',
  allTitle: '모든 특산물',
  allCount: (n) => '$n가지',
  placesTitle: '직접 만나 보는 곳',
  placesCount: (n) => '$n곳',
  placesNote: '배운 특산물을 실제로 보고 맛볼 수 있는 이름난 시장·식당가·카페·박물관이에요. 영업 시간과 휴무는 방문 전에 확인하세요.',
  categories: const {
    '과일': '과일', '채소': '채소', '곡물': '곡물', '수산물': '수산물', //
    '축산물': '축산물', '임산물': '임산물', '차': '차', '전통 음식': '전통 음식',
  },
  kinds: const {'시장': '시장', '식당': '식당', '카페': '카페', '체험·전시': '체험·전시'},
  travel: TravelText(
    title: '가는 길',
    modes: const {'버스': '버스', '도보': '걸어서', '배': '배', '차': '차'},
    carFree: '차 없이 갈 수 있어요',
    carFreeOnly: '차 없이 갈 수 있는 곳만',
    walk: '걸어서 이어 가기',
    olle: (c) => '올레 $c코스',
    marketDays: (d) => '$d일장',
    nextMarket: (d) => '다음 장날 $d',
    todayMarket: '오늘 장이 서요',
    note: '버스 노선과 시간은 바뀔 수 있어요. 출발 전에 제주버스정보(bus.jeju.go.kr)에서 확인하세요.',
  ),
  life: const LifeText(
    why: '왜 여기서 잘 자랄까',
    stories: '마을 이야기',
    factors: {'바람': '바람', '흙': '흙', '바다': '바다', '지형': '땅의 생김새', '햇볕': '햇볕과 기온', '물': '물'},
  ),
  calendar: CalendarText(
    title: '축제 달력',
    body: '달마다 열리는 특산물 축제와, 제철에 해 볼 수 있는 체험이에요.',
    festivals: (m) => '$m월의 축제',
    nextFestival: (m) => '다음 축제가 있는 $m월 보기',
    none: '이 달에는 소개할 축제가 없어요. 아래 체험을 둘러보세요.',
    experiences: '이 달에 해 볼 수 있는 체험',
    noExperiences: '이 달이 제철인 특산물의 체험이 아직 없어요.',
    count: (n) => '$n개',
    themes: '주제 특산물',
    experienceYes: '체험 있음',
    experienceNo: '구경·맛보기',
    lastDates: '확인한 최근 일정',
    noDates: '날짜를 확인하지 못했어요',
    past: '지난 일정 — 다음 일정은 공식 안내를 확인하세요',
    official: '공식 홈페이지',
    source: '일정 출처',
    checked: (d) => '$d 확인',
    changeNote: '축제 일정과 체험은 해마다 바뀔 수 있어요. 가기 전에 공식 안내를 꼭 확인하세요.',
    showOnMap: '지도에서 보기',
  ),
  learn: LearnText(
    pathTitle: '이렇게 배워요',
    steps: const [
      ('어디서 날까', '특산물이 나는 지역과 제철'),
      ('왜 거기서 날까', '그 지역의 바람 · 흙 · 바다'),
      ('어떻게 써 왔을까', '제주 사람들의 음식과 생활'),
      ('요즘은 어떻게 즐길까', '음식과 가공 특산품'),
    ],
    mapLead: '지도는 어느 지역에서 무엇이 나는지 찾아보는 학습 도구예요. 지역을 누르면 그곳의 자연과 특산물이, 특산물을 누르면 쓰임과 특산품이 이어서 나와요.',
    more: '더 알아보기',
    whereLabel: '나는 곳',
    whyNote: (r) => '$r의 땅과 바다 이야기예요. 이 지역 먹을거리가 자라는 공통 바탕이에요.',
    whyMore: (r) => '$r의 다른 자연환경 보기',
    pending: '정보 준비 중이에요.',
    nutrientsMore: '참고: 들어 있는 성분 보기',
    quizLink: '퀴즈로 확인하기',
    detailSteps: {
      StepGroup.grown: ['어디서 자랄까', '왜 거기서 잘 자랄까', '어떻게 써 왔을까', '요즘은 어떻게 즐길까'],
      StepGroup.caught: ['어디서 잡힐까', '왜 거기서 잘 잡힐까', '어떻게 먹어 왔을까', '요즘은 어떻게 즐길까'],
      StepGroup.raised: ['어디서 기를까', '어떻게 이 지역 특산물이 되었을까', '어떻게 먹어 왔을까', '요즘은 어떻게 즐길까'],
      StepGroup.food: ['어느 지역 음식일까', '어떻게 이 지역 음식이 되었을까', '어떻게 먹어 왔을까', '어떻게 상품으로 이어졌을까'],
    },
    quiz: QuizText(
      title: '배운 것 확인하기',
      body: '특산물 설명에서 배운 내용으로 만든 퀴즈예요. 정답은 이 앱이 소개한 내용을 기준으로 하고, 답을 고르면 풀이와 그 특산물의 설명을 볼 수 있어요.',
      kinds: const {QuizKind.environment: '환경 맞히기', QuizKind.nutrient: '성분 맞히기', QuizKind.season: '제철 맞히기'},
      ask: (k, s) => switch (k) {
        QuizKind.environment => '$s — 이 특산물이 잘 자라거나 잡히는 까닭으로 소개한 자연환경은 무엇일까요?',
        QuizKind.nutrient => '$s에 들어 있는 성분으로 소개한 것은 무엇일까요?',
        QuizKind.season => '$s월이 제철인 특산물은 무엇일까요?',
      },
      correct: '정답이에요!',
      wrong: (a) => '아쉬워요. 정답: $a',
      learn: '이 특산물 자세히 배우기',
      next: '다음 문제',
      score: (c, n) => '지금까지 $n문제 중 $c개 맞힘',
      reset: '점수 처음부터',
      explain: '풀이',
      none: '이 종류의 문제를 만들 데이터가 아직 모자라요.',
    ),
  ),
  deck: DeckText(
    title: '둘러보고 알아차리기',
    body: '외운 것을 묻기보다, 둘러보며 "그래서 이 지역과 이어지는구나"를 알아차리는 퀴즈예요. 한 번에 3문제, 답을 고르면 짧은 풀이가 나와요.',
    types: const {DeckType.food: '재료와 음식', DeckType.region: '지역과 특산물', DeckType.season: '제철 감각', DeckType.life: '제주 생활 이야기'},
    progress: (n, total) => '$n / $total',
    correct: '맞았어요!',
    wrong: (a) => '아쉬워요. 정답은 「$a」예요.',
    open: (name) => '$name 자세히 보기',
    next: '다음 문제',
    seeResult: '이번에 알게 된 것 보기',
    roundTitle: '이번에 새로 알게 된 것',
    roundScore: (c, n) => '$n문제 중 $c개를 맞혔어요.',
    totalScore: (c, n) => '지금까지 $n문제 중 $c개',
    nextRound: '다음 3문제 풀기',
    doneTitle: '준비한 문제를 모두 풀었어요',
    doneBody: (c, n) => '모두 $n문제 중 $c개를 맞혔어요. 처음부터 다시 풀어 볼까요?',
    again: '다시 풀기',
    empty: '지금은 문제를 만들 자료가 없어요.',
    askRegion: (r) => '$r에서 만날 수 있는 특산물은 무엇일까요?',
    explainRegion: (r, names) => '$r에서는 ${names.join(', ')}${objectParticle(names.isEmpty ? '' : names.last)} 만날 수 있어요.',
    askSeason: (m, season) => '지금은 $m월, $season이에요. 이맘때 제철로 소개되는 특산물은 무엇일까요?',
    explainSeason: (name, range) => '$name의 제철은 $range이에요.',
    seasons: const ['봄', '여름', '가을', '겨울'],
  ),
  chat: ChatText(
    open: '곳간이에게 묻기',
    title: '곳간이',
    close: '닫기',
    intro: '안녕하세요, 저는 제주의 곳간을 지키는 곳간이예요! 제주 특산물을 함께 찾아봐요. 지역 · 제철 · 맛으로 묻거나, 퀴즈를 내 달라고 해 보세요.',
    notice: '이 사이트의 자료로만 답해요. AI 답이라 틀릴 수 있으니 화면의 자료로 한 번 더 확인해 주세요. 대화는 저장하지 않아요.',
    placeholder: '궁금한 것을 적어 주세요',
    send: '보내기',
    thinking: '자료를 찾는 중…',
    reset: '새 대화',
    examples: ['겨울에 제주에서 나는 채소 알려줘', '오메기떡으로 어떤 걸 만들 수 있어?', '구좌 당근과 대정 마늘을 비교해줘', '구좌 당근에 대해 퀴즈 내줘', '차 없이 갈 수 있는 시장만 보여줘'],
    level: {ChatLevel.easy: '쉽게', ChatLevel.deep: '더 자세히'},
    errors: {
      ChatErrorKind.notReady: '곳간이가 아직 준비 중이에요. 잠시 뒤에 다시 와 주세요.',
      ChatErrorKind.tooFast: '질문이 조금 빨라요. 잠시 쉬었다가 다시 물어봐 주세요.',
      ChatErrorKind.failed: '답을 받지 못했어요. 다시 시도해 주세요.',
      ChatErrorKind.needKey: '오늘 무료 3번을 다 썼어요. 본인 Gemini API 키를 넣으면 계속 물을 수 있어요.',
      ChatErrorKind.badKey: 'Gemini API 키가 맞지 않아요. 키를 다시 확인해 주세요.',
      ChatErrorKind.keyLimited: '질문이 너무 빠르거나, 내 키의 Gemini 사용량이 다 찼어요. 잠시 뒤에 다시 시도해 주세요.',
    },
    retry: '다시 시도',
    showRegion: (n) => '지도에서 $n 보기',
    openSpecialty: (n) => '$n 자세히 보기',
    openPlace: (n) => '$n 지도에서 보기',
    filterPlaces: (k, c) => '${c ? '차 없이 갈 수 있는 ' : ''}${k ?? (c ? '곳' : '만날 수 있는 곳')} 보기',
    showSeason: (m) => '$m월 제철 보기',
    hint: '힌트 줘',
    why: '왜 그게 정답이야?',
    quizTitle: '퀴즈',
    key: ChatKeyText(
      freeLeft: (left, limit) => '오늘 무료 $left/$limit번 남음',
      using: (m) => '내 키로 묻는 중 ($m)',
      add: '내 키 넣기',
      change: '키 바꾸기',
      title: '내 Gemini API 키',
      why: '무료 3번을 다 쓰면 본인 Gemini API 키로 계속 물을 수 있어요. 키는 이 기기에만 저장되고, 질문할 때만 우리 서버를 거쳐 Gemini 로 가요. 서버에는 남기지 않아요.',
      get: 'Google AI Studio 에서 무료 키 만들기',
      label: 'API 키',
      save: '저장',
      remove: '이 기기에서 키 지우기',
      invalid: '키 모양이 아니에요. 영문 · 숫자로 된 키를 그대로 붙여 넣어 주세요.',
      shared: '여럿이 함께 쓰는 기기라면 다 쓴 뒤 키를 지워 주세요.',
    ),
  ),
  member: memberKo,
  formatDay: (d) => '${d.month}월 ${d.day}일 (${_weekKo[d.weekday % 7]})',
);

final _en = Messages(
  brand: const BrandText(
    name: 'Jeju Pantry',
    tagline: "How Jeju's land and sea become food",
    eyebrow: 'Learn about Jeju specialties · for learning',
    greeting: "Ingredients grown by Jeju's land and sea, carried on as food by people's hands.",
    lead: 'Pick a region and follow the story in order: what its nature grows, how people have eaten and handled it, and which dishes and products it becomes today.',
    sampleNotice: 'Learning sample — for reference only. Nutrition notes are general information; please check opening hours before you visit.',
    sampleBadge: 'Learning sample',
  ),
  nav: const NavText(map: 'Map', season: 'In season', seasonTab: 'Seasons', all: 'All specialties', places: 'Where to go', quiz: 'Quiz', language: 'Language'),
  heroViewMap: 'See the map',
  heroPause: 'Pause background motion',
  heroResume: 'Resume background motion',
  photoBy: 'Photo',
  photoCommons: 'Wikimedia Commons',
  photoPublicDomain: 'Public domain',
  load: const LoadText(
    loading: 'Loading the specialty map…',
    wait: 'Just a moment, please.',
    errorTitle: "We can't reach the server.",
    errorBody: 'Check your internet connection or try again in a little while.',
    retry: 'Try again',
    emptyTitle: 'No specialties yet.',
    emptyBody: 'They will appear here once specialty data is added to the database.',
  ),
  map: MapText(
    title: 'Regions and their specialties',
    counts: (r, p) => '$r regions · $p places',
    aria: 'Map of Jeju regions. Tap a region to see its specialties, or a pin to see a place where you can try them.',
    pickRegion: 'Choose a region',
    legend: 'Where to try them',
  ),
  region: RegionText(
    guide: 'Guide',
    pickPrompt: 'Tap a region on the map.',
    pickBody: "You'll see the region's natural setting and its specialties. Tap a specialty to see how people have used it and what products it has become. Colored pins are markets, restaurants, cafés and museums where you can meet it in person.",
    publicData: 'This region in public data',
    source: 'From the Public Data Portal (data.go.kr). Each number shows its date, unit and source..',
    summary: (c, n, e) => '$c · $n product${n == 1 ? '' : 's'}${e ? ' · experience' : ''}',
  ),
  facts: FactsText(
    citrusLabel: (y) => 'Tangerine harvest $y',
    tons: (n) => '${groupDigits(n)} t',
    citrusNote: 'All citrus incl. satsumas and hybrids',
    facilitiesLabel: 'Agricultural processing facilities',
    facilitiesValue: (n) => '$n',
    facilitiesNote: 'Facilities counted by address in this area',
    citrusSource: (y) => 'Year $y · unit: tonnes · Source: Seogwipo tangerine production data (Public Data Portal, data as of 2024-05-13)',
    facilitiesSource: 'As of 2022-11-03 · unit: facilities · Source: Jeju agricultural processing facilities by area (Public Data Portal)',
  ),
  season: SeasonText(
    monthOf: (m) => 'Jeju in ${_enMonths[m - 1]}',
    title: 'In season now',
    body: 'Specialties in season this month. Tap one to see where it comes from and how it is used.',
    none: 'Nothing is in season this month yet.',
    tag: (r) => 'In season $r',
    nowSr: ' (in season now)',
    barAria: (r, m) => 'In season $r; this month is ${_enMonths[m - 1]}',
    yearRound: 'all year',
    yearTag: 'Year-round',
    month: (m) => _enMonths[m - 1],
    rangeSep: '–',
    pickedTitle: (m) => 'In season in ${_enMonthsFull[m - 1]}',
    pickedBody: 'Specialties in season in the month the guide picked. Tap one to see where it comes from and how it is used.',
    backToNow: 'Back to this month',
  ),
  detail: DetailText(
    seasonLegend: 'Season through the year (outline: this month)',
    history: "In Jeju's history",
    nutrients: 'Good for you',
    nutrientNote: 'General nutrition information, not a medical claim.',
    productsTitle: (name, n) => '$n ${n == 1 ? 'product' : 'products'} made with $name',
    experience: 'Experiences',
    noExperience: 'No experience programs to introduce for this specialty yet.',
    price: (won) => 'About $won per person',
    free: 'Free',
    places: 'Where to try it',
    noPlaces: 'No places to introduce yet.',
    viewOnMap: 'Show on map',
    pinNote: 'Pins mark approximate spots on an illustrated map. Please check opening hours before you visit.',
  ),
  placeClose: 'Close place info',
  placeSpecialties: 'Specialties here',
  placeKakaoMap: 'Open in Kakao Map',
  allTitle: 'All specialties',
  allCount: (n) => '$n',
  placesTitle: 'Meet them in person',
  placesCount: (n) => '$n places',
  placesNote: 'Well-known markets, food streets, cafés and museums where you can see and taste what you learned. Please check opening hours and closing days before you visit.',
  categories: const {
    '과일': 'Fruit', '채소': 'Vegetables', '곡물': 'Grains', '수산물': 'Seafood', //
    '축산물': 'Meat', '임산물': 'Forest produce', '차': 'Tea', '전통 음식': 'Traditional food',
  },
  kinds: const {'시장': 'Market', '식당': 'Restaurant', '카페': 'Café', '체험·전시': 'Experience & museum'},
  travel: TravelText(
    title: 'Getting there',
    modes: const {'버스': 'Bus', '도보': 'On foot', '배': 'Ferry', '차': 'Car'},
    carFree: 'Easy without a car',
    carFreeOnly: 'Only places you can reach without a car',
    walk: 'Walk on from here',
    olle: (c) => 'Olle Trail $c',
    marketDays: (d) => 'Market every 5 days ($d…)',
    nextMarket: (d) => 'Next market day: $d',
    todayMarket: 'Market day today',
    note: 'Bus routes and times can change. Check Jeju Bus Information (bus.jeju.go.kr) before you set out.',
  ),
  life: const LifeText(
    why: 'Why it grows well here',
    stories: 'Local stories',
    factors: {'바람': 'Wind', '흙': 'Soil', '바다': 'Sea', '지형': 'Landscape', '햇볕': 'Sun & warmth', '물': 'Water'},
  ),
  calendar: CalendarText(
    title: 'Festival calendar',
    body: 'Specialty festivals held each month, and hands-on experiences you can try while things are in season.',
    festivals: (m) => 'Festivals in ${_enMonths[m - 1]}',
    nextFestival: (m) => 'See the next festival in ${_enMonths[m - 1]}',
    none: 'No festivals to show this month. Take a look at the experiences below.',
    experiences: 'Experiences this month',
    noExperiences: "No experiences for this month's seasonal specialties yet.",
    count: (n) => '$n',
    themes: 'Featured specialties',
    experienceYes: 'Hands-on',
    experienceNo: 'Watch & taste',
    lastDates: 'Latest confirmed dates',
    noDates: 'Dates not confirmed',
    past: 'Past dates — check the official notice for the next edition',
    official: 'Official website',
    source: 'Date source',
    checked: (d) => 'Checked $d',
    changeNote: 'Festival dates and programmes change from year to year. Please check the official notice before you go.',
    showOnMap: 'Show on map',
  ),
  learn: LearnText(
    pathTitle: 'How you learn',
    steps: const [
      ('Where is it from?', 'The region and its season'),
      ('Why there?', 'Wind, soil and sea of that region'),
      ('How was it used?', 'Food and daily life in Jeju'),
      ('What is it today?', 'Dishes and processed products'),
    ],
    mapLead: 'The map is a learning tool for finding what comes from where. Tap a region to see its nature and specialties, then tap a specialty to see how it is used and what it becomes.',
    more: 'Learn more',
    whereLabel: 'Grown in',
    whyNote: (r) => 'The land and sea of $r — the shared backdrop for food from this area.',
    whyMore: (r) => 'More about the natural setting of $r',
    pending: 'Information coming soon.',
    nutrientsMore: 'For reference: what it contains',
    quizLink: 'Check yourself with a quiz',
    detailSteps: {
      StepGroup.grown: ['Where does it grow?', 'Why does it grow well there?', 'How was it used?', 'What is it today?'],
      StepGroup.caught: ['Where is it caught?', 'Why is it caught there?', 'How was it eaten?', 'What is it today?'],
      StepGroup.raised: ['Where is it raised?', 'How did it become a local specialty?', 'How was it eaten?', 'What is it today?'],
      StepGroup.food: ['Which region is it from?', 'How did it become a local dish?', 'How was it eaten?', 'How did it become a product?'],
    },
    quiz: QuizText(
      title: 'Check what you learned',
      body: 'A quiz on what the specialty pages teach. Answers follow what this app describes; after you pick, you see the explanation and can open the specialty.',
      kinds: const {QuizKind.environment: 'Natural setting', QuizKind.nutrient: 'Components', QuizKind.season: 'Season'},
      ask: (k, s) => switch (k) {
        QuizKind.environment => '$s: which natural condition did we describe as a reason it grows or is caught well there?',
        QuizKind.nutrient => 'Which component did we describe as found in $s?',
        QuizKind.season => 'Which specialty is in season in ${_enMonthsFull[int.parse(s) - 1]}?',
      },
      correct: 'Correct!',
      wrong: (a) => 'Not quite. The answer: $a',
      learn: 'Learn about this specialty',
      next: 'Next question',
      score: (c, n) => 'So far: $c of $n correct',
      reset: 'Reset score',
      explain: 'Why',
      none: "There isn't enough data yet for this kind of question.",
    ),
  ),
  deck: DeckText(
    title: 'Look around and connect',
    body: 'Not a memory test: these questions help you notice how each region and its specialties connect. Three questions at a time, with a short explanation after each answer.',
    types: const {DeckType.food: 'Ingredients & dishes', DeckType.region: 'Regions & specialties', DeckType.season: 'Feel the season', DeckType.life: 'Jeju life stories'},
    progress: (n, total) => '$n / $total',
    correct: 'Correct!',
    wrong: (a) => 'Not quite. The answer is "$a".',
    open: (name) => 'Open $name',
    next: 'Next question',
    seeResult: 'See what you learned',
    roundTitle: 'What you just learned',
    roundScore: (c, n) => 'You got $c of $n right.',
    totalScore: (c, n) => 'So far: $c of $n',
    nextRound: 'Next 3 questions',
    doneTitle: "You've finished all the questions",
    doneBody: (c, n) => 'You got $c of $n right in total. Want to start again?',
    again: 'Start again',
    empty: 'There is no data to make questions from right now.',
    askRegion: (r) => 'Which specialty can you find in $r?',
    explainRegion: (r, names) => 'In $r you can find ${names.join(', ')}.',
    askSeason: (m, season) => "It's ${_enMonthsFull[m - 1]}, $season in Jeju. Which specialty is in season around now?",
    explainSeason: (name, range) => '$name is in season $range.',
    seasons: const ['spring', 'summer', 'autumn', 'winter'],
  ),
  chat: ChatText(
    open: 'Ask Gotgani',
    title: 'Gotgani',
    close: 'Close',
    intro: "Hi, I'm Gotgani, keeper of Jeju's storehouse! Let's explore Jeju specialties together. Ask by region, season or taste, or ask for a quiz.",
    notice: "Answers use only this site's data. AI can be wrong, so please check the details on the screen. Chats are not saved.",
    placeholder: 'Ask about Jeju specialties',
    send: 'Send',
    thinking: 'Looking through the data…',
    reset: 'New chat',
    examples: ['Which vegetables grow in Jeju in winter?', 'What can be made from omegi-tteok?', 'Compare Gujwa carrots and Daejeong garlic', 'Give me a quiz about Gujwa carrots', 'Show only markets I can reach without a car'],
    level: {ChatLevel.easy: 'Simple', ChatLevel.deep: 'More detail'},
    errors: {
      ChatErrorKind.notReady: "Gotgani isn't ready yet. Please come back a little later.",
      ChatErrorKind.tooFast: 'That was a bit fast. Please wait a moment and ask again.',
      ChatErrorKind.failed: "Couldn't get an answer. Please try again.",
      ChatErrorKind.needKey: "You've used today's 3 free questions. Add your own Gemini API key to keep asking.",
      ChatErrorKind.badKey: "That Gemini API key didn't work. Please check it again.",
      ChatErrorKind.keyLimited: "Too many questions at once, or your key's Gemini quota is used up. Please try again later.",
    },
    retry: 'Try again',
    showRegion: (n) => 'Show $n on the map',
    openSpecialty: (n) => 'Open $n',
    openPlace: (n) => 'Show $n on the map',
    filterPlaces: (k, c) => 'Show ${k ?? 'places'}${c ? ' reachable without a car' : ''}',
    showSeason: (m) => 'In season in ${_enMonthsFull[m - 1]}',
    hint: 'Give me a hint',
    why: 'Why is that the answer?',
    quizTitle: 'Quiz',
    key: ChatKeyText(
      freeLeft: (left, limit) => '$left of $limit free questions left today',
      using: (m) => 'Using your key ($m)',
      add: 'Add my key',
      change: 'Change key',
      title: 'My Gemini API key',
      why: 'After the 3 free questions, you can keep asking with your own Gemini API key. It is saved only on this device and passes through our server to Gemini only when you ask. Our server never keeps it.',
      get: 'Create a free key in Google AI Studio',
      label: 'API key',
      save: 'Save',
      remove: 'Remove the key from this device',
      invalid: "That doesn't look like a key. Please paste the key exactly as shown.",
      shared: "On a shared device, remove the key when you're done.",
    ),
  ),
  member: memberEn,
  formatDay: (d) => '${_weekEn[d.weekday % 7]}, ${_enMonths[d.month - 1]} ${d.day}',
);

final _ja = Messages(
  brand: const BrandText(
    name: '済州の食料庫',
    tagline: '済州の大地と海が食になるまで',
    eyebrow: '済州特産品の学び場・学習用',
    greeting: '済州の大地と海が育てた食材、人の手で受け継がれた味。',
    lead: '地域を選び、その自然がどんな食材を育てたか、人々がそれをどう食べ扱ってきたか、今どんな料理や特産品につながっているかを順に学びましょう。',
    sampleNotice: '学習用サンプルです。内容は参考程度にご覧ください。栄養の説明は一般的な情報で、お店の営業状況は訪問前にご確認ください。',
    sampleBadge: '学習用サンプル',
  ),
  nav: const NavText(map: '地図', season: '旬', seasonTab: '旬・祭り', all: 'すべての特産品', places: '出会える場所', quiz: 'クイズ', language: '言語'),
  heroViewMap: '地図を見る',
  heroPause: '背景の動きを止める',
  heroResume: '背景の動きを再開',
  photoBy: '写真',
  photoCommons: 'ウィキメディア・コモンズ',
  photoPublicDomain: 'パブリックドメイン',
  load: const LoadText(
    loading: '特産品マップを読み込んでいます…',
    wait: '少々お待ちください。',
    errorTitle: 'サーバーに接続できません。',
    errorBody: 'インターネット接続を確認するか、しばらくしてからもう一度お試しください。',
    retry: 'もう一度試す',
    emptyTitle: 'まだ特産品が登録されていません。',
    emptyBody: 'データベースに特産品を登録すると、ここに表示されます。',
  ),
  map: MapText(
    title: '地域と特産品の地図',
    counts: (r, p) => '$r地域 · $pか所',
    aria: '済州の地域地図。地域を押すと特産品が、ピンを押すと出会える場所が見られます。',
    pickRegion: '地域を選ぶ',
    legend: '出会える場所',
  ),
  region: RegionText(
    guide: 'ご案内',
    pickPrompt: '地図で地域を押してみてください。',
    pickBody: 'その地域の自然環境と特産品が表示されます。特産品を押すと、人々がどう使ってきたか、今どんな特産品になったかを続けて見られます。色付きのピンは、特産品に実際に出会える市場・食堂・カフェ・博物館です。',
    publicData: '公共データで見るこの地域',
    source: '公共データポータル（data.go.kr）の資料です。数字ごとに基準・単位・出典を記しました。',
    summary: (c, n, e) => '$c · 加工品$n種${e ? ' · 体験あり' : ''}',
  ),
  facts: FactsText(
    citrusLabel: (y) => '$y年 みかん生産量',
    tons: (n) => '${groupDigits(n)}トン',
    citrusNote: '温州みかん・中晩柑などの合計',
    facilitiesLabel: '農産物加工施設の数',
    facilitiesValue: (n) => '$nか所',
    facilitiesNote: 'この区域の邑・面・洞の住所で数えた施設数',
    citrusSource: (y) => '基準年 $y年・単位 トン・出典：西帰浦市みかん生産情報（公共データポータル、2024-05-13 基準の資料）',
    facilitiesSource: '基準日 2022-11-03・単位 か所・出典：済州 圏域別農産物加工施設の現況（公共データポータル）',
  ),
  season: SeasonText(
    monthOf: (m) => '$m月の済州',
    title: '今が旬',
    body: '今月が旬の特産品です。押すと、どこで採れてどう使われるかを見られます。',
    none: '今月が旬の特産品はまだありません。',
    tag: (r) => '旬 $r',
    nowSr: '（今が旬）',
    barAria: (r, m) => '旬 $r、今は$m月',
    yearRound: '通年',
    yearTag: '通年',
    month: (m) => '$m月',
    rangeSep: '〜',
    pickedTitle: (m) => '$m月が旬',
    pickedBody: 'ガイドが選んだ月に旬を迎える特産品です。押すと、どこで採れてどう使われるかを見られます。',
    backToNow: '今月に戻る',
  ),
  detail: DetailText(
    seasonLegend: '一年の旬（枠：今月）',
    history: '済州の歴史とともに',
    nutrients: '体に良い成分',
    nutrientNote: '一般的な栄養情報で、治療効果を意味するものではありません。',
    productsTitle: (name, n) => '$nameを使った特産品 $n種',
    experience: '体験',
    noExperience: 'この特産品にはまだご紹介できる体験プログラムがありません。',
    price: (won) => '参考料金 1人 $won',
    free: '無料',
    places: '出会える場所',
    noPlaces: 'まだご紹介できる場所がありません。',
    viewOnMap: '地図で見る',
    pinNote: 'ピンの位置はイラスト地図上のおおよその場所です。営業状況は訪問前にご確認ください。',
  ),
  placeClose: '場所の案内を閉じる',
  placeSpecialties: 'ここで出会える特産品',
  placeKakaoMap: 'カカオマップで見る',
  allTitle: 'すべての特産品',
  allCount: (n) => '$n種',
  placesTitle: '実際に出会える場所',
  placesCount: (n) => '$nか所',
  placesNote: '学んだ特産品を実際に見て味わえる、有名な市場・飲食店街・カフェ・博物館です。営業時間と定休日は訪問前にご確認ください。',
  categories: const {
    '과일': '果物', '채소': '野菜', '곡물': '穀物', '수산물': '水産物', //
    '축산물': '畜産物', '임산물': '林産物', '차': 'お茶', '전통 음식': '伝統料理',
  },
  kinds: const {'시장': '市場', '식당': '食堂', '카페': 'カフェ', '체험·전시': '体験・展示'},
  travel: TravelText(
    title: '行き方',
    modes: const {'버스': 'バス', '도보': '徒歩', '배': '船', '차': '車'},
    carFree: '車なしで行けます',
    carFreeOnly: '車なしで行ける場所だけ',
    walk: '歩いて次へ',
    olle: (c) => 'オルレ $cコース',
    marketDays: (d) => '$dの日の五日市',
    nextMarket: (d) => '次の市の日 $d',
    todayMarket: '今日は市が立ちます',
    note: 'バス路線と時刻は変わることがあります。出発前に済州バス情報(bus.jeju.go.kr)でご確認ください。',
  ),
  life: const LifeText(
    why: 'なぜここでよく育つのか',
    stories: '村の物語',
    factors: {'바람': '風', '흙': '土', '바다': '海', '지형': '地形', '햇볕': '日差しと気温', '물': '水'},
  ),
  calendar: CalendarText(
    title: '祭りカレンダー',
    body: '月ごとに開かれる特産品の祭りと、旬の時期にできる体験です。',
    festivals: (m) => '$m月の祭り',
    nextFestival: (m) => '次の祭りがある$m月を見る',
    none: 'この月に紹介する祭りはありません。下の体験をご覧ください。',
    experiences: 'この月にできる体験',
    noExperiences: 'この月が旬の特産品の体験はまだありません。',
    count: (n) => '$n件',
    themes: 'テーマの特産品',
    experienceYes: '体験あり',
    experienceNo: '見物・試食',
    lastDates: '確認した最近の日程',
    noDates: '日付を確認できませんでした',
    past: '終了した日程 — 次回は公式案内をご確認ください',
    official: '公式サイト',
    source: '日程の出典',
    checked: (d) => '$d 確認',
    changeNote: '祭りの日程と体験は年ごとに変わることがあります。お出かけ前に必ず公式案内をご確認ください。',
    showOnMap: '地図で見る',
  ),
  learn: LearnText(
    pathTitle: '学びの順番',
    steps: const [
      ('どこで採れる？', '産地と旬'),
      ('なぜそこで？', 'その地域の風・土・海'),
      ('どう使ってきた？', '済州の人々の食と暮らし'),
      ('今は何になる？', '料理と加工特産品'),
    ],
    mapLead: '地図は、どの地域で何が採れるかを探す学習ツールです。地域を押すとその自然と特産品が、特産品を押すと使い方と加工特産品が続いて表示されます。',
    more: 'もっと知る',
    whereLabel: '産地',
    whyNote: (r) => '$rの大地と海の話です。この地域の食べ物に共通する土台です。',
    whyMore: (r) => '$rのほかの自然環境を見る',
    pending: '情報は準備中です。',
    nutrientsMore: '参考：含まれる成分を見る',
    quizLink: 'クイズで確かめる',
    detailSteps: {
      StepGroup.grown: ['どこで育つ？', 'なぜそこでよく育つ？', 'どう使ってきた？', '今は何になる？'],
      StepGroup.caught: ['どこで獲れる？', 'なぜそこでよく獲れる？', 'どう食べてきた？', '今は何になる？'],
      StepGroup.raised: ['どこで育てる？', 'どうしてこの地域の特産になった？', 'どう食べてきた？', '今は何になる？'],
      StepGroup.food: ['どこの料理？', 'どうしてこの地域の料理になった？', 'どう食べてきた？', 'どう商品につながった？'],
    },
    quiz: QuizText(
      title: '学んだことを確かめる',
      body: '特産品の説明で学んだ内容から作ったクイズです。正解はこのアプリで紹介した内容が基準です。答えを選ぶと解説とその特産品の説明を見られます。',
      kinds: const {QuizKind.environment: '環境を当てる', QuizKind.nutrient: '成分を当てる', QuizKind.season: '旬を当てる'},
      ask: (k, s) => switch (k) {
        QuizKind.environment => '「$s」がよく育つ・獲れる理由として紹介した自然環境はどれでしょう？',
        QuizKind.nutrient => '「$s」に含まれる成分として紹介したのはどれでしょう？',
        QuizKind.season => '$s月が旬の特産品はどれでしょう？',
      },
      correct: '正解です！',
      wrong: (a) => '惜しい！正解：$a',
      learn: 'この特産品を詳しく学ぶ',
      next: '次の問題',
      score: (c, n) => 'ここまで $n問中$c問正解',
      reset: 'スコアをリセット',
      explain: '解説',
      none: 'この種類の問題を作るデータがまだ足りません。',
    ),
  ),
  deck: DeckText(
    title: '見て回って気づく',
    body: '覚えたことを問うのではなく、見て回りながら「だからこの地域とつながるんだ」と気づくクイズです。1回3問、答えを選ぶと短い解説が出ます。',
    types: const {DeckType.food: '材料と料理', DeckType.region: '地域と特産品', DeckType.season: '旬の感覚', DeckType.life: '済州の暮らしの話'},
    progress: (n, total) => '$n / $total',
    correct: '正解です！',
    wrong: (a) => '残念。正解は「$a」です。',
    open: (name) => '$nameをくわしく見る',
    next: '次の問題',
    seeResult: '今回わかったことを見る',
    roundTitle: '今回新しくわかったこと',
    roundScore: (c, n) => '$n問中$c問正解しました。',
    totalScore: (c, n) => 'これまで$n問中$c問',
    nextRound: '次の3問を解く',
    doneTitle: '用意した問題をすべて解きました',
    doneBody: (c, n) => '全部で$n問中$c問正解しました。最初からもう一度解いてみますか？',
    again: 'もう一度解く',
    empty: 'いまは問題を作るための情報がありません。',
    askRegion: (r) => '$rで出会える特産品はどれでしょう？',
    explainRegion: (r, names) => '$rでは${names.join('、')}に出会えます。',
    askSeason: (m, season) => 'いまは$m月、$seasonです。この時期に旬として紹介されている特産品はどれでしょう？',
    explainSeason: (name, range) => '$nameの旬は$rangeです。',
    seasons: const ['春', '夏', '秋', '冬'],
  ),
  chat: ChatText(
    open: 'コッカニに聞く',
    title: 'コッカニ',
    close: '閉じる',
    intro: 'こんにちは、済州の蔵を守るコッカニです！済州の特産物を一緒に探しましょう。地域・旬・味で聞いたり、クイズを頼んだりしてみてください。',
    notice: 'このサイトの情報だけで答えます。AIの答えは間違うことがあるので、画面の情報でも確かめてください。会話は保存しません。',
    placeholder: '知りたいことを書いてください',
    send: '送信',
    thinking: '情報を探しています…',
    reset: '新しい会話',
    examples: ['冬に済州でとれる野菜を教えて', 'オメギトックで何が作れる？', '旧左のニンジンと大静のニンニクを比べて', '旧左のニンジンのクイズを出して', '車なしで行ける市場だけ見せて'],
    level: {ChatLevel.easy: 'やさしく', ChatLevel.deep: 'くわしく'},
    errors: {
      ChatErrorKind.notReady: 'コッカニはまだ準備中です。しばらくしてからまた来てください。',
      ChatErrorKind.tooFast: '質問が少し速すぎます。少し待ってからもう一度どうぞ。',
      ChatErrorKind.failed: '答えを受け取れませんでした。もう一度お試しください。',
      ChatErrorKind.needKey: '今日の無料3回を使い切りました。自分の Gemini API キーを入れると続けて質問できます。',
      ChatErrorKind.badKey: 'Gemini API キーが正しくありません。もう一度確かめてください。',
      ChatErrorKind.keyLimited: '質問が速すぎるか、自分のキーの Gemini 利用量が上限に達しました。しばらくしてからお試しください。',
    },
    retry: 'もう一度',
    showRegion: (n) => '地図で$nを見る',
    openSpecialty: (n) => '$nをくわしく見る',
    openPlace: (n) => '地図で$nを見る',
    filterPlaces: (k, c) => '${c ? '車なしで行ける' : ''}${k ?? '場所'}を見る',
    showSeason: (m) => '$m月の旬を見る',
    hint: 'ヒントをちょうだい',
    why: 'どうしてそれが正解？',
    quizTitle: 'クイズ',
    key: ChatKeyText(
      freeLeft: (left, limit) => '今日の無料 残り$left/$limit回',
      using: (m) => '自分のキーで質問中 ($m)',
      add: '自分のキーを入れる',
      change: 'キーを変える',
      title: '自分の Gemini API キー',
      why: '無料3回を使い切ったら、自分の Gemini API キーで続けて質問できます。キーはこの端末にだけ保存され、質問するときだけ私たちのサーバーを通って Gemini に送られます。サーバーには残しません。',
      get: 'Google AI Studio で無料のキーを作る',
      label: 'API キー',
      save: '保存',
      remove: 'この端末からキーを消す',
      invalid: 'キーの形ではありません。英数字のキーをそのまま貼り付けてください。',
      shared: '共用の端末なら、使い終わったらキーを消してください。',
    ),
  ),
  member: memberJa,
  formatDay: (d) => '${d.month}月${d.day}日(${_weekJa[d.weekday % 7]})',
);

final _zh = Messages(
  brand: const BrandText(
    name: '济州粮仓',
    tagline: '济州的土地与海洋如何化为美食',
    eyebrow: '济州特产学习站 · 学习用',
    greeting: '济州的土地与海洋孕育的食材，由人们的双手传承的味道。',
    lead: '选择一个地区，依次了解当地自然孕育了哪些食材、人们如何食用和处理它们，以及如今延续成哪些料理和特产。',
    sampleNotice: '学习用示例——内容仅供参考。营养说明为一般信息，店铺营业情况请在前往前确认。',
    sampleBadge: '学习用示例',
  ),
  nav: const NavText(map: '地图', season: '当季', seasonTab: '当季·节庆', all: '全部特产', places: '去哪里', quiz: '测验', language: '语言'),
  heroViewMap: '查看地图',
  heroPause: '暂停背景动画',
  heroResume: '继续背景动画',
  photoBy: '图片',
  photoCommons: '维基共享资源',
  photoPublicDomain: '公有领域',
  load: const LoadText(
    loading: '正在加载特产地图…',
    wait: '请稍候。',
    errorTitle: '无法连接服务器。',
    errorBody: '请检查网络连接，或稍后再试。',
    retry: '重试',
    emptyTitle: '还没有登记特产。',
    emptyBody: '在数据库中添加特产数据后会显示在这里。',
  ),
  map: MapText(
    title: '地区与特产地图',
    counts: (r, p) => '$r个地区 · $p处',
    aria: '济州地区地图。点选地区可查看特产，点选图钉可查看能品尝到的地方。',
    pickRegion: '选择地区',
    legend: '能品尝到的地方',
  ),
  region: RegionText(
    guide: '指南',
    pickPrompt: '请在地图上点选一个地区。',
    pickBody: '这里会显示该地区的自然环境与特产。点击特产，可以继续了解人们如何利用它、如今变成了哪些特产。彩色图钉是能亲身认识特产的市场、餐厅、咖啡馆和博物馆。',
    publicData: '公共数据中的这个地区',
    source: '资料来自公共数据门户（data.go.kr）。每个数字都标明了基准、单位与出处。',
    summary: (c, n, e) => '$c · 加工品$n种${e ? ' · 有体验' : ''}',
  ),
  facts: FactsText(
    citrusLabel: (y) => '$y年柑橘产量',
    tons: (n) => '${groupDigits(n)}吨',
    citrusNote: '温州蜜柑、杂柑等合计',
    facilitiesLabel: '农产品加工设施数量',
    facilitiesValue: (n) => '$n处',
    facilitiesNote: '按本区域邑·面·洞地址统计的设施数',
    citrusSource: (y) => '基准年份 $y年 · 单位 吨 · 出处：西归浦市柑橘生产信息（公共数据门户，2024-05-13 基准资料）',
    facilitiesSource: '基准日 2022-11-03 · 单位 处 · 出处：济州各圈域农产品加工设施现况（公共数据门户）',
  ),
  season: SeasonText(
    monthOf: (m) => '$m月的济州',
    title: '正当季',
    body: '本月当季的特产。点击可了解它产自哪里、如何利用。',
    none: '本月还没有当季特产。',
    tag: (r) => '当季 $r',
    nowSr: '（正当季）',
    barAria: (r, m) => '当季 $r，现在是$m月',
    yearRound: '全年',
    yearTag: '全年',
    month: (m) => '$m月',
    rangeSep: '~',
    pickedTitle: (m) => '$m月当季',
    pickedBody: '向导所选月份的当季特产。点击可了解它产自哪里、如何利用。',
    backToNow: '回到本月',
  ),
  detail: DetailText(
    seasonLegend: '一年中的时令（边框：本月）',
    history: '与济州历史同行',
    nutrients: '有益成分',
    nutrientNote: '为一般营养信息，并不代表治疗效果。',
    productsTitle: (name, n) => '用$name制作的特产 $n种',
    experience: '体验',
    noExperience: '这种特产暂时还没有可介绍的体验项目。',
    price: (won) => '参考费用 每人 $won',
    free: '免费',
    places: '能品尝到的地方',
    noPlaces: '暂时还没有可介绍的地方。',
    viewOnMap: '在地图上查看',
    pinNote: '图钉位置是插画地图上的大致位置。营业情况请在前往前确认。',
  ),
  placeClose: '关闭地点介绍',
  placeSpecialties: '这里能品尝到的特产',
  placeKakaoMap: '在Kakao地图中查看',
  allTitle: '全部特产',
  allCount: (n) => '$n种',
  placesTitle: '亲身认识的地方',
  placesCount: (n) => '$n处',
  placesNote: '可以亲眼看到、亲口品尝所学特产的知名市场、美食街、咖啡馆和博物馆。营业时间和休息日请在前往前确认。',
  categories: const {
    '과일': '水果', '채소': '蔬菜', '곡물': '谷物', '수산물': '水产', //
    '축산물': '畜产', '임산물': '林产', '차': '茶', '전통 음식': '传统美食',
  },
  kinds: const {'시장': '市场', '식당': '餐厅', '카페': '咖啡馆', '체험·전시': '体验·展示'},
  travel: TravelText(
    title: '交通方式',
    modes: const {'버스': '公交', '도보': '步行', '배': '轮渡', '차': '自驾'},
    carFree: '不开车也能去',
    carFreeOnly: '只看不开车也能去的地方',
    walk: '步行可达',
    olle: (c) => '偶来小路 $c 号线',
    marketDays: (d) => '逢$d日开集',
    nextMarket: (d) => '下次集日 $d',
    todayMarket: '今天开集',
    note: '公交线路和时间可能变动。出发前请在济州公交信息(bus.jeju.go.kr)确认。',
  ),
  life: const LifeText(
    why: '为什么在这里长得好',
    stories: '村落故事',
    factors: {'바람': '风', '흙': '土壤', '바다': '大海', '지형': '地形', '햇볕': '阳光与气温', '물': '水'},
  ),
  calendar: CalendarText(
    title: '节庆日历',
    body: '每月举办的特产节庆，以及应季时可以参加的体验。',
    festivals: (m) => '$m月的节庆',
    nextFestival: (m) => '查看下一个有节庆的$m月',
    none: '这个月没有可介绍的节庆。请看看下面的体验。',
    experiences: '这个月可以参加的体验',
    noExperiences: '这个月应季的特产还没有体验项目。',
    count: (n) => '$n个',
    themes: '主题特产',
    experienceYes: '可体验',
    experienceNo: '观赏·品尝',
    lastDates: '已确认的最近日程',
    noDates: '未能确认日期',
    past: '已结束 — 下一届请查看官方通知',
    official: '官方网站',
    source: '日程来源',
    checked: (d) => '$d 确认',
    changeNote: '节庆日程和体验每年可能不同。出发前请务必查看官方通知。',
    showOnMap: '在地图上查看',
  ),
  learn: LearnText(
    pathTitle: '学习顺序',
    steps: const [
      ('产自哪里？', '产地与当季'),
      ('为什么在那里？', '当地的风、土壤与海洋'),
      ('如何利用？', '济州人的饮食与生活'),
      ('如今变成什么？', '料理与加工特产'),
    ],
    mapLead: '地图是查找各地出产什么的学习工具。点击地区可看到当地的自然与特产，再点击特产可了解它的用法和加工特产。',
    more: '了解更多',
    whereLabel: '产地',
    whyNote: (r) => '这是$r的土地与海洋——这一带食物共同的基础。',
    whyMore: (r) => '查看$r的其他自然环境',
    pending: '信息准备中。',
    nutrientsMore: '参考：查看所含成分',
    quizLink: '用测验检验一下',
    detailSteps: {
      StepGroup.grown: ['在哪里生长？', '为什么在那里长得好？', '如何利用？', '如今变成什么？'],
      StepGroup.caught: ['在哪里捕获？', '为什么在那里捕得多？', '过去怎么吃？', '如今变成什么？'],
      StepGroup.raised: ['在哪里饲养？', '怎样成为当地特产？', '过去怎么吃？', '如今变成什么？'],
      StepGroup.food: ['是哪里的料理？', '怎样成为当地料理？', '过去怎么吃？', '怎样变成商品？'],
    },
    quiz: QuizText(
      title: '检验所学',
      body: '根据特产讲解内容制作的测验。答案以本应用介绍的内容为准，选择后可以查看解析和这种特产的讲解。',
      kinds: const {QuizKind.environment: '猜环境', QuizKind.nutrient: '猜成分', QuizKind.season: '猜当季'},
      ask: (k, s) => switch (k) {
        QuizKind.environment => '本应用介绍的“$s”长得好或捕得多的自然环境原因是哪一个？',
        QuizKind.nutrient => '本应用介绍的“$s”所含成分是哪一个？',
        QuizKind.season => '$s月当季的特产是哪一个？',
      },
      correct: '答对了！',
      wrong: (a) => '差一点！正确答案：$a',
      learn: '详细了解这种特产',
      next: '下一题',
      score: (c, n) => '目前 $n题中答对$c题',
      reset: '重新计分',
      explain: '解析',
      none: '目前数据还不足以出这类题。',
    ),
  ),
  deck: DeckText(
    title: '边看边发现',
    body: '不是考你记住了多少，而是在浏览时发现“原来它和这个地区是这样联系的”。每次 3 题，选好答案后会有简短说明。',
    types: const {DeckType.food: '食材与美食', DeckType.region: '地区与特产', DeckType.season: '时令感觉', DeckType.life: '济州生活故事'},
    progress: (n, total) => '$n / $total',
    correct: '答对了！',
    wrong: (a) => '差一点。正确答案是“$a”。',
    open: (name) => '查看$name详情',
    next: '下一题',
    seeResult: '看看这次学到了什么',
    roundTitle: '这次新学到的',
    roundScore: (c, n) => '$n 题中答对了 $c 题。',
    totalScore: (c, n) => '目前 $n 题中答对 $c 题',
    nextRound: '再做 3 题',
    doneTitle: '准备的题目都做完了',
    doneBody: (c, n) => '一共 $n 题，答对了 $c 题。要从头再做一遍吗？',
    again: '重新开始',
    empty: '现在没有可以出题的资料。',
    askRegion: (r) => '在$r可以见到哪种特产？',
    explainRegion: (r, names) => '在$r可以见到${names.join('、')}。',
    askSeason: (m, season) => '现在是$m月，$season。这个时候当季的特产是哪一种？',
    explainSeason: (name, range) => '$name的时令是$range。',
    seasons: const ['春天', '夏天', '秋天', '冬天'],
  ),
  chat: ChatText(
    open: '问问 Gotgani',
    title: 'Gotgani',
    close: '关闭',
    intro: '你好，我是守护济州粮仓的 Gotgani！一起来探索济州特产吧。可以按地区、时令或口味提问，也可以让我出题。',
    notice: '只根据本网站的资料回答。AI 可能出错，请再对照页面上的资料确认。对话不会保存。',
    placeholder: '写下你想知道的',
    send: '发送',
    thinking: '正在查找资料…',
    reset: '新对话',
    examples: ['告诉我冬天济州产的蔬菜', '用 Omegi 糕能做什么？', '比较旧左胡萝卜和大静大蒜', '出一道关于旧左胡萝卜的题', '只显示不开车也能去的市场'],
    level: {ChatLevel.easy: '简单', ChatLevel.deep: '更详细'},
    errors: {
      ChatErrorKind.notReady: 'Gotgani 还在准备中，请稍后再来。',
      ChatErrorKind.tooFast: '提问有点快，请稍等再问。',
      ChatErrorKind.failed: '没能收到回答，请再试一次。',
      ChatErrorKind.needKey: '今天的 3 次免费提问已用完。填入你自己的 Gemini API 密钥即可继续提问。',
      ChatErrorKind.badKey: 'Gemini API 密钥不正确，请再检查一下。',
      ChatErrorKind.keyLimited: '提问太快，或你的密钥的 Gemini 用量已用完。请稍后再试。',
    },
    retry: '再试一次',
    showRegion: (n) => '在地图上看$n',
    openSpecialty: (n) => '查看$n详情',
    openPlace: (n) => '在地图上看$n',
    filterPlaces: (k, c) => '查看${c ? '不开车也能去的' : ''}${k ?? '地点'}',
    showSeason: (m) => '查看$m月时令',
    hint: '给个提示',
    why: '为什么那是正确答案？',
    quizTitle: '测验',
    key: ChatKeyText(
      freeLeft: (left, limit) => '今天还剩 $left/$limit 次免费提问',
      using: (m) => '正在使用你的密钥 ($m)',
      add: '填入我的密钥',
      change: '更换密钥',
      title: '我的 Gemini API 密钥',
      why: '3 次免费提问用完后，可以用你自己的 Gemini API 密钥继续提问。密钥只保存在这台设备上，只在提问时经过我们的服务器发送给 Gemini，服务器不会保存。',
      get: '在 Google AI Studio 免费创建密钥',
      label: 'API 密钥',
      save: '保存',
      remove: '从这台设备删除密钥',
      invalid: '这不像是密钥。请原样粘贴由字母和数字组成的密钥。',
      shared: '如果是多人共用的设备，用完后请删除密钥。',
    ),
  ),
  member: memberZh,
  formatDay: (d) => '${d.month}月${d.day}日 (${_weekZh[d.weekday % 7]})',
);

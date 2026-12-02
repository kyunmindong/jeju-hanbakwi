// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';

import '../config.dart';
import '../i18n.dart';
import '../models/gotgan.dart';
import '../photos.dart';
import '../theme.dart';

/// 사진이 없을 때 쓰는 대체 그림: 분류별 색 바탕 + 가운데 아이콘. 남의 사진을 쓰지 않으려고 직접 그린 그림만 씁니다.
class ProductArt extends StatelessWidget {
  const ProductArt({super.key, required this.category});
  final String category;

  static const _art = <String, (Color, IconData)>{
    '과일': (AppColors.catFruit, Icons.circle_outlined),
    '채소': (AppColors.catVeg, Icons.eco_outlined),
    '곡물': (AppColors.catMade, Icons.grass),
    '수산물': (AppColors.catSea, Icons.set_meal_outlined),
    '축산물': (AppColors.catMeat, Icons.restaurant),
    '임산물': (AppColors.catForest, Icons.forest_outlined),
    '차': (AppColors.catVeg, Icons.emoji_food_beverage_outlined),
    '전통 음식': (AppColors.catMade, Icons.cookie_outlined),
  };

  @override
  Widget build(BuildContext context) {
    final (bg, icon) = _art[category] ?? (AppColors.catMade, Icons.image_outlined);
    return ExcludeSemantics(
      child: ColoredBox(
        color: bg,
        child: Center(child: Icon(icon, size: 36, color: AppColors.ink.withValues(alpha: 0.6))),
      ),
    );
  }
}

/// 웹이 함께 배포하는 사진 파일을 불러옵니다. 못 불러오면 [fallback] 을 보여 줘 자리가 비지 않게 합니다.
class WebPhoto extends StatelessWidget {
  const WebPhoto({super.key, required this.photo, required this.fallback});
  final Photo photo;
  final Widget fallback;

  @override
  Widget build(BuildContext context) {
    return Image.network(
      '${Config.webUrl}${photo.path}',
      fit: BoxFit.cover,
      semanticLabel: photo.alt.isEmpty ? null : photo.alt,
      excludeFromSemantics: photo.alt.isEmpty,
      // 크롬에서 실행할 때 다른 주소(웹 서버)의 사진은 CORS 로 막힐 수 있어, 그럴 땐 <img> 태그로 대신 그립니다.
      webHtmlElementStrategy: WebHtmlElementStrategy.fallback,
      // 불러오는 동안에도 대체 그림을 깔아 두어 깜빡이지 않게 합니다.
      loadingBuilder: (context, child, progress) => progress == null ? child : fallback,
      errorBuilder: (context, error, stack) => fallback,
    );
  }
}

/// 사진 아래 출처 줄: "사진: 저작자 · 라이선스 · 위키미디어 공용". 라이선스를 누르면 원본 페이지를 엽니다.
/// CC BY · CC BY-SA 사진은 이 줄을 꼭 보여 줘야 쓸 수 있습니다.
class PhotoCredit extends StatelessWidget {
  const PhotoCredit({super.key, required this.photo, required this.lang, this.color = AppColors.muted});
  final Photo photo;
  final Lang lang;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final t = messagesOf(lang);
    final style = TextStyle(fontSize: 11, color: color);
    return InkWell(
      onTap: () => _open(context, photo.page),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 4),
        child: Text.rich(
          TextSpan(
            style: style,
            children: [
              TextSpan(text: '${t.photoBy}: ${photo.author} · '),
              TextSpan(text: photo.license, style: style.copyWith(decoration: TextDecoration.underline)),
              TextSpan(text: ' · ${t.photoCommons}'),
            ],
          ),
        ),
      ),
    );
  }

  static Future<void> _open(BuildContext context, String url) async {
    final ok = await launchUrl(Uri.parse(url), mode: LaunchMode.externalApplication).catchError((_) => false);
    // 브라우저를 열 수 없는 기기(테스트 등)에서는 주소를 복사해 두어 직접 열 수 있게 합니다.
    if (!ok) await Clipboard.setData(ClipboardData(text: url));
  }
}

/// 특산물 사진 + 맛·느낌 낱말. 사진을 보며 "고소함", "신선함" 같은 특징을 함께 느끼도록 겹쳐 보여 줍니다.
class SpecialtyPhoto extends StatelessWidget {
  const SpecialtyPhoto({super.key, required this.specialty, required this.lang});
  final Specialty specialty;
  final Lang lang;

  @override
  Widget build(BuildContext context) {
    final photo = specialtyPhotos[specialty.id];
    final art = ProductArt(category: specialty.category);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        ClipRRect(
          borderRadius: BorderRadius.circular(AppRadius.card),
          child: AspectRatio(
            aspectRatio: 16 / 9,
            child: Stack(
              fit: StackFit.expand,
              children: [
                photo == null ? art : WebPhoto(photo: photo, fallback: art),
                // 아래쪽을 어둡게 해 흰 글씨가 어떤 사진 위에서도 읽히게 합니다
                DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.bottomCenter,
                      end: Alignment.topCenter,
                      colors: [AppColors.basalt.withValues(alpha: 0.75), AppColors.basalt.withValues(alpha: 0.1), Colors.transparent],
                    ),
                  ),
                ),
                Positioned(
                  left: 16,
                  right: 16,
                  bottom: 14,
                  child: Wrap(
                    spacing: 16,
                    runSpacing: 2,
                    children: [for (final w in specialty.feel) Text(w, style: titleStyle(24, color: AppColors.surface))],
                  ),
                ),
              ],
            ),
          ),
        ),
        if (photo != null) PhotoCredit(photo: photo, lang: lang),
      ],
    );
  }
}

/// 특산품 카드의 사진(4:3). 사진이 없거나 못 불러오면 분류 그림으로 대신합니다.
class ProductPhoto extends StatelessWidget {
  const ProductPhoto({super.key, required this.productId, required this.category, required this.lang});
  final String productId;
  final String category;
  final Lang lang;

  @override
  Widget build(BuildContext context) {
    final photo = productPhotos[productId];
    final art = ProductArt(category: category);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        ClipRRect(
          borderRadius: BorderRadius.circular(AppRadius.card),
          child: AspectRatio(aspectRatio: 4 / 3, child: photo == null ? art : WebPhoto(photo: photo, fallback: art)),
        ),
        if (photo != null) PhotoCredit(photo: photo, lang: lang),
      ],
    );
  }
}

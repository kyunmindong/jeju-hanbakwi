// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../app_scope.dart';
import '../controllers/guide_controller.dart';
import '../i18n.dart';
import '../search.dart';
import '../theme.dart';
import '../widgets/state_views.dart';
import 'chat_screen.dart';
import 'list_screens.dart';
import 'map_screen.dart';
import 'member_screens.dart';
import 'quiz_screen.dart';
import 'search_screen.dart';

/// 머리말(서비스 이름 · 언어 고르기)과 하단 탭 5개(지도 · 제철·축제 · 모든 특산물 · 만날 곳 · 퀴즈)를 담는 틀.
/// 탭은 웹 머리말의 메뉴와 같은 차례입니다.
class HomeShell extends StatelessWidget {
  const HomeShell({super.key});

  @override
  Widget build(BuildContext context) {
    final scope = AppScope.of(context);
    final guide = scope.guide;
    final shell = scope.shell;
    return ListenableBuilder(
      listenable: Listenable.merge([guide, shell]),
      builder: (context, _) {
        final t = guide.t;
        // 처음 받기 전 · 실패 · 빈 결과일 때는 탭 내용 대신 안내를 보여 줍니다. 서버가 꺼져 있어도 앱은 죽지 않습니다.
        // 언어를 바꿔 다시 받을 때는 이미 받은 내용을 그대로 두고(스크롤 자리 유지) 머리말 아래에 진행 막대만 보여 줍니다.
        final hasData = guide.regions.isNotEmpty;
        final notReady = hasData ? null : loadStateView(status: guide.status, empty: true, onRetry: guide.load, t: t.load);
        final reloadBar = !hasData
            ? null
            : switch (guide.status) {
                LoadStatus.loading => const LinearProgressIndicator(minHeight: 3),
                LoadStatus.error => _RetryBar(message: t.load.errorTitle, retry: t.load.retry, onRetry: guide.load),
                LoadStatus.ready => null,
              };
        final tabs = [
          (icon: Icons.map_outlined, selected: Icons.map, label: t.nav.map),
          (icon: Icons.wb_sunny_outlined, selected: Icons.wb_sunny, label: t.nav.seasonTab),
          (icon: Icons.format_list_bulleted, selected: Icons.format_list_bulleted, label: t.nav.all),
          (icon: Icons.storefront_outlined, selected: Icons.storefront, label: t.nav.places),
          (icon: Icons.quiz_outlined, selected: Icons.quiz, label: t.nav.quiz),
        ];
        final appBar = AppBar(
          primary: false, // 상태 표시줄 자리는 아래 _FadingHeader 가 따로 칠합니다.
          // 서비스 이름은 가운데(웹과 같음). 가운데에 두려면 양쪽에 자리가 있어야 해서
          // 언어 고르기는 왼쪽, 검색 · 회원은 오른쪽에 나눠 둡니다.
          centerTitle: true,
          leading: _LangMenu(current: guide.lang, label: t.nav.language, onChanged: guide.setLang),
          leadingWidth: 136,
          title: Text(t.brand.name, style: titleStyle(18, color: AppColors.sand)),
          actions: [
            IconButton(
              key: const Key('search-button'),
              tooltip: searchTextOf(guide.lang).label,
              icon: const Icon(Icons.search),
              onPressed: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const SearchScreen())),
            ),
            const _AccountButton(),
          ],
          bottom: reloadBar == null
              ? null
              : PreferredSize(preferredSize: Size.fromHeight(guide.status == LoadStatus.error ? 44 : 3), child: reloadBar),
        );
        // 화면 읽기(TalkBack)를 켠 사람에게는 머리말을 늘 보여 줍니다(안 보이는 단추를 찾지 않게).
        final showHeader = shell.header.visible || !hasData || MediaQuery.accessibleNavigationOf(context);
        return Scaffold(
          // 본문을 머리말 뒤까지 펴서, 머리말이 투명해지면 그 자리로 본문이 보이게 합니다.
          // 탭 화면들은 MediaQuery 위쪽 여백(= 머리말 높이)만큼 띄우고 시작합니다.
          extendBodyBehindAppBar: true,
          appBar: _FadingHeader(appBar: appBar, visible: showHeader),
          // IndexedStack: 탭을 바꿔도 각 탭의 스크롤 자리가 남아 있습니다.
          body: notReady != null
              ? Padding(
                  padding: EdgeInsets.only(top: MediaQuery.paddingOf(context).top + appBar.preferredSize.height),
                  child: notReady,
                )
              : NotificationListener<ScrollUpdateNotification>(
                  // 탭 화면의 바깥 세로 목록만 봅니다(안쪽 가로 칩 목록 등은 무시).
                  onNotification: (n) {
                    if (n.depth == 0 && n.metrics.axis == Axis.vertical) shell.onScroll(n.metrics.pixels);
                    return false;
                  },
                  child: IndexedStack(
                    index: shell.tab,
                    children: const [MapScreen(), SeasonScreen(), AllSpecialtiesScreen(), PlacesScreen(), QuizScreen()],
                  ),
                ),
          // 학습 안내자(챗봇) 곳간이 열기. 데이터를 받은 뒤에만 보여 줍니다(안내자가 지도 · 특산물 데이터를 함께 씀).
          floatingActionButton: hasData
              ? FloatingActionButton.extended(
                  onPressed: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const ChatScreen())),
                  backgroundColor: AppColors.ink,
                  foregroundColor: AppColors.sand,
                  icon: const GotganiFace(size: 32),
                  label: Text(t.chat.open),
                )
              : null,
          bottomNavigationBar: NavigationBar(
            selectedIndex: shell.tab,
            onDestinationSelected: shell.goTab,
            labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
            destinations: [
              for (final tab in tabs) NavigationDestination(icon: Icon(tab.icon), selectedIcon: Icon(tab.selected), label: tab.label),
            ],
          ),
        );
      },
    );
  }
}

/// 아래로 스크롤하면 흐려지며 사라지는 머리말.
/// 상태 표시줄 자리는 늘 현무암색으로 남겨 시계 · 배터리 글자가 본문 위에서 안 보이는 일이 없게 합니다.
/// 사라진 동안에는 눌리지 않게 합니다(투명한 단추가 본문 터치를 가로채지 않게).
class _FadingHeader extends StatelessWidget implements PreferredSizeWidget {
  const _FadingHeader({required this.appBar, required this.visible});
  final AppBar appBar;
  final bool visible;

  @override
  Size get preferredSize => appBar.preferredSize;

  @override
  Widget build(BuildContext context) {
    // "애니메이션 줄이기"를 켠 기기에서는 흐려지는 움직임 없이 바로 바꿉니다.
    final duration = MediaQuery.disableAnimationsOf(context) ? Duration.zero : const Duration(milliseconds: 250);
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(height: MediaQuery.paddingOf(context).top, color: AppColors.basalt),
          AnimatedOpacity(
            key: const Key('fading-header'),
            opacity: visible ? 1 : 0,
            duration: duration,
            child: IgnorePointer(ignoring: !visible, child: appBar),
          ),
        ],
      ),
    );
  }
}

/// 이미 받은 내용이 있는데 다시 받기(언어 바꾸기)에 실패했을 때 머리말 아래에 보여 주는 줄.
class _RetryBar extends StatelessWidget {
  const _RetryBar({required this.message, required this.retry, required this.onRetry});
  final String message;
  final String retry;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 44,
      color: AppColors.primaryDark,
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Row(
        children: [
          Expanded(
            child: Text(message, style: const TextStyle(color: Colors.white, fontSize: 13)),
          ),
          TextButton(
            onPressed: onRetry,
            style: TextButton.styleFrom(foregroundColor: Colors.white),
            child: Text(retry),
          ),
        ],
      ),
    );
  }
}

/// 머리말 오른쪽 회원 단추: 로그아웃 상태면 사람 모양(→ 로그인), 로그인했으면 닉네임(→ 내 정보).
/// 회원 상태만 따로 들어, 로그인이 바뀌어도 탭 내용은 다시 그리지 않습니다.
class _AccountButton extends StatelessWidget {
  const _AccountButton();

  @override
  Widget build(BuildContext context) {
    final scope = AppScope.of(context);
    return ListenableBuilder(
      listenable: scope.member,
      builder: (context, _) {
        final m = scope.guide.t.member;
        final member = scope.member;
        final nickname = member.member?.nickname;
        if (!member.loggedIn || nickname == null) {
          return IconButton(
            key: const Key('account-button'),
            tooltip: member.loggedIn ? m.myInfo : m.login,
            onPressed: () => openAccount(context),
            icon: Icon(member.loggedIn ? Icons.account_circle : Icons.account_circle_outlined, color: AppColors.sand),
          );
        }
        return Padding(
          padding: const EdgeInsets.only(right: 8),
          child: TextButton.icon(
            key: const Key('account-button'),
            onPressed: () => openAccount(context),
            style: TextButton.styleFrom(foregroundColor: AppColors.sand),
            icon: const Icon(Icons.account_circle, size: 20),
            // 닉네임은 최대 12자라 머리말이 넘치지 않게 폭을 줄이고 말줄임표를 씁니다.
            label: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 88),
              child: Text(nickname, overflow: TextOverflow.ellipsis, semanticsLabel: '${m.myInfo}: $nickname'),
            ),
          ),
        );
      },
    );
  }
}

/// 머리말 왼쪽 언어 고르기(지구 모양 + 지금 언어 이름).
class _LangMenu extends StatelessWidget {
  const _LangMenu({required this.current, required this.label, required this.onChanged});
  final Lang current;
  final String label;
  final ValueChanged<Lang> onChanged;

  @override
  Widget build(BuildContext context) {
    return PopupMenuButton<Lang>(
      tooltip: label,
      initialValue: current,
      onSelected: onChanged,
      itemBuilder: (context) => [for (final l in Lang.values) PopupMenuItem(value: l, child: Text(l.label))],
      child: Padding(
        padding: const EdgeInsets.only(left: 16, right: 4),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.language, size: 18, color: AppColors.sand.withValues(alpha: 0.75)),
            const SizedBox(width: 6),
            // 왼쪽 칸 너비(leadingWidth)가 정해져 있어, 글자를 크게 키운 기기에서는 말줄임표로 줄입니다.
            Flexible(
              child: Text(
                current.label,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(color: AppColors.sand, fontSize: 14),
              ),
            ),
            const Icon(Icons.arrow_drop_down, color: AppColors.sand),
          ],
        ),
      ),
    );
  }
}

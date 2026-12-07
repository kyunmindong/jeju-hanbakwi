// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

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
        final notReady = hasData
            ? null
            : loadStateView(status: guide.status, empty: true, onRetry: guide.load, t: t.load);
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
        return Scaffold(
          appBar: AppBar(
            title: Text(t.brand.name, style: titleStyle(18, color: AppColors.sand)),
            actions: [
              IconButton(
                key: const Key('search-button'),
                tooltip: searchTextOf(guide.lang).label,
                icon: const Icon(Icons.search),
                onPressed: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const SearchScreen())),
              ),
              _LangMenu(current: guide.lang, label: t.nav.language, onChanged: guide.setLang),
              const _AccountButton(),
            ],
            bottom: reloadBar == null
                ? null
                : PreferredSize(preferredSize: Size.fromHeight(guide.status == LoadStatus.error ? 44 : 3), child: reloadBar),
          ),
          // IndexedStack: 탭을 바꿔도 각 탭의 스크롤 자리가 남아 있습니다.
          body: notReady ??
              IndexedStack(
                index: shell.tab,
                children: const [MapScreen(), SeasonScreen(), AllSpecialtiesScreen(), PlacesScreen(), QuizScreen()],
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
              for (final tab in tabs)
                NavigationDestination(icon: Icon(tab.icon), selectedIcon: Icon(tab.selected), label: tab.label),
            ],
          ),
        );
      },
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
          Expanded(child: Text(message, style: const TextStyle(color: Colors.white, fontSize: 13))),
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

/// 머리말 오른쪽 언어 고르기(지구 모양 + 지금 언어 이름).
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
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.language, size: 18, color: AppColors.sand.withValues(alpha: 0.75)),
            const SizedBox(width: 6),
            Text(current.label, style: const TextStyle(color: AppColors.sand, fontSize: 14)),
            const Icon(Icons.arrow_drop_down, color: AppColors.sand),
          ],
        ),
      ),
    );
  }
}

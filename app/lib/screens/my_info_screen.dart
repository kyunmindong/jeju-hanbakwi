// 내 정보: 아이디 · 닉네임 · 가입일 · 동의한 방침, 로그아웃, 회원 탈퇴.
// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../controllers/member_controller.dart';
import '../member.dart';
import '../member_i18n.dart';
import '../theme.dart';
import 'member_screens.dart' show memberErrorLine;
import 'privacy_screen.dart';

class MyInfoScreen extends StatefulWidget {
  const MyInfoScreen({super.key});

  @override
  State<MyInfoScreen> createState() => _MyInfoScreenState();
}

class _MyInfoScreenState extends State<MyInfoScreen> {
  late final MemberController _member = AppScope.of(context).member;

  @override
  void initState() {
    super.initState();
    // 열 때마다 서버에 내 정보를 다시 묻습니다. 토큰이 끝났으면(401) 컨트롤러가 지우고, 아래 _leaveIfLoggedOut 이 화면을 닫습니다.
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      _member.addListener(_leaveIfLoggedOut);
      _member.refresh();
    });
  }

  @override
  void dispose() {
    _member.removeListener(_leaveIfLoggedOut);
    super.dispose();
  }

  void _leaveIfLoggedOut() {
    if (!_member.loggedIn && mounted) Navigator.of(context).maybePop();
  }

  Future<void> _logout(MemberText m) async {
    final messenger = ScaffoldMessenger.of(context);
    await _member.logout();
    messenger.showSnackBar(SnackBar(content: Text(m.loggedOut)));
  }

  Future<void> _withdraw(MemberText m) async {
    final password = await showDialog<String>(context: context, builder: (_) => _WithdrawDialog(m: m));
    if (password == null || password.isEmpty || !mounted) return;
    final messenger = ScaffoldMessenger.of(context);
    final ok = await _member.withdraw(password);
    if (ok) messenger.showSnackBar(SnackBar(content: Text(m.withdrawn)));
  }

  @override
  Widget build(BuildContext context) {
    final scope = AppScope.of(context);
    return ListenableBuilder(
      listenable: Listenable.merge([scope.guide, _member]),
      builder: (context, _) {
        final t = scope.guide.t;
        final m = t.member;
        final me = _member.member;
        return Scaffold(
          appBar: AppBar(title: Text(m.myInfo)),
          body: ListView(
            padding: const EdgeInsets.all(20),
            children: [
              if (me == null)
                _MeError(text: m.meError, retry: t.load.retry, onRetry: _member.refresh)
              else ...[
                Text(m.hello(me.nickname), style: titleStyle(22)),
                const SizedBox(height: 16),
                _InfoCard(rows: [
                  (m.loginId, me.loginId),
                  (m.nickname, me.nickname),
                  (m.joinedAt, formatMemberTime(me.joinedAt)),
                  (m.agreedVersion, me.privacyVersion ?? '-'),
                  (m.agreedAt, me.privacyAgreedAt == null ? '-' : formatMemberTime(me.privacyAgreedAt!)),
                ]),
              ],
              Align(
                alignment: Alignment.centerLeft,
                child: TextButton.icon(
                  onPressed: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const PrivacyScreen())),
                  icon: const Icon(Icons.description_outlined, size: 18),
                  label: Text(m.viewPolicy),
                ),
              ),
              memberErrorLine(_member, t, scope.guide.lang, withdrawing: true),
              const SizedBox(height: 16),
              OutlinedButton.icon(
                key: const Key('me-logout'),
                onPressed: _member.busy ? null : () => _logout(m),
                icon: const Icon(Icons.logout),
                label: Text(m.logout),
              ),
              const SizedBox(height: 24),
              const Divider(),
              const SizedBox(height: 8),
              Text(m.withdrawWarn, style: const TextStyle(color: AppColors.muted, fontSize: 13)),
              Align(
                alignment: Alignment.centerLeft,
                child: TextButton(
                  key: const Key('me-withdraw'),
                  onPressed: _member.busy ? null : () => _withdraw(m),
                  style: TextButton.styleFrom(foregroundColor: Colors.red.shade800),
                  child: Text(m.withdraw),
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

class _InfoCard extends StatelessWidget {
  const _InfoCard({required this.rows});
  final List<(String, String)> rows;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      decoration: BoxDecoration(
        color: AppColors.surface,
        border: Border.all(color: AppColors.line),
        borderRadius: BorderRadius.circular(AppRadius.card),
      ),
      child: Column(
        children: [
          for (final (label, value) in rows)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  SizedBox(width: 120, child: Text(label, style: const TextStyle(color: AppColors.muted, fontSize: 14))),
                  Expanded(child: Text(value, style: const TextStyle(fontSize: 15))),
                ],
              ),
            ),
        ],
      ),
    );
  }
}

class _MeError extends StatelessWidget {
  const _MeError({required this.text, required this.retry, required this.onRetry});
  final String text;
  final String retry;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(text, style: const TextStyle(color: AppColors.muted)),
        TextButton(onPressed: onRetry, child: Text(retry)),
      ],
    );
  }
}

/// 탈퇴 확인: 경고와 비밀번호 칸. 탈퇴하기를 누르면 적은 비밀번호를, 취소하면 null 을 돌려줍니다.
class _WithdrawDialog extends StatefulWidget {
  const _WithdrawDialog({required this.m});
  final MemberText m;

  @override
  State<_WithdrawDialog> createState() => _WithdrawDialogState();
}

class _WithdrawDialogState extends State<_WithdrawDialog> {
  final _pw = TextEditingController();

  @override
  void dispose() {
    _pw.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final m = widget.m;
    return AlertDialog(
      title: Text(m.withdraw),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(m.withdrawWarn, style: TextStyle(color: Colors.red.shade800)),
          const SizedBox(height: 12),
          Text(m.withdrawAsk),
          const SizedBox(height: 8),
          TextField(
            key: const Key('withdraw-password'),
            controller: _pw,
            obscureText: true,
            autofocus: true,
            onChanged: (_) => setState(() {}),
            decoration: InputDecoration(labelText: m.password, border: const OutlineInputBorder()),
          ),
        ],
      ),
      actions: [
        TextButton(onPressed: () => Navigator.of(context).pop(), child: Text(m.cancel)),
        FilledButton(
          key: const Key('withdraw-confirm'),
          onPressed: _pw.text.isEmpty ? null : () => Navigator.of(context).pop(_pw.text),
          style: FilledButton.styleFrom(backgroundColor: Colors.red.shade800),
          child: Text(m.withdraw),
        ),
      ],
    );
  }
}

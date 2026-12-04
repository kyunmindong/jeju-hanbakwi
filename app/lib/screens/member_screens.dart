// 로그인 · 회원 가입 화면. 서버는 컨트롤러(member_controller.dart)를 거쳐서만 부릅니다.
// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../controllers/member_controller.dart';
import '../i18n.dart';
import '../member.dart';
import '../member_i18n.dart';
import '../theme.dart';
import 'my_info_screen.dart';
import 'privacy_screen.dart';

/// 머리말의 회원 단추: 로그인했으면 내 정보, 아니면 로그인 화면.
void openAccount(BuildContext context) {
  final member = AppScope.of(context).member..clearError();
  Navigator.of(
    context,
  ).push(MaterialPageRoute<void>(builder: (_) => member.loggedIn ? const MyInfoScreen() : const LoginScreen()));
}

/// 가입 · 로그인이 끝나면 쌓인 회원 화면을 닫고 첫 화면 위에 내 정보를 엽니다.
void _showMyInfo(BuildContext context) {
  Navigator.of(
    context,
  ).pushAndRemoveUntil(MaterialPageRoute<void>(builder: (_) => const MyInfoScreen()), (route) => route.isFirst);
}

/// 서버가 준 이유(또는 연결 실패) 한 줄. 오류가 없으면 빈칸.
/// [withdrawing]: 내 정보(회원 탈퇴) 화면이면 401 을 "비밀번호가 틀림"으로.
Widget memberErrorLine(MemberController member, Messages t, Lang lang, {bool withdrawing = false}) {
  final e = member.error;
  if (e == null) return const SizedBox.shrink();
  return Padding(
    padding: const EdgeInsets.only(top: 12),
    child: Text(
      t.member.errorText(e, korean: lang == Lang.ko, withdrawing: withdrawing),
      key: const Key('member-error'),
      style: TextStyle(color: Colors.red.shade800, fontSize: 14),
    ),
  );
}

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _id = TextEditingController();
  final _pw = TextEditingController();

  @override
  void dispose() {
    _id.dispose();
    _pw.dispose();
    super.dispose();
  }

  Future<void> _submit(MemberController member) async {
    final ok = await member.login(loginId: _id.text, password: _pw.text);
    if (ok && mounted) _showMyInfo(context);
  }

  @override
  Widget build(BuildContext context) {
    final scope = AppScope.of(context);
    final member = scope.member;
    return ListenableBuilder(
      listenable: Listenable.merge([scope.guide, member]),
      builder: (context, _) {
        final t = scope.guide.t;
        final m = t.member;
        final ready = _id.text.trim().isNotEmpty && _pw.text.isNotEmpty && !member.busy;
        return Scaffold(
          appBar: AppBar(title: Text(m.login)),
          body: ListView(
            padding: const EdgeInsets.all(20),
            children: [
              Text(m.optional, style: const TextStyle(color: AppColors.muted, fontSize: 13)),
              const SizedBox(height: 16),
              _Field(key: const Key('login-id'), controller: _id, label: m.loginId, onChanged: () => setState(() {})),
              _Field(
                key: const Key('login-password'),
                controller: _pw,
                label: m.password,
                obscure: true,
                onChanged: () => setState(() {}),
              ),
              memberErrorLine(member, t, scope.guide.lang),
              const SizedBox(height: 16),
              FilledButton(
                key: const Key('login-submit'),
                onPressed: ready ? () => _submit(member) : null,
                child: Text(m.login),
              ),
              const SizedBox(height: 8),
              TextButton(
                onPressed: () {
                  member.clearError();
                  Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const SignupScreen()));
                },
                child: Text(m.noAccount),
              ),
            ],
          ),
        );
      },
    );
  }
}

class SignupScreen extends StatefulWidget {
  const SignupScreen({super.key});

  @override
  State<SignupScreen> createState() => _SignupScreenState();
}

class _SignupScreenState extends State<SignupScreen> {
  final _id = TextEditingController();
  final _nick = TextEditingController();
  final _pw = TextEditingController();
  final _pw2 = TextEditingController();
  bool _over14 = false;
  bool _agree = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) AppScope.of(context).member.loadPrivacy();
    });
  }

  @override
  void dispose() {
    for (final c in [_id, _nick, _pw, _pw2]) {
      c.dispose();
    }
    super.dispose();
  }

  bool get _fieldsValid =>
      signupFieldsValid(loginId: _id.text, nickname: _nick.text, password: _pw.text, confirm: _pw2.text);

  Future<void> _submit(MemberController member) async {
    final ok = await member.signup(
      loginId: _id.text,
      nickname: _nick.text,
      password: _pw.text,
      over14: _over14,
      agreePrivacy: _agree,
    );
    if (ok && mounted) _showMyInfo(context);
  }

  /// 아직 아무것도 적지 않은 칸에는 오류를 보이지 않습니다(처음부터 빨간 글이 가득하지 않게).
  String? _issue(TextEditingController c, FieldIssue? issue, MemberText m) =>
      c.text.isEmpty || issue == null ? null : m.issues[issue];

  @override
  Widget build(BuildContext context) {
    final scope = AppScope.of(context);
    final member = scope.member;
    return ListenableBuilder(
      listenable: Listenable.merge([scope.guide, member]),
      builder: (context, _) {
        final t = scope.guide.t;
        final m = t.member;
        final docs = member.privacy;
        final canSubmit =
            canSubmitSignup(fieldsValid: _fieldsValid, over14: _over14, agreePrivacy: _agree) &&
            docs != null &&
            !member.busy;
        void changed() => setState(() {});
        return Scaffold(
          appBar: AppBar(title: Text(m.signup)),
          // 칸 · 동의서 · 버튼이 한 장의 서식이라 ListView 대신 한꺼번에 그립니다(화면 밖 칸도 상태를 잃지 않게).
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(m.optional, style: const TextStyle(color: AppColors.muted, fontSize: 13)),
                const SizedBox(height: 16),
                _Field(
                  key: const Key('signup-id'),
                  controller: _id,
                  label: m.loginId,
                  hint: m.loginIdHint,
                  error: _issue(_id, checkLoginId(_id.text), m),
                  onChanged: changed,
                ),
                _Field(
                  key: const Key('signup-nickname'),
                  controller: _nick,
                  label: m.nickname,
                  hint: m.nicknameHint,
                  error: _issue(_nick, checkNickname(_nick.text), m),
                  onChanged: changed,
                ),
                _Field(
                  key: const Key('signup-password'),
                  controller: _pw,
                  label: m.password,
                  hint: m.passwordHint,
                  obscure: true,
                  error: _issue(_pw, checkPassword(_pw.text, _id.text), m),
                  onChanged: changed,
                ),
                _Field(
                  key: const Key('signup-password2'),
                  controller: _pw2,
                  label: m.passwordConfirm,
                  obscure: true,
                  error: _issue(_pw2, checkPasswordConfirm(_pw.text, _pw2.text), m),
                  onChanged: changed,
                ),
                const SizedBox(height: 8),
                Text(m.consentLead, style: titleStyle(15)),
                const SizedBox(height: 8),
                KoreanOriginalNote(text: m.koreanOriginal),
                // 동의서는 줄이지 않고 화면에 모두 보여 줍니다.
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: AppColors.surface,
                    border: Border.all(color: AppColors.line),
                    borderRadius: BorderRadius.circular(AppRadius.card),
                  ),
                  child:
                      privacyLoadView(
                        status: member.privacyStatus,
                        t: t,
                        onRetry: () => member.loadPrivacy(force: true),
                      ) ??
                      PrivacyDocView(doc: docs!.consent),
                ),
                Align(
                  alignment: Alignment.centerLeft,
                  child: TextButton.icon(
                    onPressed: () =>
                        Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const PrivacyScreen())),
                    icon: const Icon(Icons.description_outlined, size: 18),
                    label: Text(m.viewPolicy),
                  ),
                ),
                CheckboxListTile(
                  key: const Key('signup-agree-all'),
                  value: _over14 && _agree,
                  onChanged: (v) => setState(() => _over14 = _agree = v ?? false),
                  title: Text(m.agreeAll, style: titleStyle(15)),
                  controlAffinity: ListTileControlAffinity.leading,
                  contentPadding: EdgeInsets.zero,
                ),
                const Divider(),
                CheckboxListTile(
                  key: const Key('signup-over14'),
                  value: _over14,
                  onChanged: (v) => setState(() => _over14 = v ?? false),
                  title: Text(m.over14),
                  controlAffinity: ListTileControlAffinity.leading,
                  contentPadding: EdgeInsets.zero,
                ),
                CheckboxListTile(
                  key: const Key('signup-agree'),
                  value: _agree,
                  onChanged: (v) => setState(() => _agree = v ?? false),
                  title: Text(m.agreePrivacy),
                  controlAffinity: ListTileControlAffinity.leading,
                  contentPadding: EdgeInsets.zero,
                ),
                if (!(_over14 && _agree))
                  Text(m.needBoth, style: const TextStyle(color: AppColors.muted, fontSize: 13)),
                memberErrorLine(member, t, scope.guide.lang),
                const SizedBox(height: 16),
                FilledButton(
                  key: const Key('signup-submit'),
                  onPressed: canSubmit ? () => _submit(member) : null,
                  child: Text(m.signup),
                ),
                TextButton(onPressed: () => Navigator.of(context).pop(), child: Text(m.haveAccount)),
              ],
            ),
          ),
        );
      },
    );
  }
}

/// 이름 · 도움말 · 오류를 함께 보여 주는 입력 칸.
class _Field extends StatelessWidget {
  const _Field({
    super.key,
    required this.controller,
    required this.label,
    required this.onChanged,
    this.hint,
    this.error,
    this.obscure = false,
  });
  final TextEditingController controller;
  final String label;
  final String? hint;
  final String? error;
  final bool obscure;
  final VoidCallback onChanged;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: TextField(
        controller: controller,
        obscureText: obscure,
        autocorrect: false,
        enableSuggestions: !obscure,
        onChanged: (_) => onChanged(),
        decoration: InputDecoration(
          labelText: label,
          helperText: hint,
          helperMaxLines: 2,
          errorText: error,
          errorMaxLines: 2,
          border: const OutlineInputBorder(),
          filled: true,
          fillColor: AppColors.surface,
        ),
      ),
    );
  }
}

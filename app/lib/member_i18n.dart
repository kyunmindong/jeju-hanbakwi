// 회원 화면(로그인 · 가입 · 내 정보 · 처리방침) 문구. i18n.dart 가 길어 따로 두고 Messages.member 로 꺼내 씁니다.
// 처리방침 · 동의서 본문은 서버가 주는 한국어 원문을 그대로 보여 줍니다(번역본을 법적 문서로 내세우지 않으려고).
// 번역은 AI 로 만든 초안입니다.

import 'api/api_client.dart';
import 'member.dart';

class MemberText {
  const MemberText({
    required this.account,
    required this.login,
    required this.signup,
    required this.myInfo,
    required this.logout,
    required this.withdraw,
    required this.optional,
    required this.loginId,
    required this.nickname,
    required this.password,
    required this.passwordConfirm,
    required this.loginIdHint,
    required this.nicknameHint,
    required this.passwordHint,
    required this.issues,
    required this.consentLead,
    required this.agreeAll,
    required this.over14,
    required this.agreePrivacy,
    required this.needBoth,
    required this.viewPolicy,
    required this.policyTitle,
    required this.koreanOriginal,
    required this.noAccount,
    required this.haveAccount,
    required this.hello,
    required this.joinedAt,
    required this.agreedVersion,
    required this.agreedAt,
    required this.meError,
    required this.withdrawWarn,
    required this.withdrawAsk,
    required this.cancel,
    required this.loggedOut,
    required this.withdrawn,
    required this.wrongPassword,
    required this.offline,
    required this.byStatus,
  });

  final String account, login, signup, myInfo, logout, withdraw;

  /// 가입은 선택이라는 안내
  final String optional;
  final String loginId, nickname, password, passwordConfirm;
  final String loginIdHint, nicknameHint, passwordHint;
  final Map<FieldIssue, String> issues;
  final String consentLead, agreeAll, over14, agreePrivacy, needBoth, viewPolicy, policyTitle;

  /// 한국어가 아닐 때 처리방침 · 동의서 위에 붙이는 "한국어 원문" 안내 (한국어는 빈칸)
  final String koreanOriginal;
  final String noAccount, haveAccount;
  final String Function(String nickname) hello;
  final String joinedAt, agreedVersion, agreedAt, meError;
  final String withdrawWarn, withdrawAsk, cancel, loggedOut, withdrawn;

  /// 회원 탈퇴에서 비밀번호가 틀렸을 때(401). 로그인의 "아이디 또는 비밀번호" 안내와 구분
  final String wrongPassword;

  /// 서버에 닿지 못했을 때
  final String offline;

  /// 한국어가 아닐 때 상태 번호로 고르는 안내(한국어는 서버의 detail 을 그대로)
  final Map<int, String> byStatus;

  /// 회원 요청이 실패했을 때 보여 줄 한 줄.
  /// [withdrawing] 이면 401 은 "비밀번호가 틀림"입니다.
  String errorText(ApiException e, {required bool korean, bool withdrawing = false}) {
    if (e.statusCode == null) return offline;
    if (korean && e.detail != null) return e.detail!;
    if (withdrawing && e.statusCode == 401) return wrongPassword;
    return byStatus[e.statusCode] ?? e.detail ?? byStatus[0]!;
  }
}

const memberKo = MemberText(
  account: '회원',
  login: '로그인',
  signup: '회원 가입',
  myInfo: '내 정보',
  logout: '로그아웃',
  withdraw: '회원 탈퇴',
  optional: '회원 가입은 선택이에요. 가입하지 않아도 지도 · 퀴즈 · 곳간이를 모두 그대로 쓸 수 있어요.',
  loginId: '아이디',
  nickname: '닉네임',
  password: '비밀번호',
  passwordConfirm: '비밀번호 확인',
  loginIdHint: '영문 소문자로 시작, 영문 소문자 · 숫자 · _ 4~20자',
  nicknameHint: '2~12자',
  passwordHint: '영문과 숫자를 모두 넣어 8~64자, 아이디와 다르게',
  issues: {
    FieldIssue.loginId: '아이디는 영문 소문자로 시작하는 영문 소문자 · 숫자 · _ 4~20자로 적어 주세요.',
    FieldIssue.nickname: '닉네임은 2~12자로 적어 주세요.',
    FieldIssue.password: '비밀번호는 영문과 숫자를 모두 넣어 8~64자로 적어 주세요.',
    FieldIssue.passwordSameAsId: '비밀번호를 아이디와 다르게 적어 주세요.',
    FieldIssue.passwordMismatch: '비밀번호가 서로 달라요.',
  },
  consentLead: '아래 동의서를 읽고 필수 항목에 동의해 주세요.',
  agreeAll: '모두 동의',
  over14: '[필수] 만 14세 이상입니다',
  agreePrivacy: '[필수] 개인정보 수집 · 이용에 동의합니다',
  needBoth: '필수 항목 두 가지에 모두 동의해야 가입할 수 있어요.',
  viewPolicy: '개인정보 처리방침 전체 보기',
  policyTitle: '개인정보 처리방침',
  koreanOriginal: '',
  noAccount: '아직 회원이 아니세요? 회원 가입',
  haveAccount: '이미 회원이세요? 로그인',
  hello: _helloKo,
  joinedAt: '가입일',
  agreedVersion: '동의한 방침 버전',
  agreedAt: '동의한 일시',
  meError: '내 정보를 불러오지 못했어요. 잠시 뒤에 다시 시도해 주세요.',
  withdrawWarn: '탈퇴하면 회원 정보와 모든 기기의 로그인이 바로 지워지고 되돌릴 수 없어요.',
  withdrawAsk: '확인을 위해 비밀번호를 한 번 더 적어 주세요.',
  cancel: '취소',
  loggedOut: '로그아웃했어요.',
  withdrawn: '탈퇴했어요. 회원 정보를 모두 지웠어요.',
  wrongPassword: '비밀번호가 맞지 않아요. 탈퇴하지 않았어요.',
  offline: '서버에 연결할 수 없어요. 잠시 뒤에 다시 시도해 주세요.',
  byStatus: {0: '잠시 뒤에 다시 시도해 주세요.'},
);

String _helloKo(String n) => '$n 님, 반가워요';
String _helloEn(String n) => 'Hello, $n';
String _helloJa(String n) => '$nさん、こんにちは';
String _helloZh(String n) => '$n，你好';

const memberEn = MemberText(
  account: 'Account',
  login: 'Log in',
  signup: 'Sign up',
  myInfo: 'My account',
  logout: 'Log out',
  withdraw: 'Delete account',
  optional: 'Signing up is optional. You can use the map, quiz and Gotgani without an account.',
  loginId: 'ID',
  nickname: 'Nickname',
  password: 'Password',
  passwordConfirm: 'Confirm password',
  loginIdHint: 'Starts with a lowercase letter; lowercase letters, digits and _ (4–20)',
  nicknameHint: '2–12 characters',
  passwordHint: '8–64 characters with both letters and digits, different from your ID',
  issues: {
    FieldIssue.loginId: 'Use 4–20 lowercase letters, digits or _, starting with a letter.',
    FieldIssue.nickname: 'Use 2–12 characters for your nickname.',
    FieldIssue.password: 'Use 8–64 characters with both letters and digits.',
    FieldIssue.passwordSameAsId: 'Your password must be different from your ID.',
    FieldIssue.passwordMismatch: 'The passwords do not match.',
  },
  consentLead: 'Please read the consent form below and agree to the required items.',
  agreeAll: 'Agree to all',
  over14: '[Required] I am 14 years old or older',
  agreePrivacy: '[Required] I agree to the collection and use of personal information',
  needBoth: 'You need to agree to both required items to sign up.',
  viewPolicy: 'View the full privacy policy',
  policyTitle: 'Privacy policy',
  koreanOriginal: 'The privacy policy and consent form are provided in the original Korean, which is the official version.',
  noAccount: 'No account yet? Sign up',
  haveAccount: 'Already a member? Log in',
  hello: _helloEn,
  joinedAt: 'Joined',
  agreedVersion: 'Policy version agreed',
  agreedAt: 'Agreed at',
  meError: 'Could not load your account. Please try again later.',
  withdrawWarn: 'Deleting your account removes your information and logs you out on every device right away. This cannot be undone.',
  withdrawAsk: 'Enter your password once more to confirm.',
  cancel: 'Cancel',
  loggedOut: 'You are logged out.',
  withdrawn: 'Your account has been deleted.',
  wrongPassword: 'The password is incorrect. Your account was not deleted.',
  offline: 'Cannot reach the server. Please try again later.',
  byStatus: {
    0: 'Please try again later.',
    400: 'Please check what you entered.',
    401: 'The ID or password is incorrect.',
    409: 'This ID is already taken.',
    429: 'Too many attempts. Please wait a few minutes.',
  },
);

const memberJa = MemberText(
  account: '会員',
  login: 'ログイン',
  signup: '会員登録',
  myInfo: 'マイ情報',
  logout: 'ログアウト',
  withdraw: '退会',
  optional: '会員登録は任意です。登録しなくても地図・クイズ・コッカニはすべて使えます。',
  loginId: 'ID',
  nickname: 'ニックネーム',
  password: 'パスワード',
  passwordConfirm: 'パスワード（確認）',
  loginIdHint: '英小文字で始まる英小文字・数字・_ 4〜20文字',
  nicknameHint: '2〜12文字',
  passwordHint: '英字と数字を両方含む8〜64文字、IDと別のもの',
  issues: {
    FieldIssue.loginId: 'IDは英小文字で始まる英小文字・数字・_ 4〜20文字で入力してください。',
    FieldIssue.nickname: 'ニックネームは2〜12文字で入力してください。',
    FieldIssue.password: 'パスワードは英字と数字を両方含む8〜64文字で入力してください。',
    FieldIssue.passwordSameAsId: 'パスワードはIDと別のものにしてください。',
    FieldIssue.passwordMismatch: 'パスワードが一致しません。',
  },
  consentLead: '下の同意書を読み、必須項目に同意してください。',
  agreeAll: 'すべてに同意',
  over14: '［必須］14歳以上です',
  agreePrivacy: '［必須］個人情報の収集・利用に同意します',
  needBoth: '必須項目の両方に同意すると登録できます。',
  viewPolicy: '個人情報処理方針の全文を見る',
  policyTitle: '個人情報処理方針',
  koreanOriginal: '個人情報処理方針と同意書は韓国語の原文で表示します（原文が正式な内容です）。',
  noAccount: 'まだ会員ではありませんか？ 会員登録',
  haveAccount: 'すでに会員ですか？ ログイン',
  hello: _helloJa,
  joinedAt: '登録日',
  agreedVersion: '同意した方針のバージョン',
  agreedAt: '同意した日時',
  meError: 'マイ情報を読み込めませんでした。しばらくしてからもう一度お試しください。',
  withdrawWarn: '退会すると会員情報とすべての端末のログインがすぐに削除され、元に戻せません。',
  withdrawAsk: '確認のため、パスワードをもう一度入力してください。',
  cancel: 'キャンセル',
  loggedOut: 'ログアウトしました。',
  withdrawn: '退会しました。会員情報をすべて削除しました。',
  wrongPassword: 'パスワードが正しくありません。退会していません。',
  offline: 'サーバーに接続できません。しばらくしてからもう一度お試しください。',
  byStatus: {
    0: 'しばらくしてからもう一度お試しください。',
    400: '入力内容を確認してください。',
    401: 'IDまたはパスワードが正しくありません。',
    409: 'このIDはすでに使われています。',
    429: '試行が多すぎます。数分待ってからお試しください。',
  },
);

const memberZh = MemberText(
  account: '会员',
  login: '登录',
  signup: '注册',
  myInfo: '我的信息',
  logout: '退出登录',
  withdraw: '注销账号',
  optional: '注册是可选的。不注册也可以照常使用地图、测验和 Gotgani。',
  loginId: '账号',
  nickname: '昵称',
  password: '密码',
  passwordConfirm: '确认密码',
  loginIdHint: '以小写字母开头，小写字母・数字・_ 共4–20位',
  nicknameHint: '2–12个字',
  passwordHint: '8–64位，须同时包含字母和数字，且不能与账号相同',
  issues: {
    FieldIssue.loginId: '账号须以小写字母开头，由小写字母・数字・_ 组成，共4–20位。',
    FieldIssue.nickname: '昵称请填写2–12个字。',
    FieldIssue.password: '密码须为8–64位，并同时包含字母和数字。',
    FieldIssue.passwordSameAsId: '密码不能与账号相同。',
    FieldIssue.passwordMismatch: '两次输入的密码不一致。',
  },
  consentLead: '请阅读下方同意书，并同意必选项目。',
  agreeAll: '全部同意',
  over14: '［必选］我已年满14周岁',
  agreePrivacy: '［必选］我同意收集和使用个人信息',
  needBoth: '须同意两项必选项目才能注册。',
  viewPolicy: '查看完整的个人信息处理方针',
  policyTitle: '个人信息处理方针',
  koreanOriginal: '个人信息处理方针和同意书以韩语原文显示（以原文为准）。',
  noAccount: '还不是会员？注册',
  haveAccount: '已经是会员？登录',
  hello: _helloZh,
  joinedAt: '注册日期',
  agreedVersion: '同意的方针版本',
  agreedAt: '同意时间',
  meError: '无法加载我的信息，请稍后再试。',
  withdrawWarn: '注销后，会员信息和所有设备上的登录将立即删除，且无法恢复。',
  withdrawAsk: '为确认身份，请再次输入密码。',
  cancel: '取消',
  loggedOut: '已退出登录。',
  withdrawn: '账号已注销，会员信息已全部删除。',
  wrongPassword: '密码不正确，账号未注销。',
  offline: '无法连接服务器，请稍后再试。',
  byStatus: {
    0: '请稍后再试。',
    400: '请检查填写的内容。',
    401: '账号或密码不正确。',
    409: '该账号已被使用。',
    429: '尝试次数过多，请几分钟后再试。',
  },
);

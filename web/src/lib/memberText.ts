// 회원 화면(가입 · 로그인 · 내 정보 · 개인정보 처리방침)의 문구. i18n.ts 가 길어 따로 두고 t.member 로 씁니다.
// 처리방침 · 동의서 본문은 서버가 주는 한국어 원문이라, 다른 언어에서는 "한국어 원문"이라는 안내(koreanOriginal)를 함께 보여 줍니다.
import type { Lang } from "./i18n";
import type { ErrorTexts } from "./member";

export type MemberText = {
  login: string;
  signup: string;
  logout: string;
  myInfo: string;
  admin: string;
  loginId: string;
  nickname: string;
  password: string;
  password2: string;
  hints: { loginId: string; nickname: string; password: string };
  problems: { loginId: string; nickname: string; password: string; pwSameAsId: string; password2: string };
  optionalNote: string;
  signupTitle: string;
  consentTitle: string;
  showPolicy: string;
  hidePolicy: string;
  agreeAll: string;
  over14: string;
  agreePrivacy: string;
  signupSubmit: string;
  sending: string;
  haveAccount: string;
  loginTitle: string;
  loginSubmit: string;
  noAccount: string;
  meTitle: string;
  joinedAt: string;
  privacyVersion: string;
  agreedAt: string;
  checking: string;
  guest: string;
  offline: string;
  retry: string;
  withdrawTitle: string;
  withdrawWarning: string;
  withdrawPassword: string;
  withdrawSubmit: string;
  privacyTitle: string;
  privacyLoading: string;
  privacyError: string;
  koreanOriginal: string;
  version: (v: string) => string;
  errors: ErrorTexts;
};

export const MEMBER_TEXT: Record<Lang, MemberText> = {
  ko: {
    login: "로그인",
    signup: "회원 가입",
    logout: "로그아웃",
    myInfo: "내 정보",
    admin: "관리",
    loginId: "아이디",
    nickname: "닉네임",
    password: "비밀번호",
    password2: "비밀번호 확인",
    hints: {
      loginId: "영문 소문자로 시작, 영문 소문자 · 숫자 · _ 4~20자",
      nickname: "2~12자",
      password: "영문과 숫자를 모두 넣어 8~64자, 아이디와 다르게",
    },
    problems: {
      loginId: "아이디는 영문 소문자로 시작하는 영문 소문자 · 숫자 · _ 4~20자로 적어 주세요.",
      nickname: "닉네임은 2~12자로 적어 주세요.",
      password: "비밀번호는 영문과 숫자를 모두 넣어 8~64자로 적어 주세요.",
      pwSameAsId: "비밀번호를 아이디와 다르게 적어 주세요.",
      password2: "비밀번호가 서로 달라요.",
    },
    optionalNote: "회원 가입은 선택이에요. 가입하지 않아도 지도 · 퀴즈 · 곳간이를 모두 쓸 수 있어요. 이메일 · 전화번호 · 이름은 받지 않아요.",
    signupTitle: "회원 가입",
    consentTitle: "개인정보 수집 · 이용 동의",
    showPolicy: "개인정보 처리방침 전체 보기",
    hidePolicy: "처리방침 접기",
    agreeAll: "모두 동의",
    over14: "[필수] 만 14세 이상입니다",
    agreePrivacy: "[필수] 개인정보 수집 · 이용에 동의합니다",
    signupSubmit: "가입하기",
    sending: "보내는 중…",
    haveAccount: "이미 회원이에요",
    loginTitle: "로그인",
    loginSubmit: "로그인",
    noAccount: "아직 회원이 아니에요",
    meTitle: "내 정보",
    joinedAt: "가입일",
    privacyVersion: "동의한 처리방침 버전",
    agreedAt: "동의 일시",
    checking: "로그인 상태를 확인하는 중이에요…",
    guest: "로그인하지 않았어요.",
    offline: "서버에 연결할 수 없어 내 정보를 불러오지 못했어요.",
    retry: "다시 시도",
    withdrawTitle: "회원 탈퇴",
    withdrawWarning: "탈퇴하면 아이디 · 닉네임 · 동의 기록과 모든 기기의 로그인이 바로 지워지고 되돌릴 수 없어요. 확인을 위해 비밀번호를 적어 주세요.",
    withdrawPassword: "비밀번호",
    withdrawSubmit: "탈퇴하기",
    privacyTitle: "개인정보 처리방침",
    privacyLoading: "처리방침을 불러오는 중이에요…",
    privacyError: "처리방침을 불러오지 못했어요. 잠시 뒤에 다시 시도해 주세요.",
    koreanOriginal: "",
    version: (v) => `버전 ${v}`,
    errors: {
      network: "서버에 연결할 수 없어요. 잠시 뒤에 다시 시도해 주세요.",
      badInput: "적은 내용을 다시 확인해 주세요.",
      idTaken: "이미 쓰는 아이디예요. 다른 아이디를 적어 주세요.",
      wrongLogin: "아이디 또는 비밀번호가 맞지 않아요.",
      wrongPassword: "비밀번호가 맞지 않아요. 탈퇴하지 않았어요.",
      tooFast: "시도가 너무 많아요. 잠시 뒤에 다시 해 주세요.",
      failed: "처리하지 못했어요. 잠시 뒤에 다시 시도해 주세요.",
    },
  },

  en: {
    login: "Log in",
    signup: "Sign up",
    logout: "Log out",
    myInfo: "My info",
    admin: "Admin",
    loginId: "ID",
    nickname: "Nickname",
    password: "Password",
    password2: "Confirm password",
    hints: {
      loginId: "Starts with a lowercase letter; 4–20 lowercase letters, digits or _",
      nickname: "2–12 characters",
      password: "8–64 characters with both letters and digits, different from your ID",
    },
    problems: {
      loginId: "Use 4–20 lowercase letters, digits or _, starting with a lowercase letter.",
      nickname: "Use 2–12 characters for your nickname.",
      password: "Use 8–64 characters with both letters and digits.",
      pwSameAsId: "Your password must be different from your ID.",
      password2: "The passwords don't match.",
    },
    optionalNote: "Signing up is optional. You can use the map, quiz and Gotgani without an account. We don't collect email, phone numbers or names.",
    signupTitle: "Sign up",
    consentTitle: "Consent to collection and use of personal information",
    showPolicy: "Read the full privacy policy",
    hidePolicy: "Hide privacy policy",
    agreeAll: "Agree to all",
    over14: "[Required] I am 14 years of age or older",
    agreePrivacy: "[Required] I agree to the collection and use of my personal information",
    signupSubmit: "Sign up",
    sending: "Sending…",
    haveAccount: "Already a member?",
    loginTitle: "Log in",
    loginSubmit: "Log in",
    noAccount: "Not a member yet?",
    meTitle: "My info",
    joinedAt: "Joined",
    privacyVersion: "Privacy policy version agreed",
    agreedAt: "Agreed on",
    checking: "Checking your login…",
    guest: "You are not logged in.",
    offline: "Couldn't reach the server to load your info.",
    retry: "Try again",
    withdrawTitle: "Delete account",
    withdrawWarning: "Deleting your account immediately erases your ID, nickname, consent record and logins on every device. This cannot be undone. Enter your password to confirm.",
    withdrawPassword: "Password",
    withdrawSubmit: "Delete account",
    privacyTitle: "Privacy policy",
    privacyLoading: "Loading the privacy policy…",
    privacyError: "Couldn't load the privacy policy. Please try again later.",
    koreanOriginal: "The policy and consent text below are the Korean originals.",
    version: (v) => `Version ${v}`,
    errors: {
      network: "Can't reach the server. Please try again later.",
      badInput: "Please check what you entered.",
      idTaken: "This ID is already taken. Please choose another.",
      wrongLogin: "The ID or password is incorrect.",
      wrongPassword: "The password is incorrect. Your account was not deleted.",
      tooFast: "Too many attempts. Please try again in a moment.",
      failed: "Something went wrong. Please try again later.",
    },
  },

  ja: {
    login: "ログイン",
    signup: "会員登録",
    logout: "ログアウト",
    myInfo: "会員情報",
    admin: "管理",
    loginId: "ID",
    nickname: "ニックネーム",
    password: "パスワード",
    password2: "パスワード（確認）",
    hints: {
      loginId: "英小文字で始まる、英小文字・数字・_ の4〜20文字",
      nickname: "2〜12文字",
      password: "英字と数字を両方含む8〜64文字、IDと違うもの",
    },
    problems: {
      loginId: "IDは英小文字で始まる英小文字・数字・_ の4〜20文字で入力してください。",
      nickname: "ニックネームは2〜12文字で入力してください。",
      password: "パスワードは英字と数字を両方含めて8〜64文字で入力してください。",
      pwSameAsId: "パスワードはIDと違うものにしてください。",
      password2: "パスワードが一致しません。",
    },
    optionalNote: "会員登録は任意です。登録しなくても地図・クイズ・コッカニをすべて使えます。メール・電話番号・氏名は集めません。",
    signupTitle: "会員登録",
    consentTitle: "個人情報の収集・利用への同意",
    showPolicy: "プライバシーポリシー全文を見る",
    hidePolicy: "ポリシーを閉じる",
    agreeAll: "すべて同意",
    over14: "[必須] 満14歳以上です",
    agreePrivacy: "[必須] 個人情報の収集・利用に同意します",
    signupSubmit: "登録する",
    sending: "送信中…",
    haveAccount: "すでに会員です",
    loginTitle: "ログイン",
    loginSubmit: "ログイン",
    noAccount: "まだ会員ではありません",
    meTitle: "会員情報",
    joinedAt: "登録日",
    privacyVersion: "同意したポリシーのバージョン",
    agreedAt: "同意日時",
    checking: "ログイン状態を確認しています…",
    guest: "ログインしていません。",
    offline: "サーバーに接続できず、会員情報を読み込めませんでした。",
    retry: "もう一度",
    withdrawTitle: "退会",
    withdrawWarning: "退会すると、ID・ニックネーム・同意記録とすべての端末のログインがすぐに消え、元に戻せません。確認のためパスワードを入力してください。",
    withdrawPassword: "パスワード",
    withdrawSubmit: "退会する",
    privacyTitle: "プライバシーポリシー",
    privacyLoading: "ポリシーを読み込んでいます…",
    privacyError: "ポリシーを読み込めませんでした。しばらくしてからもう一度お試しください。",
    koreanOriginal: "以下のポリシーと同意書は韓国語の原文です。",
    version: (v) => `バージョン ${v}`,
    errors: {
      network: "サーバーに接続できません。しばらくしてからもう一度お試しください。",
      badInput: "入力内容をもう一度確認してください。",
      idTaken: "このIDはすでに使われています。別のIDを入力してください。",
      wrongLogin: "IDまたはパスワードが正しくありません。",
      wrongPassword: "パスワードが正しくありません。退会していません。",
      tooFast: "試行回数が多すぎます。少し待ってからもう一度お試しください。",
      failed: "処理できませんでした。しばらくしてからもう一度お試しください。",
    },
  },

  zh: {
    login: "登录",
    signup: "注册",
    logout: "退出登录",
    myInfo: "我的信息",
    admin: "管理",
    loginId: "账号",
    nickname: "昵称",
    password: "密码",
    password2: "确认密码",
    hints: {
      loginId: "以小写字母开头，4–20 个小写字母、数字或 _",
      nickname: "2–12 个字",
      password: "8–64 个字符，须同时包含字母和数字，且不能与账号相同",
    },
    problems: {
      loginId: "账号须以小写字母开头，由 4–20 个小写字母、数字或 _ 组成。",
      nickname: "昵称请填写 2–12 个字。",
      password: "密码须同时包含字母和数字，长度 8–64 个字符。",
      pwSameAsId: "密码不能与账号相同。",
      password2: "两次输入的密码不一致。",
    },
    optionalNote: "注册是可选的。不注册也能使用地图、测验和 Gotgani 的全部功能。我们不收集邮箱、电话号码或姓名。",
    signupTitle: "注册",
    consentTitle: "个人信息收集与使用同意",
    showPolicy: "查看完整隐私政策",
    hidePolicy: "收起隐私政策",
    agreeAll: "全部同意",
    over14: "[必选] 我已年满 14 周岁",
    agreePrivacy: "[必选] 我同意收集和使用个人信息",
    signupSubmit: "注册",
    sending: "发送中…",
    haveAccount: "已经是会员",
    loginTitle: "登录",
    loginSubmit: "登录",
    noAccount: "还不是会员",
    meTitle: "我的信息",
    joinedAt: "注册日期",
    privacyVersion: "已同意的隐私政策版本",
    agreedAt: "同意时间",
    checking: "正在确认登录状态…",
    guest: "尚未登录。",
    offline: "无法连接服务器，未能加载我的信息。",
    retry: "重试",
    withdrawTitle: "注销账号",
    withdrawWarning: "注销后，账号、昵称、同意记录以及所有设备的登录将立即删除，且无法恢复。请输入密码以确认。",
    withdrawPassword: "密码",
    withdrawSubmit: "注销账号",
    privacyTitle: "隐私政策",
    privacyLoading: "正在加载隐私政策…",
    privacyError: "未能加载隐私政策，请稍后再试。",
    koreanOriginal: "以下隐私政策和同意书为韩语原文。",
    version: (v) => `版本 ${v}`,
    errors: {
      network: "无法连接服务器，请稍后再试。",
      badInput: "请重新检查填写的内容。",
      idTaken: "该账号已被使用，请换一个。",
      wrongLogin: "账号或密码不正确。",
      wrongPassword: "密码不正确，账号未注销。",
      tooFast: "尝试次数过多，请稍后再试。",
      failed: "处理失败，请稍后再试。",
    },
  },
};

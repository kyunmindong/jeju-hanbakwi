"""주고받는 자료의 모양. docs/api.md 와 같아야 합니다."""

from typing import Any, Literal

from pydantic import BaseModel, Field, model_validator


class Spot(BaseModel):
    id: int
    title: str
    category: str
    area: str
    address: str = ""
    lat: float | None = None
    lng: float | None = None
    image_url: str | None = None
    image_credit: str | None = None       # 사진 출처 표시 (저작자 · 라이선스)
    image_source_url: str | None = None   # 사진 원본 설명 쪽 주소
    overview: str = ""
    one_liner: str = ""
    theme_tags: list[str] = []
    indoor: bool = False


class SpotList(BaseModel):
    items: list[Spot]
    total: int
    page: int
    size: int


class Meta(BaseModel):
    themes: list[str]
    areas: list[str]
    categories: list[str]


# ---------- 제주 곳간 (지역별 특산물) ----------

class Nutrient(BaseModel):
    name: str
    effect: str


class MadeProduct(BaseModel):
    """특산물로 만든 특산품 (음식·음료·말린 것 등)"""
    id: str
    name: str
    description: str = ""
    history: str = ""
    nutrients: list[Nutrient] = []


class Experience(BaseModel):
    name: str
    price: int            # 1인 참고 비용(예시)
    duration: str
    description: str = ""
    checked_on: str | None = None  # 자료 기준일 'YYYY-MM-DD' (010_freshness.sql 전 DB 는 None)
    source_url: str = ""           # 비용 · 내용을 확인한 곳 (없으면 "")


class Specialty(BaseModel):
    id: str
    region_id: str
    name: str
    category: str
    feel: list[str] = []
    season_months: list[int] = []
    story: str = ""
    history: str = ""
    nutrients: list[Nutrient] = []
    products: list[MadeProduct] = []
    experiences: list[Experience] = []


class SpecialtyList(BaseModel):
    items: list[Specialty]


class RegionEnvironment(BaseModel):
    """특산물이 이 지역에서 잘 자라거나 잡히는 까닭 하나"""
    factor: str           # 바람 · 흙 · 바다 · 지형 · 햇볕 · 물 (화면이 언어에 맞게 보여 줌)
    text: str
    specialties: list[str] = []  # 설명 글이 이름으로 직접 말하는 특산물 id (퀴즈의 환경 맞히기용). 없으면 []


class RegionStory(BaseModel):
    """해녀 · 오일장처럼 지역 생활과 이어지는 이야기"""
    title: str
    text: str


class Region(BaseModel):
    id: str
    name: str
    city: str
    summary: str = ""
    angles: list[int] | None = None       # 그린 지도 위 구역 각도. 한라산은 None
    citrus_tons: int | None = None        # 감귤 생산량(톤, 공공데이터)
    citrus_farms: int | None = None
    facilities: int | None = None         # 농산물 가공시설 수(공공데이터)
    environment: list[RegionEnvironment] = []
    stories: list[RegionStory] = []
    specialties: list[Specialty] = []


class RegionList(BaseModel):
    items: list[Region]


class Place(BaseModel):
    id: str
    name: str
    kind: str
    area: str = ""
    description: str = ""
    specialty_ids: list[str] = []
    at: list[float]                       # [각도, 거리] 그린 지도 위 대략적인 자리
    # 가는 길 (DB 에 아직 칸이 없어도 빈 값으로 나가도록 기본값을 둡니다)
    modes: list[str] = []                 # 버스 · 도보 · 배 · 차
    car_free: bool = False                # 차 없이 다녀오기 쉬운가
    how_to_get: str = ""
    walk_tip: str = ""
    olle: list[str] = []                  # 제주올레 코스 번호
    market_days: list[int] = []           # 오일장 날의 끝자리 (예: [2, 7])
    map_url: str = ""                     # 카카오맵에서 이 장소를 찾는 링크 (없으면 "")
    checked_on: str | None = None         # 자료 기준일 'YYYY-MM-DD' (010_freshness.sql 전 DB 는 None)
    source_url: str = ""                  # 정보를 확인한 곳 (없으면 "")


class PlaceList(BaseModel):
    items: list[Place]


class Event(BaseModel):
    """특산물 축제 하나. 날짜는 해마다 바뀌어 확인한 날(checked_on)과 공식 링크를 함께 줍니다."""
    id: str
    name: str
    months: list[int] = []                # 보통 열리는 달
    region_id: str | None = None
    place_id: str | None = None
    venue: str = ""
    summary: str = ""
    specialty_ids: list[str] = []
    has_experience: bool = False
    experience: str = ""
    schedule: str = ""                    # 해마다 열리는 때 (글)
    last_start: str | None = None         # 확인한 가장 최근 회차 (YYYY-MM-DD)
    last_end: str | None = None
    official_url: str = ""                # 공식 홈페이지 (못 찾으면 "")
    source_url: str = ""                  # 날짜를 확인한 기사·안내
    checked_on: str                       # 사람이 날짜와 링크를 확인한 날 (YYYY-MM-DD)


class EventList(BaseModel):
    items: list[Event]


# ── 관리자 /admin (docs/api.md "관리자") ──


class Edited(BaseModel):
    """관리자가 고친 줄에 붙는 칸. 고친 적 없으면 None · ""."""
    updated_at: str | None = None
    updated_by: str = ""


class AdminEvent(Event, Edited):
    pass


class AdminEventList(BaseModel):
    items: list[AdminEvent]
    next_cursor: str | None = None
    total: int = 0


class AdminPlace(Edited):
    """관리 화면의 만날 곳: 지도 자리를 at 대신 DB 칸 그대로(map_angle · map_distance)."""
    id: str
    name: str
    kind: str
    area: str = ""
    description: str = ""
    specialty_ids: list[str] = []
    map_angle: int
    map_distance: float
    modes: list[str] = []
    car_free: bool = False
    how_to_get: str = ""
    walk_tip: str = ""
    olle: list[str] = []
    market_days: list[int] = []
    map_url: str = ""
    checked_on: str | None = None
    source_url: str = ""


class AdminPlaceList(BaseModel):
    items: list[AdminPlace]
    next_cursor: str | None = None
    total: int = 0


class AdminSpecialty(Edited):
    """관리 화면의 특산물: 고칠 수 있는 칸(소개 · 역사 · 제철 달)과 알아보기 위한 칸만."""
    id: str
    name: str
    category: str
    region_id: str
    season_months: list[int] = []
    story: str = ""
    history: str = ""
    experiences: list[Experience] = []  # 비용 · 기준일 · 확인한 곳만 고침 (한국어)


class AdminSpecialtyList(BaseModel):
    items: list[AdminSpecialty]
    next_cursor: str | None = None
    total: int = 0


# ── 특산물 학습 안내자(챗봇) /guide/chat ──


class GuideMessage(BaseModel):
    role: Literal["user", "assistant"]
    text: str = Field(min_length=1, max_length=2000)

    @model_validator(mode="after")
    def _user_text_short(self):
        # 사용자 글은 500자까지(키 비용을 아끼고 엉뚱한 긴 글을 막으려고). 안내자 답은 2000자까지 받습니다.
        if self.role == "user" and len(self.text) > 500:
            raise ValueError("질문은 500자까지 쓸 수 있어요.")
        return self


class GuideQuiz(BaseModel):
    """대화 속에서 풀고 있는 퀴즈. 문제는 화면(lib/quiz.ts)이 만들고, 서버는 힌트 · 해설에만 씁니다."""
    question: str = Field(max_length=500)
    options: list[str] = Field(default=[], max_length=6)
    answer: str = Field(max_length=200)
    explain: str = Field(default="", max_length=1000)
    specialty_id: str | None = None
    chosen: str | None = Field(default=None, max_length=200)


class GuideChatRequest(BaseModel):
    messages: list[GuideMessage] = Field(min_length=1, max_length=40)
    level: Literal["easy", "deep"] = "easy"
    month: int | None = Field(default=None, ge=1, le=12)
    quiz: GuideQuiz | None = None

    @model_validator(mode="after")
    def _last_is_user(self):
        if self.messages[-1].role != "user":
            raise ValueError("마지막 글은 사용자의 질문이어야 해요.")
        return self


class GuideAction(BaseModel):
    """화면이 실행할 동작 하나. type 에 따라 쓰는 칸이 다릅니다(docs/api.md 표)."""
    type: Literal["select_region", "open_specialty", "open_place", "filter_places", "show_season", "start_quiz"]
    id: str | None = None
    kind: str | None = None
    car_free: bool | None = None
    month: int | None = None
    specialty_id: str | None = None
    quiz_kind: str | None = None


class GuideChatResponse(BaseModel):
    reply: str
    level: Literal["easy", "deep"]
    actions: list[GuideAction] = []


class GuideUsage(BaseModel):
    """이 기기의 오늘(한국 시간) 무료 이용 횟수. 서버 키로 답한 것만 셉니다."""
    limit: int
    used: int
    left: int


# ---------- 사이트 회원 (docs/api.md "회원") ----------
# 칸의 자세한 규칙(아이디 모양 · 비밀번호 길이 · 동의)은 services/members.py 가 검사해 400 과 이유를 돌려줍니다.
# 여기서는 글자 수 상한만 두어 터무니없이 긴 요청을 막습니다.


class PrivacySection(BaseModel):
    heading: str
    lines: list[str]


class PrivacyText(BaseModel):
    title: str
    sections: list[PrivacySection]


class PrivacyDoc(BaseModel):
    version: str
    policy: PrivacyText
    consent: PrivacyText


class MemberSignup(BaseModel):
    login_id: str = Field(max_length=40)
    nickname: str = Field(max_length=40)
    password: str = Field(max_length=128)
    over_14: bool = False
    agree_privacy: bool = False
    privacy_version: str = Field(default="", max_length=20)


class MemberLogin(BaseModel):
    login_id: str = Field(max_length=40)
    password: str = Field(max_length=128)


class MemberWithdraw(BaseModel):
    password: str = Field(max_length=128)


class MemberPublic(BaseModel):
    login_id: str
    nickname: str
    joined_at: str
    is_admin: bool = False                # 관리자이면 화면이 '관리' 메뉴를 보입니다(009_admin.sql)


class MemberAuth(BaseModel):
    token: str
    member: MemberPublic


class MemberMe(MemberPublic):
    privacy_version: str
    privacy_agreed_at: str


class QuizRecordBody(BaseModel):
    """퀴즈 기록 계정 저장. record 의 모양은 services/members.clean_quiz_record 가 검사합니다."""
    agree: bool = False
    record: dict[str, Any] = Field(default_factory=dict)


class QuizRecordView(BaseModel):
    linked: bool
    record: dict[str, Any] | None = None
    agreed_at: str | None = None
    updated_at: str | None = None


class AssistChanged(BaseModel):
    field: str
    before: Any = None
    after: Any = None


class AssistChange(BaseModel):
    """관리자 AI 가 만든 제안 하나(docs/api.md "POST /admin/assist"). problem 이 비어 있지 않으면 적용할 수 없음."""
    op: str
    kind: str
    id: str
    name: str = ""
    reason: str = ""
    body: dict | None = None
    changed: list[AssistChanged] = []
    problem: str = ""


class AssistResponse(BaseModel):
    reply: str
    changes: list[AssistChange] = []


class AdminMember(BaseModel):
    """관리 화면의 회원 한 줄. 비밀번호 해시 · 토큰은 담지 않습니다."""

    id: str
    login_id: str
    nickname: str
    joined_at: str
    privacy_version: str
    privacy_agreed_at: str
    is_admin: bool = False


class AdminMemberList(BaseModel):
    items: list[AdminMember]
    next_cursor: str | None = None
    total: int = 0

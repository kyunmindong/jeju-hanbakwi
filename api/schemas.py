"""주고받는 자료의 모양. docs/api.md 와 같아야 합니다."""

from pydantic import BaseModel, Field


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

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


class Region(BaseModel):
    id: str
    name: str
    city: str
    summary: str = ""
    angles: list[int] | None = None       # 그린 지도 위 구역 각도. 한라산은 None
    citrus_tons: int | None = None        # 감귤 생산량(톤, 공공데이터)
    citrus_farms: int | None = None
    facilities: int | None = None         # 농산물 가공시설 수(공공데이터)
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


class PlaceList(BaseModel):
    items: list[Place]

"""테스트용 가짜 DB. repo.SupabaseRepo 와 같은 함수를 메모리 안에서 흉내 냅니다."""

from datetime import date


def make_spot(spot_id: int, title: str, category: str, area: str, theme_tags: list[str], indoor: bool) -> dict:
    """필드는 schemas.Spot 과 같습니다."""
    return {
        "id": spot_id,
        "title": title,
        "category": category,
        "area": area,
        "address": f"제주특별자치도 {title}",
        "lat": 33.4,
        "lng": 126.5,
        "image_url": None,
        "image_credit": None,
        "image_source_url": None,
        "overview": f"{title} 소개 글입니다.",
        "one_liner": f"{title} 한 줄 소개입니다.",
        "theme_tags": theme_tags,
        "indoor": indoor,
    }


# 테스트 안에 직접 적은 관광지 12건
SPOTS = [
    make_spot(1, "성산일출봉", "관광지", "동부", ["바다", "오름", "사진"], False),
    make_spot(2, "만장굴", "관광지", "동부", [], True),
    make_spot(3, "협재해수욕장", "관광지", "서부", ["바다", "아이와"], False),
    make_spot(4, "천지연폭포", "관광지", "서귀포시", ["숲", "폭포"], False),
    make_spot(5, "오설록 티뮤지엄", "문화시설", "서부", ["박물관", "카페"], True),
    make_spot(6, "아쿠아플라넷 제주", "문화시설", "동부", ["아이와"], True),
    make_spot(7, "국립제주박물관", "문화시설", "제주시", ["박물관", "체험", "역사", "아이와"], True),
    make_spot(8, "사려니숲길", "관광지", "동부", ["숲"], False),
    make_spot(9, "새별오름", "관광지", "서부", ["오름"], False),
    make_spot(10, "카멜리아힐", "관광지", "서부", ["사진"], False),
    make_spot(11, "동문재래시장", "쇼핑", "제주시", ["시장"], False),
    make_spot(12, "흑돼지거리", "음식점", "제주시", [], False),
]


# ---------- 제주 곳간 (지역 2곳, 특산물 3가지, 만나는 곳 2곳, 축제 2개) ----------
# 필드는 DB 테이블(supabase/migrations/003_gotgan.sql)과 같습니다.

REGIONS = [
    {"id": "jeju-city", "sort_order": 1, "name": "제주시내", "city": "제주시", "summary": "섬의 관문.",
     "angles": [240, 290], "citrus_tons": None, "citrus_farms": None, "facilities": 64,
     "environment": [{"factor": "물", "text": "물이 빠지는 땅."}, {"factor": "바다", "text": "항구가 가까워요.", "specialties": ["omegi"]}],
     "stories": [{"title": "오일장", "text": "닷새마다 서요."}],
     "translations": {"en": {"name": "Jeju City", "city": "Jeju City", "summary": "Gateway to the island.",
                             "environment": [{"text": "Water drains away."}, {"text": "Near the port."}],
                             "stories": [{"title": "Five-day market", "text": "Every five days."}]}}},
    {"id": "halla", "sort_order": 2, "name": "한라산", "city": "제주시", "summary": "섬 가운데.",
     "angles": None, "citrus_tons": None, "citrus_farms": None, "facilities": None},
]


def make_specialty(specialty_id, region_id, order, name, category, months):
    return {
        "id": specialty_id, "region_id": region_id, "sort_order": order, "name": name, "category": category,
        "feel": ["고소함"], "season_months": months, "story": f"{name} 소개", "history": f"{name} 역사",
        "nutrients": [{"name": "단백질", "effect": "몸을 만들어요."}],
        "products": [{"id": f"{specialty_id}-1", "name": f"{name} 가공품", "description": "", "history": "", "nutrients": []}],
        "experiences": [],
    }


SPECIALTIES = [
    {
        **make_specialty("omegi", "jeju-city", 1, "오메기떡", "전통 음식", list(range(1, 13))),
        "experiences": [{"name": "오메기떡 빚기", "price": 25000, "duration": "1시간 30분", "description": "직접 빚어요."}],
        # 영어 번역: 성분은 차례대로, 특산품은 id 로 짝짓습니다. 일본어는 성분 개수가 달라 성분만 한국어로 남아야 합니다.
        "translations": {
            "en": {
                "name": "Omegi-tteok", "feel": ["chewy"], "story": "Millet rice cake.", "history": "Jeju history.",
                "nutrients": [{"name": "Protein", "effect": "Builds the body."}],
                "products": {"omegi-1": {"name": "Omegi product", "description": "Made from omegi.", "history": "Old.",
                                         "nutrients": []}},
                "experiences": [{"name": "Make omegi-tteok", "duration": "1 hr 30 min", "description": "Make it yourself."}],
            },
            "ja": {"name": "オメギトック", "nutrients": [{"name": "a", "effect": "b"}, {"name": "c", "effect": "d"}]},
        },
    },
    make_specialty("black-pork", "jeju-city", 2, "흑돼지", "축산물", list(range(1, 13))),
    make_specialty("bracken", "halla", 3, "고사리", "임산물", [4, 5]),
]

PLACES = [
    {"id": "dongmun-market", "sort_order": 1, "name": "동문재래시장", "kind": "시장", "area": "제주시 이도1동",
     "description": "오래된 시장.", "specialty_ids": ["omegi", "bracken"], "map_angle": 270, "map_distance": 0.9, "checked_on": date(2026, 12, 2), "source_url": "",
     "modes": ["버스", "도보"], "car_free": True, "how_to_get": "정류장에서 걸어서 3분.", "walk_tip": "산지천을 따라 10분.",
     "olle": ["17", "18"], "market_days": [],
     "map_url": "https://map.kakao.com/link/search/%EB%8F%99%EB%AC%B8",
     "translations": {"zh": {"name": "东门传统市场", "area": "济州市 二徒1洞", "description": "历史悠久的市场。",
                             "how_to_get": "从车站步行3分钟。", "walk_tip": "沿山地川走10分钟。"}}},
    {"id": "black-pork-street", "sort_order": 2, "name": "흑돼지 거리", "kind": "식당", "area": "제주시 건입동",
     "description": "흑돼지 식당가.", "specialty_ids": ["black-pork"], "map_angle": 281, "map_distance": 0.92},
]


# 흑돼지 거리는 가는 길 칸이 없는 옛 DB 줄처럼 둡니다(새 칸이 없어도 기본값으로 나가는지).

EVENTS = [
    {"id": "bracken-festival", "sort_order": 1, "name": "고사리축제", "months": [4], "region_id": "halla", "place_id": None,
     "venue": "한라산 자락", "summary": "고사리를 꺾어요.", "specialty_ids": ["bracken"], "has_experience": True,
     "experience": "고사리 꺾기", "schedule": "해마다 4월", "last_start": "2026-04-25", "last_end": "2026-04-26",
     "official_url": "https://example.org/bracken", "source_url": "", "checked_on": "2026-12-02",
     "translations": {"en": {"name": "Bracken Festival", "experience": "Pick bracken", "schedule": "Every April"}}},
    {"id": "market-day", "sort_order": 2, "name": "오일장 잔치", "months": [11, 12], "region_id": "jeju-city",
     "place_id": "dongmun-market", "venue": "제주시", "summary": "장날 잔치.", "specialty_ids": ["omegi"],
     "has_experience": False, "experience": "", "schedule": "해마다 겨울", "last_start": None, "last_end": None,
     "official_url": "https://example.org/market", "checked_on": date(2026, 12, 2)},
]


class FakeRepo:
    def __init__(self):
        self.spots = [dict(spot) for spot in SPOTS]
        self.events = [dict(e) for e in EVENTS]  # 관리자 테스트가 고칠 수 있게 테스트마다 새로
        self.places = [dict(p) for p in PLACES]
        self.specialties = [dict(s) for s in SPECIALTIES]
        self.guide_usage: dict[tuple[str, str], int] = {}  # (기기 또는 '*', day) → 쓴 횟수
        self.members: dict[str, dict] = {}  # id → 회원 줄
        self.sessions: dict[str, tuple[str, str]] = {}  # 토큰 해시 → (회원 id, 끝나는 시각)
        self.quiz_records: dict[str, dict] = {}  # 회원 id → {record, agreed_at, updated_at} (011_quiz_records.sql)
        self.quiz_table = True  # False 면 011 을 실행하기 전 DB 흉내

    def list_spots(self, page=1, size=20):
        start = (page - 1) * size
        return self.spots[start : start + size], len(self.spots)

    def get_spot(self, spot_id):
        return next((s for s in self.spots if s["id"] == spot_id), None)

    # ---------- 제주 곳간 ----------
    def list_regions(self):
        return [dict(r) for r in REGIONS]

    def list_specialties(self, category=None, month=None):
        return [
            dict(s) for s in self.specialties
            if (not category or s["category"] == category) and (not month or month in s["season_months"])
        ]

    def get_specialty(self, specialty_id):
        return next((dict(s) for s in self.specialties if s["id"] == specialty_id), None)

    def list_places(self, specialty_id=None):
        return [dict(p) for p in self.places if not specialty_id or specialty_id in p["specialty_ids"]]

    def list_events(self, month=None):
        return [dict(e) for e in self.events if not month or month in e["months"]]

    # ---------- 관리자 (009_admin.sql) ----------
    def get_event(self, event_id):
        return next((dict(e) for e in self.events if e["id"] == event_id), None)

    def insert_event(self, row):
        if self.get_event(row["id"]):
            return None
        self.events.append(dict(row))
        return dict(row)

    def update_event(self, event_id, row):
        for e in self.events:
            if e["id"] == event_id:
                e.update(row)
                return dict(e)
        return None

    def get_place(self, place_id):
        return next((dict(p) for p in self.places if p["id"] == place_id), None)

    def insert_place(self, row):
        if self.get_place(row["id"]):
            return None
        self.places.append(dict(row))
        return dict(row)

    def update_place(self, place_id, row):
        for p in self.places:
            if p["id"] == place_id:
                p.update(row)
                return dict(p)
        return None

    def delete_place(self, place_id):
        before = len(self.places)
        self.places = [p for p in self.places if p["id"] != place_id]
        for e in self.events:  # DB 의 on delete set null 과 같게
            if e.get("place_id") == place_id:
                e["place_id"] = None
        return len(self.places) < before

    def update_specialty(self, specialty_id, row):
        for s in self.specialties:
            if s["id"] == specialty_id:
                s.update(row)
                return dict(s)
        return None

    def delete_event(self, event_id):
        before = len(self.events)
        self.events = [e for e in self.events if e["id"] != event_id]
        return len(self.events) < before

    # ---------- 학습 안내자 무료 이용 횟수 (007_guide_usage.sql 과 같은 규칙) ----------
    def guide_uses(self, device, day):
        return self.guide_usage.get((device, day), 0)

    def take_guide_use(self, device, day, limit, total):
        if self.guide_uses(device, day) >= limit:
            return "device"
        if self.guide_uses("*", day) >= total:
            return "total"
        for k in (device, "*"):
            self.guide_usage[(k, day)] = self.guide_uses(k, day) + 1
        return "ok"

    def give_back_guide_use(self, device, day):
        for k in (device, "*"):
            if self.guide_uses(k, day) > 0:
                self.guide_usage[(k, day)] -= 1

    # ---------- 사이트 회원 (008_members.sql 과 같은 규칙) ----------
    def create_member(self, row):
        if any(m["login_id"] == row["login_id"] for m in self.members.values()):
            return None
        member_id = f"m{len(self.members) + 1}"
        member = {**row, "id": member_id, "joined_at": "2026-12-04T10:00:00+00:00"}
        self.members[member_id] = member
        return dict(member)

    def find_member(self, login_id):
        return next((dict(m) for m in self.members.values() if m["login_id"] == login_id), None)

    def create_member_session(self, token_hash, member_id, expires_at):
        self.sessions[token_hash] = (member_id, expires_at)

    def member_by_session(self, token_hash):
        found = self.sessions.get(token_hash)
        if not found or found[0] not in self.members:
            return None
        return dict(self.members[found[0]]), found[1]

    def delete_member_session(self, token_hash):
        self.sessions.pop(token_hash, None)

    def list_members(self):
        return [{k: v for k, v in m.items() if k != "password_hash"} for m in self.members.values()]

    def get_member(self, member_id):
        m = self.members.get(member_id)
        return {k: v for k, v in m.items() if k != "password_hash"} if m else None

    def delete_member(self, member_id, login_id):
        for row in [*self.events, *self.places, *self.specialties]:
            if row.get("updated_by") == login_id:
                row["updated_by"] = ""
        self.members.pop(member_id, None)
        self.sessions = {k: v for k, v in self.sessions.items() if v[0] != member_id}  # on delete cascade
        self.quiz_records.pop(member_id, None)  # on delete cascade

    # ---------- 퀴즈 기록 계정 저장 (011_quiz_records.sql 과 같은 규칙) ----------
    def get_quiz_record(self, member_id):
        row = self.quiz_records.get(member_id) if self.quiz_table else None
        return dict(row) if row else None

    def save_quiz_record(self, member_id, record):
        if not self.quiz_table:
            from repo import QuizTableMissing

            raise QuizTableMissing()
        old = self.quiz_records.get(member_id)
        self.quiz_records[member_id] = {
            "record": record,
            "agreed_at": old["agreed_at"] if old else "2026-12-07T10:00:00+00:00",
            "updated_at": f"2026-12-07T10:00:{len(self.quiz_records):02d}+00:00",
        }
        return dict(self.quiz_records[member_id])

    def delete_quiz_record(self, member_id):
        self.quiz_records.pop(member_id, None)

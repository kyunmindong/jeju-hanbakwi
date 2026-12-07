"""DB(Supabase)에 묻고 답을 받아 오는 곳. (저장소 패턴)

서버의 다른 파일은 DB 를 직접 만지지 않고 여기 있는 함수만 부릅니다.
=> DB 가 바뀌어도 이 파일만 고치면 되고, 테스트에서는 가짜(tests/fakes.py)로 바꿔 끼울 수 있습니다.

다른 파일이 기대하는 함수는 아래가 전부입니다. 가짜 DB 도 이 이름과 모양만 맞추면 됩니다.
  list_spots(page, size) → (목록, 전체 개수)
  get_spot(spot_id) → 한 곳 또는 None
  list_regions() → 지역 목록 (차례대로)
  list_specialties(category=None, month=None) → 특산물 목록 (차례대로)
  get_specialty(specialty_id) → 특산물 하나 또는 None
  list_places(specialty_id=None) → 만나는 곳 목록 (차례대로)
  list_events(month=None) → 축제 목록 (차례대로)
  guide_uses(device, day) → 그 기기가 그날 쓴 무료 횟수
  take_guide_use(device, day, limit, total) → "ok"(1 더함) · "device"(기기 다 씀) · "total"(사이트 전체 다 참)
  give_back_guide_use(device, day) → 가져간 1번을 돌려줌
  create_member(row) → 만든 회원 또는 None(이미 쓰는 아이디)
  find_member(login_id) → 회원 또는 None
  create_member_session(token_hash, member_id, expires_at) → 로그인 토큰(해시) 저장
  member_by_session(token_hash) → (회원, 끝나는 시각) 또는 None
  delete_member_session(token_hash) → 그 토큰을 지움
  list_members() → 모든 회원(비밀번호 해시 빼고)
  get_member(member_id) → 회원 또는 None
  delete_member(member_id, login_id) → 회원 · 그 토큰 · 퀴즈 기록을 지우고, 고친 기록(updated_by)의 아이디도 비움
  get_quiz_record(member_id) → {record, agreed_at, updated_at} 또는 None (011 전이면 None)
  save_quiz_record(member_id, record) → 저장한 줄 (처음이면 agreed_at 이 지금, 011 전이면 QuizTableMissing)
  delete_quiz_record(member_id) → 지움 (없어도 됨)
"""

from datetime import datetime, timezone
from functools import lru_cache

from postgrest.exceptions import APIError

# 표가 없을 때 PostgREST 가 주는 코드 (migration 을 아직 실행하지 않음)
_NO_TABLE = {"PGRST205", "42P01"}


class QuizTableMissing(Exception):
    """011_quiz_records.sql 을 아직 실행하지 않음 (503)"""
from supabase import Client, create_client

from config import settings


@lru_cache
def get_client() -> Client:
    """Supabase 연결은 한 번만 만들어 계속 씁니다."""
    if not settings.supabase_url or not settings.supabase_service_role_key:
        raise RuntimeError("api/.env 에 SUPABASE_URL 과 SUPABASE_SERVICE_ROLE_KEY 를 넣어 주세요.")
    return create_client(settings.supabase_url, settings.supabase_service_role_key)


class SupabaseRepo:
    def __init__(self, client: Client):
        self.db = client

    # ---------- 관광지 ----------
    def list_spots(self, page=1, size=20):
        """관광지를 id 순서로 쪽을 나눠 돌려줍니다. → (목록, 전체 개수)"""
        query = self.db.table("spots").select("*", count="exact")
        start = (page - 1) * size
        result = query.order("id").range(start, start + size - 1).execute()
        return result.data, result.count or 0

    def get_spot(self, spot_id: int):
        result = self.db.table("spots").select("*").eq("id", spot_id).limit(1).execute()
        return result.data[0] if result.data else None

    # ---------- 제주 곳간 ----------
    def list_regions(self):
        return self.db.table("regions").select("*").order("sort_order").execute().data

    def list_specialties(self, category=None, month=None):
        query = self.db.table("specialties").select("*")
        if category:
            query = query.eq("category", category)
        if month:
            # season_months 배열에 그 달이 들어 있는 것만 (SQL 의 @> 연산)
            query = query.contains("season_months", [month])
        return query.order("sort_order").execute().data

    def get_specialty(self, specialty_id: str):
        result = self.db.table("specialties").select("*").eq("id", specialty_id).limit(1).execute()
        return result.data[0] if result.data else None

    def list_places(self, specialty_id=None):
        query = self.db.table("places").select("*")
        if specialty_id:
            query = query.contains("specialty_ids", [specialty_id])
        return query.order("sort_order").execute().data

    def list_events(self, month=None):
        query = self.db.table("events").select("*")
        if month:
            query = query.contains("months", [month])
        return query.order("sort_order").execute().data

    # ---------- 관리자: 축제 고치기 (009_admin.sql) ----------
    def get_event(self, event_id: str):
        result = self.db.table("events").select("*").eq("id", event_id).limit(1).execute()
        return result.data[0] if result.data else None

    def insert_event(self, row: dict):
        try:
            return self.db.table("events").insert(row).execute().data[0]
        except APIError as e:
            if e.code == "23505":  # 이미 있는 id
                return None
            raise

    def update_event(self, event_id: str, row: dict):
        result = self.db.table("events").update(row).eq("id", event_id).execute()
        return result.data[0] if result.data else None

    def delete_event(self, event_id: str) -> bool:
        return bool(self.db.table("events").delete().eq("id", event_id).execute().data)

    # ---------- 관리자: 만날 곳 · 특산물 고치기 ----------
    def get_place(self, place_id: str):
        result = self.db.table("places").select("*").eq("id", place_id).limit(1).execute()
        return result.data[0] if result.data else None

    def insert_place(self, row: dict):
        try:
            return self.db.table("places").insert(row).execute().data[0]
        except APIError as e:
            if e.code == "23505":
                return None
            raise

    def update_place(self, place_id: str, row: dict):
        result = self.db.table("places").update(row).eq("id", place_id).execute()
        return result.data[0] if result.data else None

    def delete_place(self, place_id: str) -> bool:
        return bool(self.db.table("places").delete().eq("id", place_id).execute().data)

    def update_specialty(self, specialty_id: str, row: dict):
        result = self.db.table("specialties").update(row).eq("id", specialty_id).execute()
        return result.data[0] if result.data else None

    # ---------- 학습 안내자 무료 이용 횟수 (기기마다 · 사이트 전체) ----------
    def guide_uses(self, device: str, day: str) -> int:
        result = self.db.table("guide_usage").select("count").eq("device", device).eq("day", day).limit(1).execute()
        return result.data[0]["count"] if result.data else 0

    def take_guide_use(self, device: str, day: str, limit: int, total: int) -> str:
        # 세고 더하기를 DB 함수 한 번에 합니다(동시에 여러 번 눌러도 한도를 넘지 않게). 007_guide_usage.sql
        params = {"p_device": device, "p_day": day, "p_limit": limit, "p_total": total}
        return self.db.rpc("take_guide_use", params).execute().data

    def give_back_guide_use(self, device: str, day: str) -> None:
        self.db.rpc("give_back_guide_use", {"p_device": device, "p_day": day}).execute()

    # ---------- 사이트 회원 (008_members.sql) ----------
    def create_member(self, row: dict):
        try:
            return self.db.table("members").insert(row).execute().data[0]
        except APIError as e:
            if e.code == "23505":  # unique 위반 = 이미 쓰는 아이디
                return None
            raise

    def find_member(self, login_id: str):
        result = self.db.table("members").select("*").eq("login_id", login_id).limit(1).execute()
        return result.data[0] if result.data else None

    def create_member_session(self, token_hash: str, member_id: str, expires_at: str) -> None:
        row = {"token_hash": token_hash, "member_id": member_id, "expires_at": expires_at}
        self.db.table("member_sessions").insert(row).execute()

    def member_by_session(self, token_hash: str):
        query = self.db.table("member_sessions").select("expires_at, members(*)").eq("token_hash", token_hash)
        result = query.limit(1).execute()
        if not result.data or not result.data[0].get("members"):
            return None
        return result.data[0]["members"], result.data[0]["expires_at"]

    def delete_member_session(self, token_hash: str) -> None:
        self.db.table("member_sessions").delete().eq("token_hash", token_hash).execute()

    MEMBER_COLUMNS = "id, login_id, nickname, joined_at, privacy_version, privacy_agreed_at, is_admin"

    def list_members(self) -> list[dict]:
        return self.db.table("members").select(self.MEMBER_COLUMNS).execute().data

    def get_member(self, member_id: str):
        try:
            result = self.db.table("members").select(self.MEMBER_COLUMNS).eq("id", member_id).limit(1).execute()
        except APIError as e:
            if e.code == "22P02":  # UUID 모양이 아님 = 없는 회원
                return None
            raise
        return result.data[0] if result.data else None

    def delete_member(self, member_id: str, login_id: str) -> None:
        # 완전 삭제: 관리자로 고친 기록에 남은 아이디를 먼저 비우고, 회원 줄을 지웁니다(토큰은 on delete cascade).
        for table in ("events", "places", "specialties"):
            self.db.table(table).update({"updated_by": ""}).eq("updated_by", login_id).execute()
        self.db.table("members").delete().eq("id", member_id).execute()  # 퀴즈 기록도 on delete cascade

    # 퀴즈 기록 계정 저장 (011_quiz_records.sql)
    def get_quiz_record(self, member_id: str):
        try:
            q = self.db.table("quiz_records").select("record, agreed_at, updated_at").eq("member_id", member_id)
            result = q.limit(1).execute()
        except APIError as e:
            if e.code in _NO_TABLE:
                return None
            raise
        return result.data[0] if result.data else None

    def save_quiz_record(self, member_id: str, record: dict) -> dict:
        # agreed_at 은 보내지 않아 처음 넣을 때의 기본값(now())이 남습니다.
        row = {"member_id": member_id, "record": record, "updated_at": datetime.now(timezone.utc).isoformat()}
        try:
            q = self.db.table("quiz_records").upsert(row, on_conflict="member_id")
            q.execute()
        except APIError as e:
            if e.code in _NO_TABLE:
                raise QuizTableMissing() from e
            raise
        return self.get_quiz_record(member_id)

    def delete_quiz_record(self, member_id: str) -> None:
        try:
            self.db.table("quiz_records").delete().eq("member_id", member_id).execute()
        except APIError as e:
            if e.code not in _NO_TABLE:
                raise


def get_repo() -> SupabaseRepo:
    return SupabaseRepo(get_client())

"""제주 곳간: DB 에서 꺼낸 줄들을 화면이 쓰기 좋은 모양으로 엮습니다.

DB 는 지역과 특산물을 따로 담고 있지만, 화면은 "지역 안의 특산물"로 한 번에 받는 편이 편합니다.
그 엮는 일을 주소(routers) 대신 여기서 해서, 주소 파일은 받아 넘기기만 하게 둡니다.
"""


def regions_with_specialties(repo) -> list[dict]:
    """지역마다 그 지역의 특산물을 붙여 돌려줍니다. (DB 를 두 번만 부릅니다)"""
    regions = repo.list_regions()
    specialties = repo.list_specialties()
    by_region: dict[str, list[dict]] = {}
    for specialty in specialties:
        by_region.setdefault(specialty["region_id"], []).append(specialty)
    return [{**region, "specialties": by_region.get(region["id"], [])} for region in regions]


def to_place(row: dict) -> dict:
    """DB 의 지도 자리 두 칸(map_angle, map_distance)을 화면이 쓰던 at: [각도, 거리] 하나로 합칩니다."""
    place = {k: v for k, v in row.items() if k not in ("map_angle", "map_distance")}
    place["at"] = [row["map_angle"], row["map_distance"]]
    return place


def list_places(repo, specialty_id: str | None = None) -> list[dict]:
    return [to_place(row) for row in repo.list_places(specialty_id=specialty_id)]

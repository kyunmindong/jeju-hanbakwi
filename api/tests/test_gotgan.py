"""제주 곳간 주소. docs/api.md 의 '제주 곳간' 약속을 지키는지 확인합니다."""


def test_regions_have_their_specialties_in_order(client):
    items = client.get("/regions").json()["items"]
    assert [r["id"] for r in items] == ["jeju-city", "halla"]
    assert [s["id"] for s in items[0]["specialties"]] == ["omegi", "black-pork"]
    assert [s["id"] for s in items[1]["specialties"]] == ["bracken"]
    # 한라산처럼 가운데 구역은 각도가 없고, 공공데이터가 없는 지역은 null
    assert items[1]["angles"] is None and items[1]["facilities"] is None
    # DB 에서 쓰는 차례 칸은 화면에 보내지 않습니다
    assert "sort_order" not in items[0]


def test_specialty_shape(client):
    omegi = client.get("/specialties/omegi").json()
    assert set(omegi) == {"id", "region_id", "name", "category", "feel", "season_months", "story", "history",
                          "nutrients", "products", "experiences"}
    assert omegi["nutrients"][0] == {"name": "단백질", "effect": "몸을 만들어요."}


def test_specialties_filter_by_category_and_month(client):
    assert len(client.get("/specialties").json()["items"]) == 3
    by_category = client.get("/specialties", params={"category": "임산물"}).json()["items"]
    assert [s["id"] for s in by_category] == ["bracken"]
    in_december = client.get("/specialties", params={"month": 12}).json()["items"]
    assert [s["id"] for s in in_december] == ["omegi", "black-pork"]


def test_specialties_bad_month_is_rejected(client):
    assert client.get("/specialties", params={"month": 0}).status_code == 422
    assert client.get("/specialties", params={"month": 13}).status_code == 422


def test_specialty_404(client):
    missing = client.get("/specialties/no-such-thing")
    assert missing.status_code == 404
    assert "detail" in missing.json()


def test_places_use_at_and_filter_by_specialty(client):
    items = client.get("/places").json()["items"]
    assert items[0]["at"] == [270, 0.9]
    assert "map_angle" not in items[0]
    only_pork = client.get("/places", params={"specialty_id": "black-pork"}).json()["items"]
    assert [p["id"] for p in only_pork] == ["black-pork-street"]

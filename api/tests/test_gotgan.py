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


# ---------- 언어 (?lang=) ----------

def test_regions_in_english_translate_text_but_keep_ids_and_numbers(client):
    items = client.get("/regions", params={"lang": "en"}).json()["items"]
    city = items[0]
    assert (city["id"], city["name"], city["city"], city["facilities"]) == ("jeju-city", "Jeju City", "Jeju City", 64)
    omegi = city["specialties"][0]
    assert (omegi["id"], omegi["name"], omegi["category"]) == ("omegi", "Omegi-tteok", "전통 음식")
    assert omegi["feel"] == ["chewy"]
    assert omegi["nutrients"] == [{"name": "Protein", "effect": "Builds the body."}]
    assert omegi["products"][0]["id"] == "omegi-1" and omegi["products"][0]["name"] == "Omegi product"
    # 체험: 글은 영어로, 가격은 숫자 그대로
    assert omegi["experiences"] == [{"name": "Make omegi-tteok", "price": 25000, "duration": "1 hr 30 min",
                                     "description": "Make it yourself."}]
    # 번역이 없는 줄은 한국어 그대로
    assert items[1]["name"] == "한라산"
    # 번역 묶음 자체는 화면에 보내지 않습니다
    assert "translations" not in city and "translations" not in omegi


def test_korean_is_default_and_ignores_translations(client):
    omegi = client.get("/specialties/omegi").json()
    assert omegi["name"] == "오메기떡" and omegi["experiences"][0]["duration"] == "1시간 30분"
    assert client.get("/specialties/omegi", params={"lang": "ko"}).json() == omegi


def test_mismatched_list_translation_falls_back_to_korean(client):
    # 일본어 번역의 성분 개수가 원문과 달라 성분은 한국어로, 이름은 일본어로
    omegi = client.get("/specialties/omegi", params={"lang": "ja"}).json()
    assert omegi["name"] == "オメギトック"
    assert omegi["nutrients"] == [{"name": "단백질", "effect": "몸을 만들어요."}]


def test_places_and_specialty_list_follow_lang(client):
    places = client.get("/places", params={"lang": "zh"}).json()["items"]
    assert places[0]["name"] == "东门传统市场" and places[0]["at"] == [270, 0.9]
    assert places[1]["name"] == "흑돼지 거리"
    names = [s["name"] for s in client.get("/specialties", params={"lang": "en", "month": 12}).json()["items"]]
    assert names == ["Omegi-tteok", "흑돼지"]


def test_unknown_lang_is_rejected(client):
    assert client.get("/regions", params={"lang": "fr"}).status_code == 422
    assert client.get("/specialties/omegi", params={"lang": "xx"}).status_code == 422

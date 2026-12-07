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
                                     "description": "Make it yourself.", "checked_on": None, "source_url": ""}]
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


# ---------- 가는 길 · 지역 이야기 · 축제 달력 ----------

def test_place_has_travel_info_and_old_rows_get_defaults(client):
    dongmun, pork = client.get("/places").json()["items"]
    assert dongmun["modes"] == ["버스", "도보"] and dongmun["car_free"] is True
    assert dongmun["olle"] == ["17", "18"] and dongmun["market_days"] == []
    assert dongmun["how_to_get"] == "정류장에서 걸어서 3분."
    # 새 칸이 없는 옛 줄도 기본값으로 나갑니다(배포를 먼저 해도 화면이 죽지 않게)
    assert (pork["modes"], pork["car_free"], pork["how_to_get"], pork["olle"], pork["market_days"]) == ([], False, "", [], [])


def test_place_travel_text_is_translated_but_values_stay(client):
    dongmun = client.get("/places", params={"lang": "zh"}).json()["items"][0]
    assert dongmun["how_to_get"] == "从车站步行3分钟。" and dongmun["walk_tip"] == "沿山地川走10分钟。"
    assert dongmun["modes"] == ["버스", "도보"] and dongmun["olle"] == ["17", "18"]


def test_place_kakao_map_link_is_same_in_every_language(client):
    # 카카오맵 링크는 값이라 번역하지 않고, 칸이 없는 옛 줄은 "" (화면은 버튼을 숨김)
    url = "https://map.kakao.com/link/search/%EB%8F%99%EB%AC%B8"
    for lang in ("ko", "en", "ja", "zh"):
        dongmun, pork = client.get("/places", params={"lang": lang}).json()["items"]
        assert dongmun["map_url"] == url, lang
        assert pork["map_url"] == "", lang


def test_region_environment_and_stories(client):
    city, halla = client.get("/regions").json()["items"]
    # specialties 는 글이 이름으로 말하는 특산물 id. 없는 항목은 [] 로 채워 보냅니다.
    assert city["environment"][0] == {"factor": "물", "text": "물이 빠지는 땅.", "specialties": []}
    assert city["environment"][1]["specialties"] == ["omegi"]
    assert city["stories"] == [{"title": "오일장", "text": "닷새마다 서요."}]
    assert halla["environment"] == [] and halla["stories"] == []
    english = client.get("/regions", params={"lang": "en"}).json()["items"][0]
    # factor 는 화면이 그림을 고르는 값이라 그대로, 설명만 영어로
    # 특산물 id 도 언어와 상관없이 그대로
    assert english["environment"] == [{"factor": "물", "text": "Water drains away.", "specialties": []},
                                      {"factor": "바다", "text": "Near the port.", "specialties": ["omegi"]}]
    assert english["stories"] == [{"title": "Five-day market", "text": "Every five days."}]


def test_events_shape_and_dates_as_text(client):
    items = client.get("/events").json()["items"]
    assert [e["id"] for e in items] == ["bracken-festival", "market-day"]
    bracken = items[0]
    assert set(bracken) == {"id", "name", "months", "region_id", "place_id", "venue", "summary", "specialty_ids",
                            "has_experience", "experience", "schedule", "last_start", "last_end", "official_url",
                            "source_url", "checked_on"}
    assert (bracken["last_start"], bracken["checked_on"]) == ("2026-04-25", "2026-12-02")
    # DB 가 날짜를 date 로 주어도 같은 글자 모양
    market = items[1]
    assert market["checked_on"] == "2026-12-02" and market["last_start"] is None
    assert market["place_id"] == "dongmun-market"


def test_events_filter_by_month_and_translate(client):
    assert [e["id"] for e in client.get("/events", params={"month": 12}).json()["items"]] == ["market-day"]
    assert client.get("/events", params={"month": 7}).json()["items"] == []
    assert client.get("/events", params={"month": 13}).status_code == 422
    bracken = client.get("/events", params={"lang": "en", "month": 4}).json()["items"][0]
    assert (bracken["name"], bracken["experience"], bracken["schedule"]) == ("Bracken Festival", "Pick bracken", "Every April")
    # 번역이 없는 글 · 링크 · 날짜는 그대로
    assert bracken["venue"] == "한라산 자락" and bracken["official_url"] == "https://example.org/bracken"
    assert bracken["months"] == [4] and bracken["last_end"] == "2026-04-26"

"""제주 곳간 주소: 지역별 특산물과 만나는 곳, 축제 달력. 누구나 볼 수 있습니다.

모든 주소가 ?lang=ko|en|ja|zh 를 받습니다(기본 ko). 목록에 없는 언어는 422.
"""

from fastapi import APIRouter, Depends, HTTPException, Query

from repo import get_repo
from schemas import EventList, PlaceList, RegionList, Specialty, SpecialtyList
from services import gotgan
from services.gotgan import DEFAULT_LANG, Lang

router = APIRouter(tags=["제주 곳간"])


@router.get("/regions", response_model=RegionList)
def list_regions(lang: Lang = DEFAULT_LANG, repo=Depends(get_repo)):
    return {"items": gotgan.regions_with_specialties(repo, lang=lang)}


@router.get("/specialties", response_model=SpecialtyList)
def list_specialties(
    category: str | None = None,
    month: int | None = Query(default=None, ge=1, le=12),
    lang: Lang = DEFAULT_LANG,
    repo=Depends(get_repo),
):
    return {"items": gotgan.list_specialties(repo, category=category, month=month, lang=lang)}


@router.get("/specialties/{specialty_id}", response_model=Specialty)
def get_specialty(specialty_id: str, lang: Lang = DEFAULT_LANG, repo=Depends(get_repo)):
    specialty = gotgan.get_specialty(repo, specialty_id, lang=lang)
    if specialty is None:
        raise HTTPException(status_code=404, detail="특산물을 찾을 수 없습니다.")
    return specialty


@router.get("/places", response_model=PlaceList)
def list_places(specialty_id: str | None = None, lang: Lang = DEFAULT_LANG, repo=Depends(get_repo)):
    return {"items": gotgan.list_places(repo, specialty_id=specialty_id, lang=lang)}


@router.get("/events", response_model=EventList)
def list_events(month: int | None = Query(default=None, ge=1, le=12), lang: Lang = DEFAULT_LANG, repo=Depends(get_repo)):
    return {"items": gotgan.list_events(repo, month=month, lang=lang)}

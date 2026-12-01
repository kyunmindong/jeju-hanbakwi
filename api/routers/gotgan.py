"""제주 곳간 주소: 지역별 특산물과 만나는 곳. 누구나 볼 수 있습니다."""

from fastapi import APIRouter, Depends, HTTPException, Query

from repo import get_repo
from schemas import PlaceList, RegionList, Specialty, SpecialtyList
from services import gotgan

router = APIRouter(tags=["제주 곳간"])


@router.get("/regions", response_model=RegionList)
def list_regions(repo=Depends(get_repo)):
    return {"items": gotgan.regions_with_specialties(repo)}


@router.get("/specialties", response_model=SpecialtyList)
def list_specialties(
    category: str | None = None,
    month: int | None = Query(default=None, ge=1, le=12),
    repo=Depends(get_repo),
):
    return {"items": repo.list_specialties(category=category, month=month)}


@router.get("/specialties/{specialty_id}", response_model=Specialty)
def get_specialty(specialty_id: str, repo=Depends(get_repo)):
    specialty = repo.get_specialty(specialty_id)
    if specialty is None:
        raise HTTPException(status_code=404, detail="특산물을 찾을 수 없습니다.")
    return specialty


@router.get("/places", response_model=PlaceList)
def list_places(specialty_id: str | None = None, repo=Depends(get_repo)):
    return {"items": gotgan.list_places(repo, specialty_id=specialty_id)}

// 특산물 사진. 저작권 걱정 없이 쓰도록 위키미디어 공용의 CC0(권리 포기)·퍼블릭 도메인 사진만 골랐습니다.
// 파일은 public/photos/specialties/ 에 가로 960px 로 줄여 넣었습니다(바깥 사이트가 막혀도 나오게).
// 출처 표시 의무는 없지만, 누가 찍었는지 알리려고 저작자와 원본 주소를 함께 보여 줍니다.

export type Photo = {
  src: string; // public 폴더 기준 주소
  alt: string; // 사진을 볼 수 없는 사람을 위한 설명
  author: string;
  license: string; // "CC0" 또는 "퍼블릭 도메인"
  page: string; // 위키미디어 공용 원본 페이지
};

export const SPECIALTY_PHOTOS: Record<string, Photo> = {};

// 스크롤에 따라 머리말을 보일지 정하는 순수 계산(화면 없이 테스트합니다). 앱 lib/header_fade.dart 와 같은 규칙.
// - 맨 위 근처(top 이하)에서는 늘 보입니다.
// - 아래로 step 넘게 내리면 사라지고, 위로 step 넘게 올리면 다시 나타납니다.
//   (손이 조금 떨리는 정도로 깜빡이지 않게, 방향이 바뀐 자리(anchor)부터 잰 거리로 정합니다)
export class HeaderFade {
  visible = true;
  private anchor = 0;

  constructor(
    readonly top = 56,
    readonly step = 12,
  ) {}

  /** 새 스크롤 위치를 받아 visible 을 고칩니다. 보임 · 숨김이 바뀌었으면 true. */
  update(offset: number): boolean {
    const before = this.visible;
    if (offset <= this.top) {
      this.visible = true;
      this.anchor = offset;
    } else if (offset - this.anchor > this.step) {
      this.visible = false;
      this.anchor = offset;
    } else if (this.anchor - offset > this.step) {
      this.visible = true;
      this.anchor = offset;
    } else if ((this.visible && offset < this.anchor) || (!this.visible && offset > this.anchor)) {
      // 같은 방향으로 계속 가는 중이면 기준점도 따라가, 방향을 바꾼 순간부터 다시 잽니다.
      this.anchor = offset;
    }
    return this.visible !== before;
  }
}

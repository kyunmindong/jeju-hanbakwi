/// 스크롤에 따라 머리말을 보일지 정하는 순수 계산(화면 없이 테스트합니다). 웹 `lib/headerFade.ts` 와 같은 규칙.
///
/// - 맨 위 근처([top] 이하)에서는 늘 보입니다.
/// - 아래로 [step] 넘게 내리면 사라지고, 위로 [step] 넘게 올리면 다시 나타납니다.
///   (손가락이 조금 떨리는 정도로 깜빡이지 않게, 방향이 바뀐 자리(_anchor)부터 잰 거리로 정합니다)
class HeaderFade {
  HeaderFade({this.top = 56, this.step = 12});

  final double top;
  final double step;

  bool visible = true;
  double _anchor = 0;

  /// 새 스크롤 위치를 받아 [visible] 을 고칩니다. 보임 · 숨김이 바뀌었으면 true.
  bool update(double offset) {
    final before = visible;
    if (offset <= top) {
      visible = true;
      _anchor = offset;
    } else if (offset - _anchor > step) {
      visible = false;
      _anchor = offset;
    } else if (_anchor - offset > step) {
      visible = true;
      _anchor = offset;
    } else if ((visible && offset < _anchor) || (!visible && offset > _anchor)) {
      // 같은 방향으로 계속 가는 중이면 기준점도 따라가, 방향을 바꾼 순간부터 다시 잽니다.
      _anchor = offset;
    }
    return visible != before;
  }

  /// 탭을 바꾸는 등 새 화면이 되면 다시 보이게.
  void reset() {
    visible = true;
    _anchor = 0;
  }
}

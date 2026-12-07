// 검색 화면: 머리말의 돋보기로 엽니다 (웹 SiteSearch.tsx 와 같음).
// 위 칸에 찾을 말, 아래 거르기(이번 달 제철 · 지역 · 장소 종류), 결과는 종류 버튼(전체 · 특산물 n · 만날 곳 n · 축제 n)으로 나눠 봅니다.
// 고르면 특산물은 상세 화면, 만날 곳 · 축제는 지도 탭의 그 자리로 갑니다. 계산과 글은 lib/search.dart.
// Flutter 3.47 부터 material_ui 로 옮기라는 안내가 나오지만, 수업의 이전 Flutter 에서도 돌도록 그대로 씁니다.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../search.dart';
import '../theme.dart';
import 'navigation.dart';

enum SearchGroup { all, specialties, places, events }

/// 전체 보기에서 묶음마다 처음 보여 줄 수
const searchPreview = 6;

class SearchScreen extends StatefulWidget {
  const SearchScreen({super.key});

  @override
  State<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends State<SearchScreen> {
  final _q = TextEditingController();
  SearchFilters _filters = const SearchFilters();
  SearchGroup _group = SearchGroup.all;

  @override
  void dispose() {
    _q.dispose();
    super.dispose();
  }

  void _reset() => setState(() {
        _q.clear();
        _filters = const SearchFilters();
        _group = SearchGroup.all;
      });

  void _setFilters(SearchFilters f) => setState(() {
        _filters = f;
        _group = SearchGroup.all;
      });

  @override
  Widget build(BuildContext context) {
    final scope = AppScope.of(context);
    final guide = scope.guide;
    final t = guide.t;
    final s = searchTextOf(guide.lang);
    final month = guide.month;
    final result = searchAll(_q.text, regions: guide.regions, places: guide.places, events: scope.events.events, t: t, filters: _filters);
    final asked = _q.text.trim();
    final open = asked.isNotEmpty || _filters.any;

    return Scaffold(
      appBar: AppBar(
        title: TextField(
          key: const Key('search-field'),
          controller: _q,
          autofocus: true,
          onChanged: (_) => setState(() => _group = SearchGroup.all),
          style: const TextStyle(color: Colors.white),
          cursorColor: Colors.white,
          decoration: InputDecoration(
            hintText: s.placeholder,
            hintStyle: const TextStyle(color: Colors.white70),
            border: InputBorder.none,
          ),
        ),
        actions: [
          if (_q.text.isNotEmpty)
            IconButton(tooltip: s.clear, icon: const Icon(Icons.close), onPressed: () => setState(_q.clear)),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
        children: [
          // 거르기: 이번 달 제철 · 지역 · 장소 종류
          Semantics(
            label: s.filters,
            child: Wrap(
              spacing: 8,
              runSpacing: 8,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                FilterChip(
                  key: const Key('search-season'),
                  label: Text(s.inSeason(month)),
                  selected: _filters.month != null,
                  onSelected: (on) => _setFilters(_filters.copyWith(month: () => on ? month : null)),
                ),
                DropdownButton<String?>(
                  key: const Key('search-region'),
                  value: _filters.regionId,
                  hint: Text(s.allRegions),
                  onChanged: (v) => _setFilters(_filters.copyWith(regionId: () => v)),
                  items: [
                    DropdownMenuItem<String?>(value: null, child: Text(s.allRegions)),
                    for (final r in guide.regions) DropdownMenuItem<String?>(value: r.id, child: Text(r.name)),
                  ],
                ),
                DropdownButton<String?>(
                  key: const Key('search-kind'),
                  value: _filters.kind,
                  hint: Text(s.allKinds),
                  onChanged: (v) => _setFilters(_filters.copyWith(kind: () => v)),
                  items: [
                    DropdownMenuItem<String?>(value: null, child: Text(s.allKinds)),
                    for (final k in t.kinds.entries) DropdownMenuItem<String?>(value: k.key, child: Text(k.value)),
                  ],
                ),
                if (open) TextButton(key: const Key('search-reset'), onPressed: _reset, child: Text(s.reset)),
              ],
            ),
          ),
          const SizedBox(height: 16),
          if (!open)
            Text(s.start, style: const TextStyle(color: AppColors.muted))
          else if (result.total == 0)
            Text(asked.isNotEmpty ? s.none(asked) : s.noneFiltered, style: const TextStyle(color: AppColors.muted))
          else ...[
            Semantics(liveRegion: true, child: Text(s.count(result.total), style: const TextStyle(fontSize: 12, color: AppColors.muted))),
            const SizedBox(height: 8),
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: [
                for (final (g, label, n) in [
                  (SearchGroup.all, s.all, result.total),
                  (SearchGroup.specialties, s.specialties, result.specialties.length),
                  (SearchGroup.places, s.places, result.places.length),
                  (SearchGroup.events, s.events, result.events.length),
                ])
                  ChoiceChip(
                    key: Key('search-tab-${g.name}'),
                    label: Text('$label $n'),
                    selected: _group == g,
                    onSelected: n == 0 ? null : (_) => setState(() => _group = g),
                  ),
              ],
            ),
            const SizedBox(height: 12),
            if (_shows(SearchGroup.specialties))
              _Results(
                title: s.specialties,
                hits: result.specialties,
                limit: _limit,
                more: s.more,
                onMore: () => setState(() => _group = SearchGroup.specialties),
                onPick: (h) => openSpecialty(context, h.id),
              ),
            if (_shows(SearchGroup.places))
              _Results(
                title: s.places,
                hits: result.places,
                limit: _limit,
                more: s.more,
                onMore: () => setState(() => _group = SearchGroup.places),
                onPick: (h) => showPlaceOnMap(context, h.id),
              ),
            if (_shows(SearchGroup.events))
              _Results(
                title: s.events,
                hits: result.events,
                limit: _limit,
                more: s.more,
                onMore: () => setState(() => _group = SearchGroup.events),
                onPick: (h) => showRegionOnMap(context, h.regionId!, h.placeId),
              ),
          ],
        ],
      ),
    );
  }

  bool _shows(SearchGroup g) => _group == SearchGroup.all || _group == g;
  int get _limit => _group == SearchGroup.all ? searchPreview : 1 << 20;
}

class _Results extends StatelessWidget {
  const _Results({required this.title, required this.hits, required this.limit, required this.more, required this.onMore, required this.onPick});
  final String title;
  final List<SearchHit> hits;
  final int limit;
  final String Function(int n) more;
  final VoidCallback onMore;
  final ValueChanged<SearchHit> onPick;

  @override
  Widget build(BuildContext context) {
    if (hits.isEmpty) return const SizedBox.shrink();
    final shown = hits.take(limit).toList();
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Semantics(
            header: true,
            child: Text('$title ${hits.length}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: AppColors.muted)),
          ),
          for (final h in shown)
            ListTile(
              key: Key('search-hit-${h.id}'),
              contentPadding: EdgeInsets.zero,
              dense: true,
              title: Text(h.name),
              subtitle: Text(h.sub, maxLines: 1, overflow: TextOverflow.ellipsis),
              trailing: const Icon(Icons.chevron_right, size: 18),
              onTap: () => onPick(h),
            ),
          if (hits.length > shown.length)
            TextButton(onPressed: onMore, child: Text(more(hits.length - shown.length))),
        ],
      ),
    );
  }
}

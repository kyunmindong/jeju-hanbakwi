-- 설명 글을 공식 자료와 대조해 고친 것 (2026-12-07).
-- 틀린 사실(세화오일장 파장 시각, 올레 14-1 끝 지점, 해녀 항일운동 연도, 추사 유배 기간, 모슬포 이름 뜻, 이시돌 목장 연도 등)을 고치고,
-- 공식 자료로 확인되지 않는 단정(진상품, 버스 배차 간격 등)은 부드럽게 바꿨습니다. 한국어와 en · ja · zh 번역을 함께 고칩니다.
-- Supabase SQL Editor 에서 한 번 실행합니다(이미 고친 글은 그대로라 여러 번 실행해도 같음).

-- places.sehwa-market.walk_tip
update public.places set walk_tip = replace(walk_tip, '세화해변 바로 앞이고, 제주해녀박물관까지 걸어갈 만한 거리예요. 올레 20코스가 지나가요. 장은 오후 4시쯤 파해요.', '세화해변 바로 앞이고, 제주해녀박물관까지 걸어갈 만한 거리예요. 올레 20코스가 지나가요. 장은 오후 2시쯤 파해요.'),
  translations = replace(replace(replace(translations::text,
    'It sits right on Sehwa Beach, within walking distance of the Jeju Haenyeo Museum. Olle Trail 20 passes by. The market winds down around 4 p.m.',
    'It sits right on Sehwa Beach, within walking distance of the Jeju Haenyeo Museum. Olle Trail 20 passes by. The market winds down around 2 p.m.'),
    '細花海水浴場のすぐ前で、済州海女博物館まで歩いて行ける距離です。オルレ20コースが通ります。市は午後4時ごろに終わります。',
    '細花海水浴場のすぐ前で、済州海女博物館まで歩いて行ける距離です。オルレ20コースが通ります。市は午後2時ごろに終わります。'),
    '就在细花海边，步行可到济州海女博物馆。偶来小路20号线经过这里。集市下午4点左右收摊。',
    '就在细花海边，步行可到济州海女博物馆。偶来小路20号线经过这里。集市下午2点左右收摊。')::jsonb
where id = 'sehwa-market';

-- places.osulloc.how_to_get
update public.places set how_to_get = replace(how_to_get, '공항 · 제주버스터미널에서 급행 151번을 타면 ''오설록'' 정류장에 바로 내려요. 30~70분마다 다녀요.', '공항 · 제주버스터미널에서 급행 151번을 타면 ''오설록'' 정류장에 바로 내려요. 자주 다니지 않으니 시간표를 꼭 확인하세요.'),
  translations = replace(replace(replace(translations::text,
    'From the airport or Jeju Bus Terminal, express bus 151 drops you right at the ''Osulloc'' stop. It runs every 30–70 minutes.',
    'From the airport or Jeju Bus Terminal, express bus 151 drops you right at the ''Osulloc'' stop. It doesn''t run often, so check the timetable.'),
    '空港・済州バスターミナルから急行151番に乗ると「オソルロク」停留所ですぐ降りられます。30〜70分おきに走っています。',
    '空港・済州バスターミナルから急行151番に乗ると「オソルロク」停留所ですぐ降りられます。本数が少ないので時刻表を必ず確認してください。'),
    '从机场或济州巴士总站坐急行151路，在“雪绿”站下车就到。每30～70分钟一班。',
    '从机场或济州巴士总站坐急行151路，在“雪绿”站下车就到。班次不多，请先查看时刻表。')::jsonb
where id = 'osulloc';

-- places.osulloc.walk_tip
update public.places set walk_tip = replace(walk_tip, '올레 14-1코스가 바로 옆 이니스프리 제주하우스에서 끝나요.', '올레 14-1코스가 오설록 녹차밭에서 끝나요.'),
  translations = replace(replace(replace(translations::text,
    'Olle Trail 14-1 ends right next door at Innisfree Jeju House.',
    'Olle Trail 14-1 ends at the Osulloc green tea fields.'),
    'オルレ14-1コースがすぐ隣のイニスフリー済州ハウスで終わります。',
    'オルレ14-1コースがオソルロクの緑茶畑で終わります。'),
    '偶来小路14-1号线的终点就在旁边的悦诗风吟济州屋。',
    '偶来小路14-1号线的终点就在雪绿绿茶园。')::jsonb
where id = 'osulloc';

-- places.moseulpo-port.how_to_get
update public.places set how_to_get = replace(how_to_get, '''모슬포항'' · ''하모체육공원'' 정류장에 급행 102 · 151번과 간선 버스가 서요. 가파도 배는 가까운 운진항(모슬포 남항)에서 떠요.', '''모슬포항'' · ''하모체육공원'' 쪽 정류장에 급행 151번 등 여러 버스가 서요. 가파도 배는 가까운 운진항(모슬포 남항)에서 떠요.'),
  translations = replace(replace(replace(translations::text,
    'Express buses 102 and 151 and trunk buses stop at ''Moseulpo Port'' and ''Hamo Sports Park''. Ferries to Gapado leave from nearby Unjin Port (Moseulpo South Port).',
    'Express bus 151 and several other buses stop near ''Moseulpo Port'' and ''Hamo Sports Park''. Ferries to Gapado leave from nearby Unjin Port (Moseulpo South Port).'),
    '「慕瑟浦港」「下慕体育公園」の停留所に急行102・151番と幹線バスが停まります。加波島行きの船は近くの雲津港(慕瑟浦南港)から出ます。',
    '「慕瑟浦港」「下慕体育公園」付近の停留所に急行151番などいくつものバスが停まります。加波島行きの船は近くの雲津港(慕瑟浦南港)から出ます。'),
    '“摹瑟浦港”“下摹体育公园”站停靠急行102、151路和干线公交。去加波岛的船从附近的云津港(摹瑟浦南港)出发。',
    '“摹瑟浦港”“下摹体育公园”一带的车站停靠急行151路等多条公交。去加波岛的船从附近的云津港(摹瑟浦南港)出发。')::jsonb
where id = 'moseulpo-port';

-- places.haenyeo-museum.how_to_get
update public.places set how_to_get = replace(how_to_get, '''해녀박물관'' · ''해녀박물관입구'' 정류장에서 바로예요. 201번 버스가 15~20분마다 다녀요.', '''해녀박물관'' 쪽 정류장에서 바로예요. 동쪽 해안을 도는 201번 등이 다니는데, 배차 간격은 버스 정보 앱으로 확인하세요.'),
  translations = replace(replace(replace(translations::text,
    'It''s right by the ''Haenyeo Museum'' and ''Haenyeo Museum Entrance'' stops. Bus 201 runs every 15–20 minutes.',
    'It''s right by the ''Haenyeo Museum'' stop. Bus 201 and others run along the east coast; check a bus app for how often they come.'),
    '「海女博物館」「海女博物館入口」の停留所からすぐです。201番バスが15〜20分おきに走っています。',
    '「海女博物館」付近の停留所からすぐです。東の海岸を回る201番などが走っていますが、運行間隔はバス情報アプリで確認してください。'),
    '在“海女博物馆”“海女博物馆入口”站下车就到。201路每15～20分钟一班。',
    '在“海女博物馆”一带的车站下车就到。环东海岸的201路等公交经过，发车间隔请用公交信息应用查看。')::jsonb
where id = 'haenyeo-museum';

-- places.boromwat.how_to_get
update public.places set how_to_get = replace(how_to_get, '버스(221 · 222번)는 정류장에서 1km 남짓 걸어야 하고 자주 오지 않아요. 차나 택시가 편해요.', '가까운 버스 정류장에서도 꽤 걸어야 하고 버스가 자주 오지 않아요. 차나 택시가 편해요.'),
  translations = replace(replace(replace(translations::text,
    'Buses 221 and 222 stop over 1 km away and don''t come often. A car or taxi is easier.',
    'Even the nearest bus stop is a fair walk away, and buses don''t come often. A car or taxi is easier.'),
    'バス(221・222番)は停留所から1km余り歩く必要があり、本数も多くありません。車かタクシーが便利です。',
    '近くのバス停からもかなり歩く必要があり、本数も多くありません。車かタクシーが便利です。'),
    '221、222路公交站离这里1公里多，班次也不多。自驾或打车更方便。',
    '离最近的公交站也要走上一段，班次也不多。自驾或打车更方便。')::jsonb
where id = 'boromwat';

-- places.hallim-market.description
update public.places set description = replace(description, '서쪽 마을들의 오일장. 겨울에는 브로콜리·양배추 같은 월동채소와 가까운 월령리의 백년초 열매·주스가 나와요.', '서쪽 마을들의 오일장. 한림항이 가까워 해산물이 나오고, 겨울에는 브로콜리·양배추 같은 월동채소가 나와요.'),
  translations = replace(replace(replace(translations::text,
    'The five-day market of the western villages. In winter, find broccoli, cabbage and other winter vegetables, plus prickly pear fruit and juice from nearby Wollyeong-ri.',
    'The five-day market of the western villages. Being close to Hallim Port, it has seafood, and in winter you''ll find broccoli, cabbage and other winter vegetables.'),
    '西の村々の五日市。冬にはブロッコリー・キャベツなどの越冬野菜や、近くの月令里のペンニョンチョの実・ジュースが並びます。',
    '西の村々の五日市。翰林港が近いので海産物が並び、冬にはブロッコリー・キャベツなどの越冬野菜が出ます。'),
    '西部村落的五日集市。冬天有西兰花、卷心菜等越冬蔬菜，以及附近月令里的百年草果实和果汁。',
    '西部村落的五日集市。靠近翰林港，有海产品；冬天还有西兰花、卷心菜等越冬蔬菜。')::jsonb
where id = 'hallim-market';

-- specialties.omegi.history
update public.specialties set history = replace(history, '화산섬이라 물이 쉽게 빠져 논농사가 어려웠던 제주에서는 쌀 대신 조·보리·메밀을 길렀어요. ''오메기''는 차조를 뜻하는 제주말로, 원래는 술을 빚으려고 만들던 떡이었어요.', '화산섬이라 물이 쉽게 빠져 논농사가 어려웠던 제주에서는 쌀 대신 조·보리·메밀을 길렀어요. ''오메기''는 차조 가루로 빚던 떡을 가리키는 제주말로, 원래는 술을 빚으려고 만들던 떡이었어요.'),
  translations = replace(replace(replace(translations::text,
    'On volcanic Jeju, water drains away quickly, making rice paddies hard to keep, so people grew millet, barley and buckwheat instead. ''Omegi'' is Jeju dialect for glutinous millet, and the cake was originally made for brewing liquor.',
    'On volcanic Jeju, water drains away quickly, making rice paddies hard to keep, so people grew millet, barley and buckwheat instead. ''Omegi'' is the Jeju name for a cake made from glutinous millet flour, originally made for brewing liquor.'),
    '火山島で水がすぐ抜けて稲作が難しかった済州では、米の代わりに粟・麦・そばを育てました。「オメギ」はもち粟を意味する済州の言葉で、もともとはお酒を造るために作っていた餅でした。',
    '火山島で水がすぐ抜けて稲作が難しかった済州では、米の代わりに粟・麦・そばを育てました。「オメギ」はもち粟の粉で作った餅を指す済州の言葉で、もともとはお酒を造るために作っていた餅でした。'),
    '济州是火山岛，水容易渗走，很难种水稻，所以人们种小米、大麦和荞麦来代替大米。“奥美基”是济州方言里黏小米的意思，这种年糕原本是为酿酒而做的。',
    '济州是火山岛，水容易渗走，很难种水稻，所以人们种小米、大麦和荞麦来代替大米。“奥美基”是济州方言里指用黏小米粉做的年糕，原本是为酿酒而做的。')::jsonb
where id = 'omegi';

-- specialties.omegi.products.omegi-dessert.history
update public.specialties set products = replace(products::text, '잔칫날 떡이 시장 간식이 되었고, 지금은 여행 선물로 가장 많이 찾는 제주 떡이 되었어요.', '잔칫날 떡이 시장 간식이 되었고, 지금은 여행 선물로도 인기 있는 제주 떡이 되었어요.')::jsonb,
  translations = replace(replace(replace(translations::text,
    'Once a feast-day cake, then a market snack, it''s now Jeju''s most popular rice-cake souvenir.',
    'Once a feast-day cake, then a market snack, it''s now a popular Jeju rice-cake souvenir.'),
    '祝いの日の餅が市場のおやつになり、今では旅行のお土産として最も人気のある済州の餅になりました。',
    '祝いの日の餅が市場のおやつになり、今では旅行のお土産としても人気の済州の餅になりました。'),
    '从宴席年糕变成市场小吃，如今是游客最爱买的济州年糕伴手礼。',
    '从宴席年糕变成市场小吃，如今也是很受欢迎的济州年糕伴手礼。')::jsonb
where id = 'omegi';

-- specialties.okdom.history
update public.specialties set history = replace(history, '제주 사람들은 옥돔을 그냥 ''생선''이라고 부를 만큼 귀하게 여겼어요. 제사상과 귀한 손님상에 꼭 올렸고, 조선 시대에는 임금께 올리는 진상품이기도 했어요.', '옥돔은 제주 사람들이 제사상과 귀한 손님상에 꼭 올리던 귀한 생선이에요. 그냥 ''생선''이라고 부를 만큼 귀하게 여겼다는 이야기도 전해져요.'),
  translations = replace(replace(replace(translations::text,
    'Jeju people prized okdom so much they simply called it ''the fish''. It was always served at ancestral rites and for honored guests, and in the Joseon era it was sent to the king as tribute.',
    'Okdom is a prized fish that Jeju people always served at ancestral rites and for honored guests. It''s said they valued it so much they simply called it ''the fish''.'),
    '済州の人々はオクトムを単に「魚」と呼ぶほど大切にしてきました。祭祀の膳や大切なお客様の膳に必ず出し、朝鮮時代には王に納める献上品でもありました。',
    'オクトムは、済州の人々が祭祀の膳や大切なお客様の膳に必ず出してきた貴重な魚です。単に「魚」と呼ぶほど大切にしたという話も伝わっています。'),
    '济州人珍视方头鱼，甚至直接称它为“鱼”。祭祀桌和招待贵客时必定端上，朝鲜时代也是献给君王的贡品。',
    '方头鱼是济州人祭祀和招待贵客时必定端上的珍贵鱼类。据说人们珍视到直接称它为“鱼”。')::jsonb
where id = 'okdom';

-- specialties.peanut.history
update public.specialties set history = replace(history, '작은 섬 우도는 물이 귀하고 모래가 섞인 땅이라, 물을 많이 먹지 않는 땅콩을 오래전부터 길렀어요. 섬 안에서 씨를 받아 이어 심어 온 작은 알 땅콩이에요.', '작은 섬 우도는 오래전부터 알이 작은 땅콩을 길러 온 곳이에요. 돌이 많은 밭에서 자란 작고 둥근 땅콩이 ''우도 땅콩''으로 이름났어요.'),
  translations = replace(replace(replace(translations::text,
    'Water is scarce on tiny Udo and the soil is sandy, so islanders have long grown peanuts, which need little water. These small peanuts come from seeds saved and replanted on the island for generations.',
    'Tiny Udo has long grown small-kernel peanuts. Raised in stony fields, these small, round peanuts became famous as ''Udo peanuts''.'),
    '小さな島・牛島は水が貴重で砂の混じった土地のため、水をあまり必要としないピーナッツを昔から育ててきました。島の中で種をとって植え継いできた小粒のピーナッツです。',
    '小さな島・牛島は昔から小粒のピーナッツを育ててきた所です。石の多い畑で育つ小さく丸いピーナッツが「牛島ピーナッツ」として知られるようになりました。'),
    '小岛牛岛缺水，土里混着沙子，所以很早就种植不太需水的花生。这是岛上一代代自己留种、接着种下的小粒花生。',
    '小岛牛岛很早就开始种植小粒花生。在多石的田里长出的小而圆的花生，以“牛岛花生”闻名。')::jsonb
where id = 'peanut';

-- specialties.agar-seaweed.history
update public.specialties set history = replace(history, '봄이면 우도 해녀들이 물질로 우뭇가사리를 따서 바닷가에 널어 말렸어요. 말린 우뭇가사리는 일본으로 많이 팔려 나가 섬 살림을 꾸리는 큰 벌이가 됐어요.', '봄이면 우도 해녀들이 물질로 우뭇가사리를 따서 바닷가에 널어 말렸어요. 우뭇가사리는 값이 좋아 섬 살림에 큰 보탬이 됐어요.'),
  translations = replace(replace(replace(translations::text,
    'Every spring, Udo''s haenyeo dove for this seaweed and spread it out to dry by the shore. Much of the dried seaweed was sold to Japan, becoming a major source of island income.',
    'Every spring, Udo''s haenyeo dove for this seaweed and spread it out to dry by the shore. It fetched a good price and was a big help to island households.'),
    '春になると牛島の海女が潜ってテングサを採り、浜辺に広げて干しました。干したテングサは日本へ多く売られ、島の暮らしを支える大きな稼ぎになりました。',
    '春になると牛島の海女が潜ってテングサを採り、浜辺に広げて干しました。テングサは値がよく、島の暮らしの大きな支えになりました。'),
    '每到春天，牛岛海女下海采石花菜，铺在海边晾干。晒干的石花菜大量销往日本，是维持岛上生计的重要收入。',
    '每到春天，牛岛海女下海采石花菜，铺在海边晾干。石花菜价钱好，是岛上生计的重要补贴。')::jsonb
where id = 'agar-seaweed';

-- specialties.hallabong.history
update public.specialties set history = replace(history, '1990년대 초 제주에 들어와 기르기 시작했고, 꼭지가 볼록 솟은 모양이 한라산을 닮아 ''한라봉''이라는 이름이 붙었어요. 겨울 귤 다음에 나와 봄까지 이어지는 과일이에요.', '1990년 무렵 제주에 들어와 기르기 시작했고, 꼭지가 볼록 솟은 모양이 한라산을 닮았다고 ''한라봉''이라고 불러요. 겨울 귤 다음에 나와 봄까지 이어지는 과일이에요.'),
  translations = replace(replace(replace(translations::text,
    'First grown in Jeju in the early 1990s, its raised top resembles Hallasan, hence the name ''Hallabong''. It arrives after the winter tangerines and lasts into spring.',
    'First grown in Jeju around 1990, it''s called ''Hallabong'' because its raised top is said to resemble Hallasan. It arrives after the winter tangerines and lasts into spring.'),
    '1990年代初めに済州に入って栽培が始まり、へたが盛り上がった形が漢拏山に似ていることから「ハルラボン」と名付けられました。冬のみかんの次に出回り、春まで続く果物です。',
    '1990年ごろ済州に入って栽培が始まり、へたが盛り上がった形が漢拏山に似ているとして「ハルラボン」と呼ばれます。冬のみかんの次に出回り、春まで続く果物です。'),
    '1990年代初引入济州开始种植，因果蒂鼓起的样子像汉拿山而得名“汉拿峰”。在冬季橘子之后上市，一直持续到春天。',
    '1990年前后引入济州开始种植，因果蒂鼓起的样子像汉拿山而被称为“汉拿峰”。在冬季橘子之后上市，一直持续到春天。')::jsonb
where id = 'hallabong';

-- specialties.green-tea.history
update public.specialties set history = replace(history, '1970년대 말부터 서광리 일대 중산간의 거친 들판을 일궈 큰 차밭이 만들어졌어요. 안개와 비가 잦은 날씨가 차나무 기르기에 알맞아 지금은 제주를 대표하는 차 산지가 되었어요.', '1979년 무렵부터 한라산 서남쪽 중산간의 거친 들판을 일궈 큰 차밭이 만들어졌어요. 안개와 비가 잦은 날씨가 차나무 기르기에 알맞아 지금은 제주를 대표하는 차 산지가 되었어요.'),
  translations = replace(replace(replace(translations::text,
    'From the late 1970s, rough mid-mountain land around Seogwang-ri was cleared into large tea fields. Frequent mist and rain suit tea plants well, and it''s now Jeju''s leading tea region.',
    'From around 1979, rough mid-mountain land southwest of Hallasan was cleared into large tea fields. Frequent mist and rain suit tea plants well, and it''s now Jeju''s leading tea region.'),
    '1970年代末から、西広里一帯の中山間の荒れ野を切り開いて大きな茶畑が作られました。霧や雨の多い気候が茶の木の栽培に適しており、今では済州を代表するお茶の産地になりました。',
    '1979年ごろから、漢拏山の南西の中山間の荒れ野を切り開いて大きな茶畑が作られました。霧や雨の多い気候が茶の木の栽培に適しており、今では済州を代表するお茶の産地になりました。'),
    '从1970年代末开始，人们开垦西广里一带中山间的荒野，建成大片茶园。多雾多雨的天气适合种茶，如今这里已成为济州的代表茶产地。',
    '从1979年前后开始，人们开垦汉拿山西南方中山间的荒野，建成大片茶园。多雾多雨的天气适合种茶，如今这里已成为济州的代表茶产地。')::jsonb
where id = 'green-tea';

-- specialties.barley.story
update public.specialties set story = replace(story, '봄이면 가파도 섬 전체가 초록 보리밭으로 물결쳐요.', '봄이면 가파도의 너른 들판이 초록 보리밭으로 물결쳐요.'),
  translations = replace(replace(replace(translations::text,
    'In spring, all of Gapado island ripples with green barley fields.',
    'In spring, Gapado''s wide fields ripple with green barley.'),
    '春になると加波島全体が緑の麦畑で波打ちます。',
    '春になると加波島の広い野原が緑の麦畑で波打ちます。'),
    '每到春天，加波岛全岛都荡漾着绿色的麦浪。',
    '每到春天，加波岛的大片田野荡漾着绿色的麦浪。')::jsonb
where id = 'barley';

-- specialties.barley.history
update public.specialties set history = replace(history, '논이 거의 없던 제주에서 보리는 쌀을 대신한 주식이었어요. 겨울을 나고 봄에 거두는 보리는 ''보릿고개''를 넘게 해 준 곡식이었고, 바람 많은 가파도는 지금도 섬 대부분이 보리밭이에요.', '논이 거의 없던 제주에서 보리는 쌀을 대신한 주식이었어요. 겨울을 나고 봄에 거두는 보리는 ''보릿고개''를 넘게 해 준 곡식이었고, 바람 많은 가파도는 지금도 섬의 절반 넘게가 보리밭이에요.'),
  translations = replace(replace(replace(translations::text,
    'With almost no rice paddies, barley was Jeju''s staple in place of rice. Harvested in spring after the winter, it carried people through the hungry ''barley hump'' season, and windy Gapado is still mostly barley fields.',
    'With almost no rice paddies, barley was Jeju''s staple in place of rice. Harvested in spring after the winter, it carried people through the hungry ''barley hump'' season, and more than half of windy Gapado is still barley fields.'),
    '田んぼがほとんどなかった済州で、麦は米の代わりの主食でした。冬を越して春に収穫する麦は「麦峠（ポリッコゲ、春の端境期）」を越えさせてくれた穀物で、風の強い加波島は今も島の大部分が麦畑です。',
    '田んぼがほとんどなかった済州で、麦は米の代わりの主食でした。冬を越して春に収穫する麦は「麦峠（ポリッコゲ、春の端境期）」を越えさせてくれた穀物で、風の強い加波島は今も島の半分以上が麦畑です。'),
    '在几乎没有水田的济州，大麦是代替大米的主食。越冬后春天收获的大麦帮人们熬过了“青黄不接”的春荒，多风的加波岛至今大部分土地仍是麦田。',
    '在几乎没有水田的济州，大麦是代替大米的主食。越冬后春天收获的大麦帮人们熬过了“青黄不接”的春荒，多风的加波岛至今仍有一半以上的土地是麦田。')::jsonb
where id = 'barley';

-- specialties.broccoli.history
update public.specialties set history = replace(history, '따뜻한 제주의 겨울을 이용한 월동채소 농사가 늘면서, 서쪽 들판은 한겨울에도 초록빛 채소밭이 되었어요. 겨울철 전국에 나가는 브로콜리와 양배추의 상당 부분이 제주에서 나요.', '따뜻한 제주의 겨울을 이용한 월동채소 농사가 늘면서, 서쪽 들판은 한겨울에도 초록빛 채소밭이 되었어요. 겨울철 전국에 나가는 브로콜리와 양배추 가운데 제주에서 나는 몫이 커요.'),
  translations = replace(replace(replace(translations::text,
    'As winter-vegetable farming took advantage of Jeju''s mild winters, the western fields became green vegetable plots even in midwinter. Much of the broccoli and cabbage shipped across Korea in winter comes from Jeju.',
    'As winter-vegetable farming took advantage of Jeju''s mild winters, the western fields became green vegetable plots even in midwinter. Jeju supplies a large share of the broccoli and cabbage shipped across Korea in winter.'),
    '暖かい済州の冬を生かした越冬野菜の栽培が増え、西の野原は真冬でも緑の野菜畑になりました。冬に全国へ出荷されるブロッコリーとキャベツのかなりの部分が済州産です。',
    '暖かい済州の冬を生かした越冬野菜の栽培が増え、西の野原は真冬でも緑の野菜畑になりました。冬に全国へ出荷されるブロッコリーとキャベツのうち、済州産が大きな割合を占めます。'),
    '利用济州温暖冬季种植越冬蔬菜的农户增多，西部原野在隆冬也成了绿油油的菜田。冬季运往全国的西兰花和卷心菜，有相当一部分产自济州。',
    '利用济州温暖冬季种植越冬蔬菜的农户增多，西部原野在隆冬也成了绿油油的菜田。冬季运往全国的西兰花和卷心菜中，济州产的占很大比重。')::jsonb
where id = 'broccoli';

-- specialties.cactus.history
update public.specialties set history = replace(history, '아주 먼 바다에서 씨앗이 해류를 타고 월령리 바닷가로 밀려와 자랐다고 전해져요. 마을 사람들은 뱀과 쥐를 막으려고 돌담에 심었고, 이 군락은 천연기념물로 지정되어 있어요.', '언제 어떻게 들어왔는지는 정확히 알 수 없지만, 먼 바다에서 씨앗이 해류를 타고 월령리 바닷가로 밀려왔다는 이야기가 전해져요. 마을 사람들이 돌담에 옮겨 심어 가꾸었고, 이 군락은 천연기념물로 지정되어 있어요.'),
  translations = replace(replace(replace(translations::text,
    'Legend says the seeds drifted on ocean currents from faraway seas and took root on Wollyeong-ri''s shore. Villagers planted them along stone walls to keep out snakes and rats, and the colony is now a Natural Monument.',
    'No one knows exactly when or how it arrived, but legend says the seeds drifted on ocean currents from faraway seas to Wollyeong-ri''s shore. Villagers replanted them along stone walls, and the colony is now a Natural Monument.'),
    'はるか遠い海から種が海流に乗って月令里の海辺に流れ着き、育ったと伝えられています。村の人々は蛇やネズミを防ぐため石垣に植え、この群落は天然記念物に指定されています。',
    'いつどのように入ってきたかは正確には分かりませんが、遠い海から種が海流に乗って月令里の海辺に流れ着いたと伝えられています。村の人々が石垣に植え替えて育て、この群落は天然記念物に指定されています。'),
    '相传种子从很远的海上随洋流漂到月令里海边扎根生长。村民把它种在石墙上防蛇防鼠，这片群落已被指定为天然纪念物。',
    '它何时、如何来到这里已无从确知，相传种子从很远的海上随洋流漂到月令里海边。村民把它移种在石墙上精心照料，这片群落已被指定为天然纪念物。')::jsonb
where id = 'cactus';

-- specialties.shiitake.history
update public.specialties set history = replace(history, '한라산 표고는 조선시대 임금에게 바치던 진상품이었어요. 지금도 한라산 자락 숲에서 참나무 원목에 종균을 심어 기르는 방식이 이어지고 있어요.', '한라산 자락의 숲은 표고가 자라기 좋은 그늘과 습기를 갖췄어요. 지금도 숲 그늘에서 참나무 원목에 종균을 심어 기르는 방식이 이어지고 있어요.'),
  translations = replace(replace(replace(translations::text,
    'Hallasan shiitake were sent to the king as tribute in the Joseon era. Today, the tradition of growing them on spawn-seeded oak logs continues in the forests on Hallasan''s slopes.',
    'The forests on Hallasan''s slopes offer the shade and moisture shiitake love. The tradition of growing them on spawn-seeded oak logs in the forest shade continues today.'),
    '漢拏山のしいたけは、朝鮮時代に王へ納めた献上品でした。今も漢拏山のふもとの森で、クヌギの原木に種菌を植えて育てる方法が受け継がれています。',
    '漢拏山のふもとの森には、しいたけが育ちやすい日陰と湿り気があります。今も森の日陰で、クヌギの原木に種菌を植えて育てる方法が受け継がれています。'),
    '汉拿山香菇是朝鲜时代献给君王的贡品。如今汉拿山麓的森林里，依然延续着在橡木段上接种菌种培育的方式。',
    '汉拿山麓的森林有香菇喜欢的阴凉和湿气。如今森林的树荫下，依然延续着在橡木段上接种菌种培育的方式。')::jsonb
where id = 'shiitake';

-- specialties.shiitake.products.shiitake-dried.history
update public.specialties set products = replace(products::text, '먼 육지까지 보내기 위해 말려서 진상하던 방식이 그대로 이어졌어요.', '먼 육지까지 오래 두고 보내기 위해 말리는 방식이 이어졌어요.')::jsonb,
  translations = replace(replace(replace(translations::text,
    'The old way of drying them to send as tribute to the distant mainland lives on.',
    'Drying them so they keep on the long trip to the mainland is a practice that lives on.'),
    '遠い本土まで送るために干して献上した方法が、そのまま受け継がれています。',
    '遠い本土まで長持ちさせて送るために干す方法が受け継がれています。'),
    '为送往遥远的内陆而晒干进贡的方式一直延续至今。',
    '为了能长久保存、运往遥远的内陆而晒干的方式一直延续至今。')::jsonb
where id = 'shiitake';

-- specialties.hairtail.products.galchi-guk.history
update public.specialties set products = replace(products::text, '비린내 없이 맑게 끓일 수 있을 만큼 갓 잡은 갈치가 흔했던 제주에만 있는 향토 음식이에요.', '비린내 없이 맑게 끓일 수 있을 만큼 싱싱한 갈치를 구하기 쉬웠던 제주에서 이어져 온 향토 음식이에요.')::jsonb,
  translations = replace(replace(replace(translations::text,
    'A local dish found only in Jeju, where freshly caught hairtail was common enough to make a clear soup with no fishy taste.',
    'A local dish handed down in Jeju, where hairtail fresh enough to make a clear soup with no fishy taste was easy to come by.'),
    '生臭さなく澄んだスープにできるほど獲れたての太刀魚が豊富だった、済州にしかない郷土料理です。',
    '生臭さなく澄んだスープにできるほど新鮮な太刀魚が手に入りやすかった済州で受け継がれてきた郷土料理です。'),
    '只有新鲜带鱼常见、能煮出毫无腥味清汤的济州才有的乡土料理。',
    '在容易买到新鲜带鱼、能煮出毫无腥味清汤的济州流传下来的乡土料理。')::jsonb
where id = 'hairtail';

-- regions.gujwa.stories.1.text
update public.regions set stories = replace(stories::text, '1930년대 초, 구좌 일대의 해녀들은 일제가 해산물 값을 억울하게 깎는 것에 맞서 함께 일어났어요. 해녀박물관 자리가 그 운동을 기리는 곳이에요.', '1932년 1월, 구좌 일대의 해녀들은 해녀어업조합이 해산물을 억지로 싸게 사들이는 것에 맞서 함께 일어났어요. 해녀박물관 뜰에 그 운동을 기리는 기념탑이 서 있어요.')::jsonb,
  translations = replace(replace(replace(translations::text,
    'In the early 1930s, haenyeo around Gujwa rose up together against unfair prices that Japanese colonial authorities forced on their catch. The Haenyeo Museum stands on a site that honours that movement.',
    'In January 1932, haenyeo around Gujwa rose up together against the divers'' fishing cooperative forcing them to sell their catch cheaply. A monument to the movement stands in the grounds of the Haenyeo Museum.'),
    '1930年代初め、旧左一帯の海女たちは、日本の植民地当局が海産物の値を不当に下げたことに立ち向かって共に立ち上がりました。海女博物館はその運動をたたえる場所にあります。',
    '1932年1月、旧左一帯の海女たちは、海女漁業組合が海産物を無理やり安く買い取ることに立ち向かって共に立ち上がりました。海女博物館の庭にその運動をたたえる記念塔が立っています。'),
    '20世纪30年代初，旧左一带的海女们一起站出来，反抗日本殖民当局不公地压低海产品价格。海女博物馆就建在纪念这场运动的地方。',
    '1932年1月，旧左一带的海女们一起站出来，反抗海女渔业组合强行低价收购海产品。海女博物馆的院子里立着纪念这场运动的纪念塔。')::jsonb
where id = 'gujwa';

-- regions.daejeong.environment.0.text
update public.regions set environment = replace(environment::text, '섬의 서남쪽 끝이라 바람이 아주 세요. ''못 살 포구''라서 모슬포라는 우스갯말이 있을 만큼이에요.', '섬의 서남쪽 끝이라 바람이 아주 세요. 모슬포라는 이름은 ''모래가 있는 포구''라는 뜻의 제주말 ''모살개''에서 왔어요.')::jsonb,
  translations = replace(replace(replace(translations::text,
    'At the island''s southwestern tip the wind is very strong — so strong there is a joke that Moseulpo got its name from ''a port you can''t live in'' (mot sal po).',
    'At the island''s southwestern tip the wind is very strong. The name Moseulpo comes from the Jeju word ''mosalgae'', meaning ''a port with sand''.'),
    '島の南西の端なので風がとても強いです。「住めない港(モッサルポ)」だから慕瑟浦、という冗談があるほどです。',
    '島の南西の端なので風がとても強いです。慕瑟浦という名は「砂のある港」を意味する済州の言葉「モサルケ」から来ています。'),
    '位于岛的西南端，风非常大。甚至有个玩笑说，因为是“没法住的港口”(韩语读作mot sal po)，所以叫摹瑟浦。',
    '位于岛的西南端，风非常大。摹瑟浦这个名字来自济州方言“mosalgae”，意思是“有沙子的港口”。')::jsonb
where id = 'daejeong';

-- regions.daejeong.stories.0.text
update public.regions set stories = replace(stories::text, '조선시대 대정은 멀리 귀양을 보내던 곳이었어요. 추사 김정희가 이곳에서 9년 가까이 지내며 ''세한도''를 그렸고, 그 집터에 추사관이 있어요.', '조선시대 대정은 멀리 귀양을 보내던 곳이었어요. 추사 김정희가 이곳에서 8년 남짓 지내며 ''세한도''를 그렸고, 유배지 곁에 추사관이 있어요.')::jsonb,
  translations = replace(replace(replace(translations::text,
    'In the Joseon era, Daejeong was a place of far-off exile. Chusa Kim Jeong-hui spent nearly nine years here and painted ''Sehando''; the Chusa Memorial Hall stands on the site of his house.',
    'In the Joseon era, Daejeong was a place of far-off exile. Chusa Kim Jeong-hui spent a little over eight years here and painted ''Sehando''; the Chusa Memorial Hall stands beside his place of exile.'),
    '朝鮮時代の大静は遠くへ流刑にする地でした。秋史・金正喜がここで9年近く過ごして「歳寒図」を描き、その家の跡に秋史館があります。',
    '朝鮮時代の大静は遠くへ流刑にする地でした。秋史・金正喜がここで8年余り過ごして「歳寒図」を描き、流配地のそばに秋史館があります。'),
    '朝鲜时代的大静是流放远方的地方。秋史金正喜在这里度过近九年，画下了《岁寒图》，他的故居遗址上建有秋史馆。',
    '朝鲜时代的大静是流放远方的地方。秋史金正喜在这里度过了八年多，画下了《岁寒图》，流放地旁建有秋史馆。')::jsonb
where id = 'daejeong';

-- regions.west.stories.0.text
update public.regions set stories = replace(stories::text, '월령리 사람들은 뱀과 쥐가 집에 들어오지 못하게 돌담에 선인장을 심었어요. 그 선인장 열매가 백년초예요.', '월령리 사람들은 뱀과 쥐가 집에 들어오지 못하게 돌담에 선인장을 심었다고 전해져요. 그 선인장 열매가 백년초예요.')::jsonb,
  translations = replace(replace(replace(translations::text,
    'People in Wollyeong-ri planted cacti on their stone walls to keep snakes and mice out of their houses. The fruit of those cacti is baengnyeoncho.',
    'It''s said that people in Wollyeong-ri planted cacti on their stone walls to keep snakes and mice out of their houses. The fruit of those cacti is baengnyeoncho.'),
    '月令里の人々は、ヘビやネズミが家に入らないように石垣にサボテンを植えました。そのサボテンの実がペンニョンチョです。',
    '月令里の人々は、ヘビやネズミが家に入らないように石垣にサボテンを植えたと伝えられています。そのサボテンの実がペンニョンチョです。'),
    '月令里的人们在石墙上种仙人掌，防止蛇和老鼠进屋。那些仙人掌的果实就是百年草。',
    '相传月令里的人们在石墙上种仙人掌，防止蛇和老鼠进屋。那些仙人掌的果实就是百年草。')::jsonb
where id = 'west';

-- regions.west.stories.1.text
update public.regions set stories = replace(stories::text, '1950년대 한림에 온 아일랜드 출신 맥그린치 신부가 중산간 들판에 목장을 일구고, 돼지와 양을 길러 마을 살림을 도왔어요.', '1954년 한림에 온 아일랜드 출신 맥그린치 신부는 돼지 기르기를 퍼뜨렸고, 1961년 중산간 들판을 일궈 이시돌 목장을 세워 마을 살림을 도왔어요.')::jsonb,
  translations = replace(replace(replace(translations::text,
    'In the 1950s, Father McGlinchey, an Irish priest who came to Hallim, built a ranch on the inland plains and raised pigs and sheep to help the villages make a living.',
    'Father McGlinchey, an Irish priest who came to Hallim in 1954, spread pig farming, and in 1961 cleared the inland plains to found Isidore Ranch, helping the villages make a living.'),
    '1950年代に翰林へ来たアイルランド出身のマグリンチ神父が中山間の野原に牧場を開き、豚や羊を育てて村の暮らしを助けました。',
    '1954年に翰林へ来たアイルランド出身のマグリンチ神父は豚の飼育を広め、1961年に中山間の野原を切り開いてイシドル牧場をつくり、村の暮らしを助けました。'),
    '20世纪50年代来到翰林的爱尔兰籍麦克林奇神父，在中山间的原野上开辟牧场，养猪养羊，帮助村民维持生计。',
    '1954年来到翰林的爱尔兰籍麦克林奇神父推广养猪，1961年开垦中山间的原野建起伊西多尔牧场，帮助村民维持生计。')::jsonb
where id = 'west';

-- regions.pyoseon.environment.0.text
update public.regions set environment = replace(environment::text, '거칠고 영양분이 적은 화산 땅에서도 메밀은 두세 달이면 자라 거둘 수 있어요. 그래서 제주는 우리나라에서 메밀을 가장 많이 기르는 곳이 되었어요.', '메밀은 거친 화산 땅에서도 짧은 기간에 자라 거둘 수 있어요. 지금 제주는 우리나라 메밀밭의 대부분을 차지하는, 메밀을 가장 많이 기르는 곳이에요.')::jsonb,
  translations = replace(replace(replace(translations::text,
    'Even in rough, nutrient-poor volcanic ground, buckwheat grows and can be harvested in two or three months. That is how Jeju became the place that grows the most buckwheat in Korea.',
    'Buckwheat grows and can be harvested quickly even in rough volcanic ground. Today Jeju has most of Korea''s buckwheat fields, more than anywhere else in the country.'),
    '荒くて養分の少ない火山の土地でも、ソバは2〜3か月で育って収穫できます。そのため済州は韓国でソバをいちばん多く育てる所になりました。',
    'ソバは荒い火山の土地でも短い期間で育って収穫できます。今の済州は韓国のソバ畑の大部分を占め、ソバをいちばん多く育てる所です。'),
    '即使在粗糙贫瘠的火山土地上，荞麦两三个月就能长成收获。所以济州成了韩国种荞麦最多的地方。',
    '即使在粗糙的火山土地上，荞麦也能在短时间内长成收获。如今济州拥有韩国大部分的荞麦田，是种荞麦最多的地方。')::jsonb
where id = 'pyoseon';

-- regions.seongsan.environment.0.text
update public.regions set environment = replace(environment::text, '우도의 밭은 모래가 섞여 물이 잘 빠지는 땅이에요. 물을 많이 먹지 않는 땅콩이 이런 땅에서 잘 자라요.', '우도의 밭은 물이 잘 빠지는 땅이에요. 물을 많이 먹지 않는 땅콩이 이런 땅에서 잘 자라요.')::jsonb,
  translations = replace(replace(replace(translations::text,
    'Udo''s fields are sandy and drain well. Peanuts, which need little water, grow well in soil like this.',
    'Udo''s fields drain well. Peanuts, which need little water, grow well in soil like this.'),
    '牛島の畑は砂がまじって水はけのよい土地です。水をあまり必要としないピーナッツが、こうした土地でよく育ちます。',
    '牛島の畑は水はけのよい土地です。水をあまり必要としないピーナッツが、こうした土地でよく育ちます。'),
    '牛岛的田地掺着沙子，排水很好。需水不多的花生在这样的土地上长得很好。',
    '牛岛的田地排水很好。需水不多的花生在这样的土地上长得很好。')::jsonb
where id = 'seongsan';

-- regions.seogwipo.environment.2.text
update public.regions set environment = replace(environment::text, '한라산에 내린 비가 땅속으로 흐르다 바닷가 절벽에서 폭포로 떨어져요. 정방폭포는 바다로 바로 떨어지는 폭포예요.', '한라산에 내린 비가 땅속과 계곡을 따라 흘러 바닷가 절벽에서 폭포로 떨어져요. 정방폭포는 바다로 바로 떨어지는 폭포예요.')::jsonb,
  translations = replace(replace(replace(translations::text,
    'Rain that falls on Hallasan flows underground and pours off the coastal cliffs as waterfalls. Jeongbang Falls drops straight into the sea.',
    'Rain that falls on Hallasan flows underground and down the valleys, pouring off the coastal cliffs as waterfalls. Jeongbang Falls drops straight into the sea.'),
    '漢拏山に降った雨が地下を流れ、海辺の崖から滝となって落ちます。正房瀑布は海へ直接落ちる滝です。',
    '漢拏山に降った雨が地下や谷を流れ、海辺の崖から滝となって落ちます。正房瀑布は海へ直接落ちる滝です。'),
    '落在汉拿山上的雨水在地下流淌，从海边的悬崖化作瀑布落下。正房瀑布是直接落入大海的瀑布。',
    '落在汉拿山上的雨水沿着地下和溪谷流淌，从海边的悬崖化作瀑布落下。正房瀑布是直接落入大海的瀑布。')::jsonb
where id = 'seogwipo';

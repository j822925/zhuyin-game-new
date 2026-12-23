// Same versioned atlas URLs as lesson preparation. [url, idle, victory, defeat].
// The public profile id can differ from the internal sprite name (e.g. the knight).
const frames={
"star-01-bo":["assets/battle-ipad-v1/knight.webp?v=20261007-ipad1",[4,4,422,418],[769,4,363,415],[397,430,363,400]],
"rabbit":["assets/battle-ipad-v1/rabbit.webp?v=20261007-ipad1",[4,4,336,453],[4,914,337,431],[304,1353,317,382]],
"twilight-count":["assets/battle-ipad-v1/twilight-count.webp?v=20261007-ipad1",[468,4,413,454],[4,1416,419,412],[4,1836,413,367]],
"frost-fox":["assets/battle-ipad-v1/frost-fox.webp?v=20261007-ipad1",[427,4,410,440],[4,524,412,430],[854,962,363,350]],
"rose-knight":["assets/battle-ipad-v1/rose-knight.webp?v=20261007-ipad1",[4,524,381,428],[437,4,403,428],[434,1376,394,344]],
"raven-masquerade":["assets/battle-ipad-v1/raven-masquerade.webp?v=20261007-ipad1",[253,4,279,447],[540,4,335,409],[443,1410,394,340]],
"fox":["assets/battle-ipad-v1/fox.webp?v=20261007-ipad1",[814,4,334,434],[4,449,311,429],[1028,449,387,401]],
"panda":["assets/battle-ipad-v1/panda.webp?v=20261007-ipad1",[4,4,323,439],[304,881,321,412],[356,1303,340,395]],
"cat":["assets/battle-ipad-v1/cat.webp?v=20261007-ipad1",[4,4,302,438],[314,4,288,436],[359,1333,384,400]],
"bear":["assets/battle-ipad-v1/bear.webp?v=20261007-ipad1",[4,4,300,442],[344,454,284,433],[323,1338,300,416]],
"koala":["assets/battle-ipad-v1/koala.webp?v=20261007-ipad1",[4,446,405,423],[409,877,388,405],[398,1301,335,400]],
"frog":["assets/battle-ipad-v1/frog.webp?v=20261007-ipad1",[421,440,374,413],[4,4,434,428],[400,862,372,393]],
"penguin":["assets/battle-ipad-v1/penguin.webp?v=20261007-ipad1",[4,418,323,398],[347,4,376,398],[454,1218,381,361]],
"lion":["assets/battle-ipad-v1/lion.webp?v=20261007-ipad1",[676,4,307,429],[4,444,318,421],[342,873,346,402]],
"owl":["assets/battle-ipad-v1/owl.webp?v=20261007-ipad1",[494,4,335,424],[4,443,408,419],[432,1296,330,381]],
"rose":["assets/battle-ipad-v1/rose.webp?v=20261007-ipad1",[4,4,365,460],[4,1368,384,423],[396,1368,360,416]],
"moon":["assets/battle-ipad-v1/moon.webp?v=20261007-ipad1",[4,4,321,437],[648,449,358,403],[1014,449,331,400]],
"sea":["assets/battle-ipad-v1/sea.webp?v=20261007-ipad1",[4,4,323,442],[4,901,362,433],[378,1342,366,424]],
"forest":["assets/battle-ipad-v1/forest.webp?v=20261007-ipad1",[4,4,313,445],[329,908,318,433],[4,1353,318,429]],
"sun":["assets/battle-ipad-v1/sun.webp?v=20261007-ipad1",[4,4,373,439],[4,896,410,434],[394,1338,368,424]],
"snow":["assets/battle-ipad-v1/snow.webp?v=20261007-ipad1",[324,4,314,412],[4,840,286,400],[353,1248,332,381]],
"rainbow":["assets/battle-ipad-v1/rainbow.webp?v=20261007-ipad1",[399,451,333,430],[4,892,325,429],[367,1329,304,417]],
"berry":["assets/battle-ipad-v1/berry.webp?v=20261007-ipad1",[4,451,314,437],[667,451,297,432],[292,896,336,419]],
"star":["assets/battle-ipad-v1/star.webp?v=20261007-ipad1",[4,4,348,435],[4,447,365,430],[399,1320,369,402]],
"lavender":["assets/battle-ipad-v1/lavender.webp?v=20261007-ipad1",[4,4,342,436],[353,448,355,422],[1093,448,369,414]],
"swordsman":["assets/battle-ipad-v1/swordsman.webp?v=20261007-ipad1",[4,4,353,435],[1139,4,294,426],[775,447,326,412]],
"astronaut":["assets/battle-ipad-v1/astronaut.webp?v=20261007-ipad1",[351,4,283,446],[423,911,334,440],[4,1361,326,411]],
"footballer":["assets/battle-ipad-v1/footballer.webp?v=20261007-ipad1",[4,4,256,480],[4,971,267,435],[4,1414,305,397]],
"ninja":["assets/battle-ipad-v1/ninja.webp?v=20261007-ipad1",[389,4,312,429],[709,4,307,429],[667,442,350,402]],
"mecha":["assets/battle-ipad-v1/mecha.webp?v=20261007-ipad1",[4,4,294,447],[414,459,309,428],[4,1337,354,412]],
"racer":["assets/battle-ipad-v1/racer.webp?v=20261007-ipad1",[4,4,238,408],[250,4,254,399],[240,420,302,355]],
"dragon-knight":["assets/battle-ipad-v1/dragon-knight.webp?v=20261007-ipad1",[4,4,343,408],[4,420,328,394],[4,1200,315,360]],
"ocean-explorer":["assets/battle-ipad-v1/ocean-explorer.webp?v=20261007-ipad1",[4,4,269,415],[514,4,292,399],[616,427,259,381]],
"firefighter":["assets/battle-ipad-v1/firefighter.webp?v=20261007-ipad1",[4,4,229,419],[268,431,249,399],[4,1250,290,369]],
"lightning-pilot":["assets/battle-ipad-v1/lightning-pilot.webp?v=20261007-ipad1",[4,4,284,399],[296,4,291,395],[351,811,314,346]],
"star-02-po":["assets/battle-ipad-v1/star-02-po.webp?v=20261007-ipad1",[4,4,307,428],[4,440,322,420],[4,1285,283,391]],
"star-03-mo":["assets/battle-ipad-v1/star-03-mo.webp?v=20261007-ipad1",[4,4,326,450],[261,900,265,417],[327,1329,349,390]],
"star-04-fo":["assets/battle-ipad-v1/star-04-fo.webp?v=20261007-ipad1",[4,432,378,409],[432,1251,385,384],[4,849,355,394]],
"star-05-de":["assets/battle-ipad-v1/star-05-de.webp?v=20261007-ipad1",[4,4,261,435],[273,4,279,415],[342,1276,286,365]],
"star-06-te":["assets/battle-ipad-v1/star-06-te.webp?v=20261007-ipad1",[357,4,337,404],[1091,4,355,395],[1194,417,329,365]],
"star-07-ne":["assets/battle-ipad-v1/star-07-ne.webp?v=20261007-ipad1",[4,4,325,431],[4,443,298,405],[355,1267,317,380]],
"star-08-le":["assets/battle-ipad-v1/star-08-le.webp?v=20261007-ipad1",[4,4,344,439],[4,893,347,432],[4,1333,327,425]],
"star-09-ge":["assets/battle-ipad-v1/star-09-ge.webp?v=20261007-ipad1",[4,4,306,425],[656,4,287,412],[618,437,312,372]],
"star-10-ke":["assets/battle-ipad-v1/star-10-ke.webp?v=20261007-ipad1",[4,4,319,401],[331,4,298,387],[506,798,315,359]],
"star-11-he":["assets/battle-ipad-v1/star-11-he.webp?v=20261007-ipad1",[340,4,299,436],[895,448,376,369],[594,448,293,388]],
"star-12-ji":["assets/battle-ipad-v1/star-12-ji.webp?v=20261007-ipad1",[547,4,280,383],[4,4,270,388],[967,400,340,353]],
"star-13-qi":["assets/battle-ipad-v1/star-13-qi.webp?v=20261007-ipad1",[343,4,329,409],[4,421,360,404],[413,1228,333,363]],
"star-14-xi":["assets/battle-ipad-v1/star-14-xi.webp?v=20261007-ipad1",[663,4,292,399],[4,413,406,385],[418,413,338,381]],
"star-15-zhi":["assets/battle-ipad-v1/star-15-zhi.webp?v=20261007-ipad1",[4,4,276,425],[4,437,267,418],[322,1287,274,400]],
"star-16-chi":["assets/battle-ipad-v1/star-16-chi.webp?v=20261007-ipad1",[4,865,315,421],[340,435,279,412],[336,1294,275,392]],
"star-17-shi":["assets/battle-ipad-v1/star-17-shi.webp?v=20261007-ipad1",[343,4,283,414],[4,4,331,419],[499,843,298,381]],
"star-18-ri":["assets/battle-ipad-v1/star-18-ri.webp?v=20261007-ipad1",[335,4,355,415],[4,431,346,407],[1098,431,337,385]],
"star-19-zi":["assets/battle-ipad-v1/star-19-zi.webp?v=20261007-ipad1",[4,4,360,437],[4,876,371,416],[4,1300,353,402]],
"star-20-ci":["assets/battle-ipad-v1/star-20-ci.webp?v=20261007-ipad1",[397,4,342,410],[406,423,305,400],[719,423,294,369]],
"star-21-si":["assets/battle-ipad-v1/star-21-si.webp?v=20261007-ipad1",[4,4,300,421],[605,433,275,412],[4,858,337,380]],
"star-22-a":["assets/battle-ipad-v1/star-22-a.webp?v=20261007-ipad1",[4,4,351,404],[363,4,400,400],[438,416,318,361]],
"star-23-o":["assets/battle-ipad-v1/star-23-o.webp?v=20261007-ipad1",[392,4,326,427],[326,867,338,402],[372,1278,327,393]],
"star-24-e":["assets/battle-ipad-v1/star-24-e.webp?v=20261007-ipad1",[4,4,381,433],[4,878,392,412],[4,1298,386,388]],
"star-25-eh":["assets/battle-ipad-v1/star-25-eh.webp?v=20261007-ipad1",[289,4,277,420],[4,436,293,410],[333,854,317,359]],
"star-26-ai":["assets/battle-ipad-v1/star-26-ai.webp?v=20261007-ipad1",[650,4,293,426],[951,4,244,413],[645,442,309,380]],
"star-27-ei":["assets/battle-ipad-v1/star-27-ei.webp?v=20261007-ipad1",[414,430,388,384],[4,430,402,385],[4,1214,379,354]],
"star-28-ao":["assets/battle-ipad-v1/star-28-ao.webp?v=20261007-ipad1",[4,4,345,425],[357,4,324,413],[370,1263,320,376]],
"star-29-ou":["assets/battle-ipad-v1/star-29-ou.webp?v=20261007-ipad1",[4,4,388,435],[4,869,370,401],[382,869,319,396]],
"star-30-an":["assets/battle-ipad-v1/star-30-an.webp?v=20261007-ipad1",[386,4,287,417],[474,443,290,403],[4,855,303,401]],
"star-31-en":["assets/battle-ipad-v1/star-31-en.webp?v=20261007-ipad1",[4,4,374,411],[4,423,327,393],[389,1221,343,363]],
"star-32-ang":["assets/battle-ipad-v1/star-32-ang.webp?v=20261007-ipad1",[828,4,353,433],[362,455,373,422],[743,455,346,418]],
"star-33-eng":["assets/battle-ipad-v1/star-33-eng.webp?v=20261007-ipad1",[210,452,356,385],[304,4,355,390],[306,847,272,347]],
"star-34-er":["assets/battle-ipad-v1/star-34-er.webp?v=20261007-ipad1",[416,4,354,419],[364,437,360,410],[402,1273,360,389]],
"star-35-yi":["assets/battle-ipad-v1/star-35-yi.webp?v=20261007-ipad1",[328,438,274,419],[236,865,262,409],[341,1286,307,390]],
"star-36-wu":["assets/battle-ipad-v1/star-36-wu.webp?v=20261007-ipad1",[4,4,300,423],[4,435,284,406],[4,1257,310,369]],
"star-37-yu":["assets/battle-ipad-v1/star-37-yu.webp?v=20261007-ipad1",[4,4,361,432],[373,4,402,428],[413,1299,341,367]],
"eclipse-duke":["assets/battle-ipad-v1/eclipse-duke.webp?v=20261007-ipad1",[394,524,442,505],[489,1044,472,501],[524,2552,452,413]],
"ember-witch":["assets/battle-ipad-v1/ember-witch.webp?v=20261007-ipad1",[1362,4,422,512],[1185,524,417,505],[1044,1043,424,412]],
"mirror-countess":["assets/battle-ipad-v1/mirror-countess.webp?v=20261007-ipad1",[487,4,369,511],[425,524,421,510],[4,3021,471,401]],
"hourglass-wanderer":["assets/battle-ipad-v1/hourglass-wanderer.webp?v=20261007-ipad1",[4,1042,362,509],[410,524,410,509],[417,2584,390,431]],
"coral-captain":["assets/battle-ipad-v1/coral-captain.webp?v=20261007-ipad1",[829,4,440,507],[467,4,354,512],[4,2008,450,357]],
"astral-conductor":["assets/battle-ipad-v1/astral-conductor.webp?v=20261007-ipad1",[4,4,486,512],[445,2062,440,456],[524,2544,452,407]],
"thunder-lancer":["assets/battle-ipad-v1/thunder-lancer.webp?v=20261007-ipad1",[1458,4,447,512],[429,524,463,498],[900,524,467,496]],
"spade-prince":["assets/battle-ipad-v1/spade-prince.webp?v=20261007-ipad1",[447,524,430,512],[4,2578,448,457],[460,2578,404,396]],
"glass-butterfly":["assets/battle-ipad-v1/glass-butterfly.webp?v=20261007-ipad1",[4,4,460,512],[4,1044,501,485],[524,1537,459,412]],
"moonbell-fox":["assets/battle-ipad-v1/moonbell-fox.webp?v=20261007-ipad1",[459,524,446,512],[407,1564,384,506],[524,2590,429,420]],
"lava-drake":["assets/battle-ipad-v1/lava-drake.webp?v=20261007-ipad1",[426,1044,414,476],[439,524,479,494],[398,1999,448,428]],
"mist-stag":["assets/battle-ipad-v1/mist-stag.webp?v=20261007-ipad1",[434,522,401,483],[4,4,476,510],[524,1461,498,373]],
"abyss-angler":["assets/battle-ipad-v1/abyss-angler.webp?v=20261007-ipad1",[4,1381,426,387],[508,4,511,463],[438,1381,475,381]],
"amethyst-spider":["assets/battle-ipad-v1/amethyst-spider.webp?v=20261007-ipad1",[454,471,492,450],[509,4,472,454],[524,2237,490,369]],
"storm-griffin":["assets/battle-ipad-v1/storm-griffin.webp?v=20261007-ipad1",[4,992,464,455],[4,513,512,471],[4,2266,476,384]],
"obsidian-kirin":["assets/battle-ipad-v1/obsidian-kirin.webp?v=20261007-ipad1",[4,1029,408,472],[4,524,503,497],[446,1925,492,360]],
"frost-leopard":["assets/battle-ipad-v1/frost-leopard.webp?v=20261007-ipad1",[488,4,489,444],[961,949,492,421],[464,1380,512,331]],
"vine-mantis":["assets/battle-ipad-v1/vine-mantis.webp?v=20261007-ipad1",[445,1038,443,494],[458,524,422,503],[524,2465,464,362]],
"sandstone-tortoise":["assets/battle-ipad-v1/sandstone-tortoise.webp?v=20261007-ipad1",[4,511,506,452],[524,4,512,480],[518,511,505,448]],
"nightmare-unicorn":["assets/battle-ipad-v1/nightmare-unicorn.webp?v=20261007-ipad1",[524,524,425,454],[848,4,512,505],[4,1017,512,356]],
"pumpkin-lantern":["assets/battle-ipad-v1/pumpkin-lantern.webp?v=20261007-ipad1",[502,1040,447,491],[4,1040,490,493],[524,1541,441,423]],
"pearl-shell":["assets/battle-ipad-v1/pearl-shell.webp?v=20261007-ipad1",[4,511,512,480],[512,4,501,480],[474,2440,469,401]],
"clockwork-teapot":["assets/battle-ipad-v1/clockwork-teapot.webp?v=20261007-ipad1",[484,4,452,499],[463,518,468,489],[524,2489,377,434]],
"mushroom-monarch":["assets/battle-ipad-v1/mushroom-monarch.webp?v=20261007-ipad1",[4,989,431,472],[4,1469,442,462],[489,1939,424,415]],
"haunted-musicbox":["assets/battle-ipad-v1/haunted-musicbox.webp?v=20261007-ipad1",[4,993,352,462],[704,501,408,474],[932,1463,316,393]],
"sugar-devil":["assets/battle-ipad-v1/sugar-devil.webp?v=20261007-ipad1",[1205,4,458,468],[4,4,433,485],[823,972,440,376]],
"thunder-cloud":["assets/battle-ipad-v1/thunder-cloud.webp?v=20261007-ipad1",[797,481,412,430],[4,4,435,469],[524,1369,356,384]],
"ink-book-spirit":["assets/battle-ipad-v1/ink-book-spirit.webp?v=20261007-ipad1",[4,1435,425,432],[4,968,434,459],[4,2303,367,364]],
"coin-mimic":["assets/battle-ipad-v1/coin-mimic.webp?v=20261007-ipad1",[4,452,416,398],[4,4,453,440],[849,858,418,334]],
"crystal-gargoyle":["assets/battle-ipad-v1/crystal-gargoyle.webp?v=20261007-ipad1",[437,4,430,472],[4,4,425,476],[4,2331,399,381]],
"mistblade-wolf":["assets/battle-ipad-v1/mistblade-wolf.webp?v=20261007-ipad1",[339,524,292,512],[4,524,327,512],[524,1560,398,376]],
"crimson-moth-lady":["assets/battle-ipad-v1/crimson-moth-lady.webp?v=20261007-ipad1",[394,524,345,512],[4,4,490,512],[524,1555,512,377]],
"lesson-01-pai":["assets/hanzi-envoys-v1/lesson-01-pai/battle.webp?v=20261007-ipad1",[4,4,226,343],[632,361,266,349],[4,361,252,330]],
"lesson-02-fen":["assets/hanzi-envoys-v1/lesson-02-fen/battle.webp?v=20261007-ipad1",[4,4,245,343],[690,358,321,346],[4,358,267,305]],
"lesson-03-hai":["assets/hanzi-envoys-v1/lesson-03-hai/battle.webp?v=20261007-ipad1",[4,4,220,327],[740,339,218,324],[4,339,267,299]],
"lesson-04-wa":["assets/hanzi-envoys-v1/lesson-04-wa/battle.webp?v=20261007-ipad1",[4,4,336,263],[822,348,317,336],[4,348,311,295]],
"lesson-05-wang":["assets/hanzi-envoys-v1/lesson-05-wang/battle.webp?v=20261007-ipad1",[4,4,249,343],[720,359,277,330],[4,359,286,335]],
"lesson-06-hua":["assets/hanzi-envoys-v1/lesson-06-hua/battle.webp?v=20261007-ipad1",[4,4,258,337],[724,355,329,333],[4,355,274,325]],
"otter":["assets/companion-motion-v1/otter/battle.webp?v=20261007-ipad1",[3,3,218,304],[651,318,250,309],[3,318,278,300]],
"hedgehog":["assets/companion-motion-v1/hedgehog/battle.webp?v=20261007-ipad1",[3,3,226,289],[651,302,243,287],[3,302,245,282]],
"squirrel":["assets/companion-motion-v1/squirrel/battle.webp?v=20261007-ipad1",[3,3,221,305],[651,326,271,317],[3,326,227,293]],
"red-panda":["assets/companion-motion-v1/red-panda/battle.webp?v=20261007-ipad1",[3,3,210,292],[651,301,248,285],[3,301,221,281]],
"puppy":["assets/companion-motion-v1/puppy/battle.webp?v=20261007-ipad1",[3,3,229,315],[597,327,252,318],[3,327,259,305]],
"deer":["assets/companion-motion-v1/deer/battle.webp?v=20261007-ipad1",[3,3,196,314],[615,327,213,318],[3,327,184,309]],
"seal":["assets/companion-motion-v1/seal/battle.webp?v=20261007-ipad1",[3,3,250,315],[651,326,273,316],[3,326,249,316]],
"hamster":["assets/companion-motion-v1/hamster/battle.webp?v=20261007-ipad1",[3,3,264,302],[647,327,284,318],[3,327,260,292]],
"alpaca":["assets/companion-motion-v1/alpaca/battle.webp?v=20261007-ipad1",[3,3,205,310],[593,327,237,318],[3,327,248,296]],
"raccoon":["assets/companion-motion-v1/raccoon/battle.webp?v=20261007-ipad1",[3,3,246,318],[629,327,268,313],[3,327,274,307]],
"rune-mage":["assets/companion-motion-v1/rune-mage/battle.webp?v=20261007-ipad1",[3,3,206,298],[651,313,246,304],[3,313,198,292]],
"sky-cartographer":["assets/companion-motion-v1/sky-cartographer/battle.webp?v=20261007-ipad1",[3,3,187,296],[651,309,210,300],[3,309,204,286]],
"clockwork-maker":["assets/companion-motion-v1/clockwork-maker/battle.webp?v=20261007-ipad1",[3,3,174,314],[601,327,212,318],[3,327,179,309]],
"bread-baker":["assets/companion-motion-v1/bread-baker/battle.webp?v=20261007-ipad1",[3,3,172,305],[651,316,284,296],[3,316,219,294]],
"cedar-ranger":["assets/companion-motion-v1/cedar-ranger/battle.webp?v=20261007-ipad1",[3,3,186,287],[651,298,211,289],[3,298,191,266]],
"dawn-samurai":["assets/companion-motion-v1/dawn-samurai/battle.webp?v=20261007-ipad1",[3,3,182,306],[651,320,197,309],[3,320,230,309]],
"festival-drummer":["assets/companion-motion-v1/festival-drummer/battle.webp?v=20261007-ipad1",[3,3,242,306],[605,327,202,318],[3,327,224,299]],
"river-angler":["assets/companion-motion-v1/river-angler/battle.webp?v=20261007-ipad1",[3,3,171,279],[651,288,231,275],[3,288,190,275]],
"amber-detective":["assets/companion-motion-v1/amber-detective/battle.webp?v=20261007-ipad1",[3,3,200,306],[651,323,221,314],[3,323,209,291]],
"snow-rescuer":["assets/companion-motion-v1/snow-rescuer/battle.webp?v=20261007-ipad1",[3,3,177,267],[651,278,234,269],[3,278,171,265]],
"bell-fairy":["assets/companion-motion-v1/bell-fairy/battle.webp?v=20261007-ipad1",[3,3,221,314],[599,327,258,316],[3,327,170,317]],
"iris-rain-fairy":["assets/companion-motion-v1/iris-rain-fairy/battle.webp?v=20261007-ipad1",[3,3,223,267],[651,292,180,283],[3,292,232,262]],
"cloud-courier":["assets/companion-motion-v1/cloud-courier/battle.webp?v=20261007-ipad1",[3,3,227,309],[651,319,239,310],[3,319,208,284]],
"lotus-dancer":["assets/companion-motion-v1/lotus-dancer/battle.webp?v=20261007-ipad1",[3,3,230,314],[613,327,256,318],[3,327,226,304]],
"camellia-courier":["assets/companion-motion-v1/camellia-courier/battle.webp?v=20261007-ipad1",[3,3,227,276],[651,288,272,279],[3,288,211,274]],
"sapphire-oracle":["assets/companion-motion-v1/sapphire-oracle/battle.webp?v=20261007-ipad1",[3,3,251,297],[651,323,300,314],[3,323,228,298]],
"coral-diver":["assets/companion-motion-v1/coral-diver/battle.webp?v=20261007-ipad1",[3,3,227,304],[647,327,222,318],[3,327,246,301]],
"orange-tinker":["assets/companion-motion-v1/orange-tinker/battle.webp?v=20261007-ipad1",[3,3,199,311],[629,327,240,318],[3,327,227,311]],
"maple-archer":["assets/companion-motion-v1/maple-archer/battle.webp?v=20261007-ipad1",[3,3,204,314],[597,327,206,316],[3,327,211,306]],
"pearl-patissier":["assets/companion-motion-v1/pearl-patissier/battle.webp?v=20261007-ipad1",[3,3,223,305],[607,327,262,317],[3,327,223,300]]
};
const art=new Map();
const site='https://j822925.github.io/zhuyin-game-new/';
function poses(id,hd){
 const key=Object.hasOwn(frames,id)?id:'rabbit';
 const cacheKey=key+(hd?'/stage':'');
 if(art.has(cacheKey))return art.get(cacheKey);
 // Retain only three small poses per character, never the full battle atlas.
 const [url,...boxes]=frames[key];
 const load=new Promise((resolve,reject)=>{
  const img=new Image();
  img.onload=()=>resolve(boxes.map(([x,y,w,h])=>{
   const c=document.createElement('canvas');const side=hd?Math.min(400,Math.max(176,w,h)):116;
   c.width=c.height=side;
   const g=c.getContext('2d'),s=(side-4)/Math.max(w,h);
   g.imageSmoothingQuality='high';
   g.drawImage(img,x,y,w,h,(side-w*s)/2,side-2-h*s,w*s,h*s);
   return c;
  }));
  img.onerror=()=>{art.delete(cacheKey);reject(Error('actor'));};
  img.src=new URL(url,location.hostname==='zhuyin-api.j822925.workers.dev'?site:new URL('.',import.meta.url));
 });
 if(art.size>=40)art.delete(art.keys().next().value);
 art.set(cacheKey,load);return load;
}
export function actorFigure(actor,pose='idle',size=46){
 const c=document.createElement('canvas');
 c.width=c.height=size>=100?400:116;c.className='class-actor '+pose;
 c.style.width=c.style.height=size+'px';c.style.verticalAlign='middle';c.setAttribute('aria-hidden','true');
 const ctx=c.getContext('2d');
 poses(actor?.avatar,size>=100).then(set=>{
  ctx.drawImage(set[pose==='win'?1:pose==='lose'?2:0],0,0,c.width,c.height);
  c.dataset.loaded='true';
 }).catch(()=>{ctx.font=c.width*.62+'px system-ui';ctx.fillText('⭐',c.width*.1,c.width*.75);});
 return c;
}
export function actorLabel(seat,actor){
 return String(seat).slice(-2)+' 號'+(actor?.nickname?' '+actor.nickname:'');
}
export async function ownActor(identity,cid){
 const r=await fetch('https://zhuyin-api.j822925.workers.dev/clock/player?class='+encodeURIComponent(cid),{
  method:'POST',cache:'no-store',headers:{Authorization:'Bearer '+identity.token,'Content-Type':'application/json'},body:'{}'
 });
 if(!r.ok)return null;
 return (await r.json()).player;
}
// Count down locally from a single server snapshot. Never trust an iPad clock for grading.
export function countdown(node,onSecond){
 let timer,round='',last,stopAt=0;
 function tick(){
  const n=Math.max(0,Math.ceil((stopAt-performance.now())/1000));
  if(last!==n){
   last=n;node.textContent=n?Math.floor(n/60)+':'+String(n%60).padStart(2,'0'):'時間到';
   node.classList.toggle('urgent',n<=5);onSecond?.(n);
  }
  if(n)timer=setTimeout(tick,Math.max(30,stopAt-performance.now()-(n-1)*1000+8));
 }
 return state=>{
  clearTimeout(timer);
  node.hidden=!state?.deadline||state.final;
  if(node.hidden){round='';return;}
  const until=performance.now()+Math.max(0,state.deadline-state.serverNow);
  if(round!==state.round){round=state.round;last=null;stopAt=until;}
  else stopAt=Math.min(stopAt,until);
  if(state.closed)stopAt=performance.now();
  tick();
 };
}

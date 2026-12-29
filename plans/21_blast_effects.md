# Plan 21 — BioBomb, Push and the looks of carried boosts

> **Created:** 2026-12-29
> **Parent:** [Boosts](05_boosts.md)
> **Status:** All looks and sounds approved by the owner and in the game, 2026-12-29 21:56 +03:00. Not published, goes into 3.0.0
> **Outbound:** None yet, see [plan 20](20_interface_light.md).

[OWNER] 2026-12-29 17:57 +03:00. «Идея для импрувмента: взрыв БиоБомбы должен чуть-чуть трясти экран и иметь красивые VFX шейдеры взрыва биобомбы, ударной волны, коротая далеко визуально на всё поле почти разлетается. Похожим образом делаем эффект толчка, но там делаем упор на визуальный эффект сильной ударной волны с визуальным искривлением пространства при её распространении. И радиус Толчка нужно сделать больше, чем у биобомбы, так как у Толчка это главный эффект» <!-- attribution-ok: current chat, 2026-12-29 -->

[OWNER] 18:03. «И немножко не хватает визуальных эффектов для всех носимых колонией бустов. Красиво смотрится щит, берсерк. Нужно бы придумать какие-то простенькие эффекты для других бустов. Макетируем, обсуждаем. Покажешь мне идеи» <!-- attribution-ok: current chat, 2026-12-29 -->

[OWNER] 18:41. «Поднятие толчка и биобомбы не должны показывать бусты внизу слева на панели действующих бустов» <!-- attribution-ok: current chat, 2026-12-29 -->

[OWNER] 18:54. «Биобомба и толчок очень красивые, но толчку нужно сделать резче эффект толчка и дальше распространять ударную волну, тоже как у биобомбы почти на весь экран, и в момент толчка можно тоже с экраном что-то сделать, не трести, как при взрыве, а например сделать приближение, или отдаление, изменение угла камеры, какой-то гравитационный эффект легкий искажения всего пространства» <!-- attribution-ok: current chat, 2026-12-29 -->

**Goal.** A blast is an event that the whole field feels. A colony shows which boosts it carries.

## Blasts

- [x] web/blast.js passes the finished frame once more through one shader while a blast lasts, 1.8 s for the bomb and 1.7 s for the Push. Outside a blast it costs nothing.
- [x] BioBomb. Torn fire within the deadly 120 units, green mist, spores, a warm front that crosses almost the whole field, a jolt of six units that is gone in half a second.
- [x] Push. Three waves of glass with a steep face cross almost the whole field, a light from the upper left shows their shape.
- [x] The Push does not shake the camera. Within a second the view lunges at the source, leans and swings back, while a lens as large as the field draws all space inwards and lets go.
- [x] Viruses slide with the front for a quarter of a second. The rules still move them at once.
- [x] Reduced motion and browsers without WebGL 2 keep the plain rings.
- [x] Instant pickups take no place on the panel of carried boosts.
- [x] `node design/blasts/record.mjs` films both blasts from real matches at 60 fps.

[Checks](../testcases/reports/2026-12-29_blast.md).

## Carried boosts

- [x] Two ideas each for Rush, Reserve, Fertility, Budding and Biophobia on the real sprites and movement, `node design/auras/build.mjs`. The shield and Berserk stay as they are.
- [x] Chosen and in the game: Autophagy A, Stimulator B, Biophobia B with smaller arrows. web/auras.js.
- [ ] Caffeine. B with quieter flying sparks. B1 is in the game until the owner picks one of four.
- [ ] Budding. The owner likes A and B and wants more ideas. B is in the game, C to F are on the page, F joins A and B.

[OWNER] 18:57–19:02. «Биофобия B» · «Почкование - еще подумать эффекты. Пока предварительно B» · «Стимулятор B, но мерцать мягче, плавнее, более эротично» · «Аутофагия А» · «Кофеин B, но может чуть-чуть менее интенсивными делать эффекты кофеина, может чуть изменить вид, чтобы это искорки летели. Попробовать вариации на тему B» · «Хотя почкование и А тоже прикольно, нравится. Но давай еще подумаем варианты» · «У биофобии можно эти шеврончики вокруг вирусов чуть-чуть меньше размером» <!-- attribution-ok: current chat, 2026-12-29 -->

[OWNER] 19:09. «А почему на твоих видео не видно воздействия биобомбы и толчка на вирусы? Биобомба должна убивать попавших в эпицентр, толкать их и ударной волной немного толкать. А толчок должен очень сильно разбрасывать вирусы по карте своим толчком» <!-- attribution-ok: current chat, 2026-12-29 -->

[OWNER] 19:11. «Почкование нравится C, давай его два варианта проработаем, остальные убираем. Это как одна из фаз деления клеток, когда ядро уже разбежалось на две части. Старый кофеин был лучше. Его возвращаем,и от него эксперементируем два еще варианта» <!-- attribution-ok: current chat, 2026-12-29 -->

[OWNER] 19:14. «Биобомбе нужно синтезировать звук взрыва высокотехнологичного. Предложишь вкрианты на отслушивание. Толчку нужно синтезировать звук сильного импульса электронного, типа фантастической бластерной винтовки, или гаус пушки, резкий гулкий импульс-толчок с долгим пост-эхо эффектом раската ударной волны. Предложишь варианты.» <!-- attribution-ok: current chat, 2026-12-29 -->

[OWNER] 19:23. «Биобомба должна убивать до 75% вирусов попавших в эпицентр взрыва и этот процент по радиусу распространения взрыва до края фронта падает линейно до 25%, дальше фронта вирусы не гибнут, но их чуть-чуть толкает распространяющейся ударной волной» <!-- attribution-ok: current chat, 2026-12-29 19:23 +03:00 -->

[OWNER] 19:27. «ИИ должен знать эти характеристики взрыва биобомбы, и радиуса толчка, чтобы планировать их в стратегии, тактике, операции. Сильные ИИ планируют лучше (Гройсмейстеры - прекрасно предвидят действие биобомбы и толчка), слабые ИИ хуже планируют эти тактики и стратегии» <!-- attribution-ok: current chat, 2026-12-29 19:27 +03:00 -->

[OWNER] 19:34. «И поднятию бустов тоже нужно будет звуковые эффекты придумать. Синтезируешь, даш послушать. Уже, например, есть идея для Берсерка - это должен быть рык животного злого. Иммунитет - звук металлического щита, словно армия щиты подняла и так далее» <!-- attribution-ok: current chat, 2026-12-29 19:34 +03:00 -->

- [x] The running front throws enemies, they fly over others, bounce off the rim and land. The Push throws up to 440 units, the wave of the bomb up to 190. The bomb kills every exposed enemy within 70 units, 120 and a third of them before. Numbers in web/boostrules.js, flight in explode(), rollBlasts() and glide() of web/match.js. Texts in 15 languages and README.
- [x] The bomb kills by distance, 75% in the centre, evenly down to 25% at the edge of its cloud at 120 units, nobody beyond. Its wave throws up to 120 units instead of 190. bombKills() in web/boostrules.js, texts in 15 languages and README. This replaces the core of 70 units.
- [x] The computer players count the real toll of a bomb and of a Push, step out of a bomb a rival is about to take, and imagine blasts in the hands of rivals. The new art `blast` in web/skills.js grows from 3% to 100%. [Checks](../testcases/reports/2026-12-29_bomb.md).
- [x] design/blasts/find.mjs looks through real matches for telling blasts, record.mjs films them as they happened, the whole field and a close view.
- [x] Caffeine. The first sparks are back in the game and on the page, B1 and B2 are variations of them.
- [x] Budding. C1 with two nuclei at the poles is in the game until the owner picks C1 or C2, everything else has left the page except the first C for comparison.
- [x] design/sounds/ holds the workshop kit.js, 31 recipes and the listening page dist/instagram/sounds/. Five for the bomb, five for the Push, three for each carried boost.
[OWNER] 2026-12-29 20:09. «По взрыву 1 и 5 неплохо, только в 5 колокола не нужны были в конце. Правим 5, и пробуем ещё варианты» <!-- attribution-ok: current chat, 2026-12-29 20:09 +03:00 -->

- [x] The bomb keeps 1 and 5, 5 lost the ringing shards. 6 to 9 are new and grow from these two. 2 to 4 left the page, their recipes are in commit f9867c4.
[OWNER] 2026-12-29 20:10. «Толчки все нравятся, но убери у них множественные переотражения звука в хвостах. И я их переслушаю без этих переотражений» <!-- attribution-ok: current chat, 2026-12-29 20:10 +03:00 -->

- [x] The five Pushes keep their blow, their tails are one even roll without repeated echoes.
[OWNER] 2026-12-29 20:11. «Берсерк 1, но мягче, ниже, переделать» <!-- attribution-ok: current chat, 2026-12-29 20:11 +03:00 -->

- [x] Berserk. 4, 5 and 6 rebuild the first roar, each lower and softer than the one before. 1 stays for comparison, 2 and 3 left the page.
[OWNER] 2026-12-29 20:12. «Иммунитет все плохо» <!-- attribution-ok: current chat, 2026-12-29 20:12 +03:00 -->

- [x] Immunity. All three left, they rang like bells. 4 to 7 are built anew from clank(), short noisy rims, wood and ground.
[OWNER] 2026-12-29 20:13. «Кофеин 2 и 3 что-то интересное имеют, но все плохо. Переделываем» · «Аутофагия все плохо» <!-- attribution-ok: current chat, 2026-12-29 20:13 +03:00 -->

- [x] Caffeine 4 to 7 grow from the turbine of 2 and the current of 3, without tunes. Autophagy 4 to 7 are new, deep and organic. [AI] The taste so far: low, dense, grown-up sounds, one even tail. No bells, no repeated echoes, no toy notes, no cartoon noises.
[OWNER] 2026-12-29 20:14. «Почкование 3, но нужно мягче, красивее, переделываем» · «Биофобия 2 что-то интересное имеет, но нужно мягче, страшнее, переделываем» <!-- attribution-ok: current chat, 2026-12-29 20:14 +03:00 -->

- [x] Budding 4 to 6 grow from the doubling bubbles, Biophobia 4 to 7 from the rubbing chord. Loudness is now matched above 220 Hz, as a tablet plays it.
[OWNER] 2026-12-29 20:16. «Стимулятор 2 и 3 что-то имеют интересное, но в 2 не нужно было в конце ноты делать, а 3 нужно мягче, нежнее» <!-- attribution-ok: current chat, 2026-12-29 20:16 +03:00 -->

- [x] Stimulator 4 and 5 keep only the hearts of 2, 6 and 7 let the bloom of 3 swell without plucking.
[OWNER] 2026-12-29 20:16. «Анимация почкования C1, но пусть ядра разделяются как в C» · «Кофеин анимацию берем B» <!-- attribution-ok: current chat, 2026-12-29 20:16 +03:00 -->

- [x] Both looks are in the game. The nucleus of C1 parts and closes with the timing of C, 40 directions and 16 stages in one prepared sheet for each colour.
[OWNER] 2026-12-29 20:19. «Радиус порожения биобомбы увеличить на 50%, и радиус действия толчка на 50% увеличить» · «Хотя нет, у толчка делаем больше не 50, на 20%» <!-- attribution-ok: current chat, 2026-12-29 20:19 +03:00 -->

- [x] The bomb kills within 180 units instead of 120, its cloud grows with it. The Push reaches 792 units instead of 660, the AI counts its rivals within 312 instead of 260.
[OWNER] 2026-12-29 20:22. «Взрыв 5 более-менее, но все они у тебя какие-то "бластерные", попробуй реализма взрыва сделать» <!-- attribution-ok: current chat, 2026-12-29 20:22 +03:00 -->

- [x] Bombs 10 to 13 have no oscillator at all. A pressure leap after Friedlander, boiling noise in three bands that die at their own pace, overload, dust. Sources: [the Designing Sound patch of Farnell](https://mitp-content-server.mit.edu/books/content/sectbyfn/books_pres_0/8375/designing_sound.zip/practical31.html), [rumble, air and dust](https://pdf.arxiv.org/pdf/2503.08806), [blast wave](https://www.wikipedia.org/wiki/Blastwave), read as search summaries. 5 stays for comparison, 1 and 6 to 9 left the page.
[OWNER] 2026-12-29 20:37. «Взрыв 11 нравится, но там вначале есть какое-то двоение звука взрыва. Если можно - сделать попробовать один» <!-- attribution-ok: current chat, 2026-12-29 20:37 +03:00 -->

- [x] Bomb 11 strikes once, 14 is the same with a heavier strike and less flame. The others are in commit afa6d83.
[OWNER] 2026-12-29 20:38. «Для толчка берем все 5, выбирается случайным образом. Все очень красивые» · 20:39. «Берсерк 6 берём» <!-- attribution-ok: current chat, 2026-12-29 20:38 and 20:39 +03:00 -->

- [x] web/sounds.js plays the pickups. The Push draws one of its approved sounds by chance, never the same twice in a row, Berserk has 6, the bomb 11 until the owner confirms it. `node design/sounds/build.mjs --game` renders the chosen recipes into web/sounds/, the offline build packs them. The place on the field moves the sound a little to the left or right, the sound switch silences it.
[OWNER] 2026-12-29 20:40. «Иммунитет 4 и 7 что-то интересное имеют. Пробуем еще» <!-- attribution-ok: current chat, 2026-12-29 20:40 +03:00 -->

- [x] Immunity 8 to 11 join the ranks of 4 with the weight and the scrape of 7. 5 and 6 left the page.
[OWNER] 2026-12-29 20:41. «Кофеин я бы все послушал еще раз без посторонних пшиков, стуков, выстрелов» <!-- attribution-ok: current chat, 2026-12-29 20:41 +03:00 -->

- [x] Caffeine 4 to 7 keep only the rotor and the hum. Heart beats, arcs, hisses and discharges are gone.
[OWNER] 2026-12-29 20:42. «Аутофагия 5 нравится, но вначале нужно мягче стук, глубже» <!-- attribution-ok: current chat, 2026-12-29 20:42 +03:00 -->

- [x] Autophagy 5 opens with one deep dull beat, 8 hardly beats at all. 4, 6 and 7 left the page.
[OWNER] 2026-12-29 20:43. «Стимулятор 6, и нужно мягкое на фоне сердцебиение глубокое басовое делать» <!-- attribution-ok: current chat, 2026-12-29 20:43 +03:00 -->

- [x] Stimulator 6 has a deep soft heart under the bloom, 8 is slower with a clearer heart. 4, 5 and 7 left the page.
[OWNER] 2026-12-29 20:44. «Почкование 4 что-то интересное имеет, но плохо все. Пробуем еще, что-то типа звуки лопания пузыриков, как умножение на 2 на 4 на 8» <!-- attribution-ok: current chat, 2026-12-29 20:44 +03:00 -->

- [x] Budding 7 to 10 burst bubbles, one, two, four, eight. 4 stays for comparison, 5 and 6 left the page.
[OWNER] 2026-12-29 20:45. «Биофобия все плохо, нужно что-то пульсирующее» <!-- attribution-ok: current chat, 2026-12-29 20:45 +03:00 -->

- [x] Biophobia 8 to 11 pulse, a dark chord breathes outwards in waves. 4 to 7 left the page.
[OWNER] 2026-12-29 20:46. «Взрывом нужно сильнее трясти экран» <!-- attribution-ok: current chat, 2026-12-29 20:46 +03:00 -->

- [x] The bomb shakes the camera by 15 units instead of 6 and for half as long again.
[OWNER] 2026-12-29 21:10. «Взрыв и 11 и 14 получились с призвуком "бочки", некрасиво» <!-- attribution-ok: current chat, 2026-12-29 21:10 +03:00 -->

- [x] Bombs 15 to 17 strike with wide noise alone. A lone smooth pressure pulse is a bass drum. 11 is again the very first one for comparison, 14 left the page, the game plays 15 for now.
[OWNER] 2026-12-29 21:11. «Иммунитет все говно. Переизобретаем! Перестаем пробовать этот звук деревянного щита» <!-- attribution-ok: current chat, 2026-12-29 21:11 +03:00 -->

- [x] Immunity 12 to 15 are a new idea, a sphere of force that closes and an army of voices. Shields of metal and wood are closed for good.
[OWNER] 2026-12-29 21:12. «Попробуй для кофеина эти разгоны двигателей сильно быстрее делать, чтобы вначале был резкий фронт разгона» <!-- attribution-ok: current chat, 2026-12-29 21:12 +03:00 -->

- [x] Caffeine 8 to 11 leap to full speed within 0.13 to 0.22 seconds. 4 to 7 left the page.
[OWNER] 2026-12-29 21:12. «Аутофагия 5» <!-- attribution-ok: current chat, 2026-12-29 21:12 +03:00 -->

- [x] Autophagy 5 is in the game.
[OWNER] 2026-12-29 21:15. «Стимулятор 6, но сердца почти не слышно переделать сердце. И перезвоны музыки такие какие-то вибрирующие сильно, что аж хрипит динамик» · «Почкование 4 нравится, но там тоже чуть-чуть похрипывает динамик» · «Биофобия, звук 10, в конце есть два очень красивых звуов. Попробуй чисто из них сделать мелодии несколько вариантов» <!-- attribution-ok: current chat, 2026-12-29 21:15 +03:00 -->

- [x] Soft tones are never bent any more and lose what lies below 85 Hz. Stimulator 9 to 11 have an audible heart and single clean tones, Budding 4 is the same without the rattle, Biophobia 12 to 16 are melodies on the two last beats of 10.
[OWNER] 2026-12-29 21:40. «Берем 11 для биобомбы» <!-- attribution-ok: current chat, 2026-12-29 21:40 +03:00 -->

- [x] The bomb plays 11, the first fireball with its three charges. 15 to 17 left the page, their recipes are in commit 9cd030e.
[OWNER] 2026-12-29 21:41. «Для иммунитета берем 12, но пробуем быстрее начало, передний фронт» <!-- attribution-ok: current chat, 2026-12-29 21:41 +03:00 -->

- [x] Immunity 16, 17 and 18 are the dome of 12 that closes within 0.2, 0.11 and 0.05 seconds instead of 0.62. The game plays 16 until the owner decides. 13 to 15 left the page.
[OWNER] 2026-12-29 21:42. «Кофеина все форсажи испортил ты(» · «Для стимулятора 9» <!-- attribution-ok: current chat, 2026-12-29 21:42 +03:00 -->

- [x] Stimulator 9 is in the game. Caffeine 4 and 6 are back unchanged, 12 to 14 are the same engines with a shorter way up and nothing else. 8 to 11 left the page. [AI] Change only the part the owner names.
[OWNER] 2026-12-29 21:43. «Биофобия 10 ближе всего к тому, что хочу. Удали все кроме 10 и 12. Пробуй еще, нужно 4 пары этих страшных повторяющихся звуков парных» <!-- attribution-ok: current chat, 2026-12-29 21:43 +03:00 -->

- [x] Biophobia 17 to 20 play four pairs in the voice of 10. 10 and 12 stay unchanged, 13 to 16 left the page.
[OWNER] 2026-12-29 21:44. «Берсерк же утвердили? Чего ты не удаляешь лишние» <!-- attribution-ok: current chat, 2026-12-29 21:44 +03:00 -->

- [x] The listening page shows what is still open first and the approved sounds below, one variant each. Remove the others in the same change that approves one.
[OWNER] 2026-12-29 21:45. «Иммунитет 12 нравится, но чуть-чуть быстрее передний фронт» <!-- attribution-ok: current chat, 2026-12-29 21:45 +03:00 -->

- [x] Immunity 19 rises within 0.45 seconds instead of 0.62, 20 within 0.35, nothing else changed. The game plays 19. 16 to 18 left the page.
[OWNER] 2026-12-29 21:46. «Кофеин 13 берем» · «Стимулятор 9 добавь в конце еще пару стука сердца» <!-- attribution-ok: current chat, 2026-12-29 21:46 +03:00 -->

- [x] Caffeine 13 is in the game. Stimulator 9 ends with a fourth double beat.
[OWNER] 2026-12-29 21:56. «Биофобия 17» · «Иммунитет 19» · «Почкование можно чуть-чуть громче, а то отстаёт от других.» <!-- attribution-ok: current chat, 2026-12-29 21:56 +03:00 -->

- [x] All nine pickups have their approved sounds in the game. Budding is three decibels louder.
[OWNER] 2026-12-29 22:07. «У толчка звук 3 убираем, оставляем 4 утверждённых, которые каждый раз случайно выбираются» <!-- attribution-ok: current chat, 2026-12-29 22:07 +03:00 -->

- [x] The Push plays 1, 2, 4 or 5. 3 left the game and the page, its recipe is in commit 45d8a8b.

## Decisions made without the owner

[AI] The edge of the explosion is the edge of the burning cloud, because the owner's front has people beyond it who are only pushed. Each virus draws its own luck, so small groups can lose more or fewer than the share. [AI] C1 replaced the old Budding in the game before the choice, since the owner had dropped that one.

[AI] Own viruses and allies stand still in both blasts. A thrown virus cannot be touched until it lands. The shader is compiled at the briefing, so the first pickup causes no pause.

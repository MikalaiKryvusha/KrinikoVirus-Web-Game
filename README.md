<a id="english"></a>

![Krinik-O-Virus](design/cover.webp)

<h1 align="center">Krinik-O-Virus</h1>

<h3 align="center"><em>Command the swarm. Shape its destiny.</em></h3>

<p align="center">A real-time browser strategy game where 2–4 virus colonies compete for survival and growth. Guide your autonomous swarm with attraction flags, race rivals to growth sites and decide when to divide your forces.</p>

<p align="center">
  <a href="#english"><img src="design/en.svg" alt="English"></a>
  &nbsp;
  <a href="#russian"><img src="design/ru.svg" alt="Русский"></a>
</p>

<p align="center">
  <a href="https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/?lang=en"><img src="design/play-en.svg" width="460" alt="PLAY"></a>
</p>

<p align="center"><code>RTS</code> <code>Browser Game</code> <code>Swarm AI</code> <code>Multiplayer</code> <code>Simulation</code></p>

[Download 2.2.0 for offline play](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/download/v2.2.0/Krinik-O-Virus-2.2.0.html) · One HTML file with all ten tracks.

### Key features

| On the field | In a match |
|---|---|
| **Living swarms** · Each virus moves on its own. | **AI opponents** · Set intelligence and personality separately. |
| **Attraction flags** · Divide a swarm between two growth sites. | **Multiplayer** · Share a screen or invite friends by link. |
| **Nine optional boosts** · Race to collect them before they disappear. | **Seven modes** · Play alone or in teams under different victory rules. |

### In play

![Four colonies converge on zones A and B in Domination](design/swarm.gif)

*Domination. Four colonies race for two zones. Watch the rings fill as each team takes control.*

| [Main menu](design/gallery/menu-en.webp) | [Battlefield](design/gallery/field-en.webp) |
|---|---|
| ![Main menu and language selector](design/gallery/menu-en.webp) | ![A growing swarm around a flag](design/gallery/field-en.webp) |
| **[Boost guide](design/gallery/boosts-en.webp)** | **[Match setup](design/gallery/setup-en.webp)** |
| ![Pick an icon to read its effect](design/gallery/boosts-en.webp) | ![Teams and AI settings for four colonies](design/gallery/setup-en.webp) |
| **[Domination](design/gallery/domination-en.webp)** | **[Capture the Flag](design/gallery/ctf-en.webp)** |
| ![Two teams hold a zone each and earn one point per second](design/gallery/domination-en.webp) | ![A virus carries the glowing white flag through a crowd](design/gallery/ctf-en.webp) |
| **[Hunt · Colony 2 has the Queen](design/gallery/hunt-before-en.webp)** | **[Hunt · Colony 1 takes over](design/gallery/hunt-after-en.webp)** |
| ![A golden halo marks the pink Queen](design/gallery/hunt-before-en.webp) | ![The turquoise Queen and the new Hunter's crown](design/gallery/hunt-after-en.webp) |

### How the swarm moves

Each flag pulls on every virus in your colony and influences its next random step. A flag near the colony can draw a thin stream of viruses away from the main group. Put it too far away and the entire swarm might stay put. You can have up to ten flags in play.

Viruses multiply near golden growth sites. You can see the flags and the golden markers even in a dense swarm. Each marker pulses for its last five seconds. With reduced motion, a bright outline appears around it. There may be several sites at once. Occasionally the last one fades before a new one appears. The longer your colony spends in open water, the more viruses it loses. When two unprotected enemies collide, both die. A tight column can break through a swarm at the cost of its leading ranks.

### Seven ways to win

- **Deathmatch.** Keep at least one allied colony alive and eliminate every rival team.
- **Harvest.** Score the most points before time runs out. Each birth and enemy kill earns one point.
- **Domination.** Hold a neutral zone, A or B, for five seconds and it becomes yours. A rival’s zone takes five seconds to turn neutral and five more to change hands. A ring in the colour of the attacking team fills around the zone. Your zone keeps paying after your viruses leave, until a rival takes it. One zone earns your team one point per second, both earn two. While rivals share a zone, it turns white, glows gold and pays nobody. With neither zone, your team loses one point every five seconds.
- **Capture the Flag.** A virus picks up the white flag on contact. Its team earns one point per second. The flag drops when the carrier dies. Teams without it lose one point every five seconds.
- **Hunt.** The large virus with a golden halo is the Queen. Her colony is the Hunter, marked with a crown on the scoreboard. Only the Hunter earns one point per enemy killed. Kill the Queen to take the role. The team with the most points wins.
- **Bloom.** Finish with the largest combined population.
- **Survival.** Start with 12 viruses. Set the longest uninterrupted run with 1–20 living viruses in a single colony.

For Harvest, Bloom, Hunt and Survival, choose 1 to 10 minutes in Match setup. The game remembers each choice separately. The default is 5 minutes. In online matches, the host sets the time. The other three modes have no time limit.

Timed matches end early when only one team remains. The selected scoring rule determines the winner.

In Hunt, the first virus to touch the [DNA helix in the centre](design/gallery/hunt-dna-en.webp) becomes the Queen. If you kill the Queen, a random nearby virus on your team inherits the mutation. If your team has no viruses close by, its nearest survivor becomes the Queen. If the killer’s team dies out, a surviving rival takes over. The Queen can starve only when she is alone in her colony. The DNA then drops onto the field, and any virus can pick it up. The swords count all kills. The star or crown shows how many points the colony has earned as Hunter. Allies add their points together.

In Domination and Capture the Flag, choose a target of 50 to 300 points in steps of 50. The default is 100. Allies share a score. The first team to reach the target wins. The last team on the field wins Capture the Flag at once. In Domination it still has to reach the target. If two teams reach it together or every virus dies before anyone reaches it, the match ends in a draw.

Open **How to play → Modes** for seven illustrated lessons. See how the Hunter role changes hands and how scoring changes when you hold both zones. The Capture the Flag lesson explains where to put your flag to intercept the carrier.

### Frame rate

Open **Settings → Frame rate**. **Auto** picks the closest match to the refresh rate the browser can deliver. Choose **30**, **60** or **120 FPS** to set your own target. If your browser allows local storage, the game remembers your choice. Players in a room can use different frame rates.

### Match results

In **Summary**, tap a player’s name to see how many viruses were born, how many died and when the colony reached its peak. Tap **Match timeline** to go straight to that moment.

In **Graphs**, drag across the chart to see the numbers at any second. Compare colonies or whole teams. Tap a name below the chart to hide or show its line. Tap the last visible line’s name to bring all the lines back.

In **Events**, tap a change of lead to see the team standings at that instant.

### Map boosts

Open **How to play → Boosts** and select an icon. Its description appears below the grid. Turn on **Boosts** in Match setup for any mode. The game remembers your choice. In an online match the host decides for everyone.

Place a flag near a glowing hexagon. The closest surviving virus within reach collects it. If viruses from different colonies tie for the closest spot, the boost stays on the field.

An unclaimed boost disappears after 18 seconds. The icon pulses for the last five seconds. With reduced motion, a bright rim appears instead.

- **Caffeine** makes your colony move 25% faster for 20 seconds.
- **Autophagy** protects your colony from hunger for 20 seconds. It gives no protection in combat.
- **Push** scatters enemy viruses across the whole field. Your colony and its allies stay in place.
- **Immunity** protects the colony from enemies for 20 seconds. Your viruses can still starve.
- **Berserk** lasts 20 seconds. Each virus has a 20% chance to survive its first enemy collision without Immunity. Extending Berserk adds time. A virus that has used its chance gets no second roll.
- **BioBomb** kills up to 75% of enemies at its centre, falling to 25% at the edge of the explosion. Immunity protects. The shock wave nudges the others away, including those with shields. It spares your colony and its allies.
- **Stimulant** increases the chance of a birth at a growth site by 25% for 20 seconds. Only the colony that collected it gets the bonus.
- **Budding** gives each virus in your colony a chance to split in two anywhere on the field for 20 seconds.
- **Biophobia** makes enemies recoil from your viruses for 20 seconds.

Each ring at the bottom left shows the time left for one boost. Each colony has its own row and ring colour. Push and BioBomb take effect immediately. Collect any of the seven timed boosts again to add 20 seconds. Different boosts work together.

### AI and multiplayer

Choose a mode, then set the colour and team of each colony. Assign each local player a separate device. A keyboard and mouse count as one device. You can also use a touchscreen or a gamepad.

To play on separate devices, launch the published game with **Play**. A local server creates invitations for the same computer.

Select **Guest → Invite** and share the link. Your friend chooses a device and joins. Once all guests have joined, press **Start game**.

Each player reads the rules and presses **START**. The match begins when every device has confirmed. Keep the host tab open. Each invitation is for one seat and the room expires after two hours.

Give every occupied seat to the AI to watch a match. If your colony dies, you can still win with an ally, or leave through the pause screen.

Choose one of seven intelligence levels and five personalities for each AI. Every level plays its options ahead in its head and picks the best outcome. A Goofball sees a couple of seconds, forgets about hunger and hopes to leave a fight unharmed. A Grandmaster sees twenty seconds, counts births, hunger, losses and boosts, and expects your answer. All other skills grow with the level in the same way, bit by bit. A Goofball takes a long time to react, a Grandmaster thinks about once a second. A Grandmaster leads the colony with up to four flags. The swarm stays on a growth site while a thin stream fetches a boost, and a weaker rival is caught from two sides. Trapped against a wall, it presses the swarm flat and slides out along the edge. It remembers when sites and boosts appeared and watches your flags. It cannot see when a growth site will disappear. Personality affects how much the AI will risk. Losses frighten a cautious colony and enrage a bold one. With three or four colonies on the field, the AI remembers who hurt it and strikes back.

### Controls and compatibility

Click or tap to plant a flag. Tap it again to remove it. You can drag a flag straight away. It attracts viruses as you move it. On a gamepad, move the cursor with the left stick and press **A** to plant or remove a flag. Press **Start** to pause.

Play in landscape on desktop, tablet or phone. Use the top-right button for fullscreen. Choose from 15 languages in the main menu or in Settings. The game remembers your choice. Open **Author** to check the game version and build number or visit the author's GitHub profile and the game repository.

### Soundtrack

[Glass Slide Skirmish](web/music/glass_slide_skirmish.mp3) plays in the menu. When the battle ends, the music fades into [Cold Logic of War](web/music/cold_logic_of_war.mp3) as the results appear.

The eight battle tracks are [Cold Iron Maneuver](web/music/cold_iron_maneuver.mp3), [Siege at Sector Four](web/music/siege_at_sector_four.mp3), [Vector of Conquest](web/music/vector_of_conquest.mp3), [Calculated Breach](web/music/calculated_breach.mp3), [Terminal Infiltration](web/music/terminal_infiltration.mp3), [Containment Protocol](web/music/containment_protocol.mp3), [Colony Under Glass](web/music/colony_under_glass.mp3) and [Pathogen Protocol](web/music/pathogen_protocol.mp3).

Open **Settings → Music**. Tap the note beside a track to start it. A small record slides in at the top left. Tap the note beside the playing track to pause it. Tap **ⓘ** for help. Battle tracks with more stars play more often. Tap the last lit star again to clear the rating and turn the track off. Give it a new rating to bring it back.

Tap the record to open the player. You can pause, skip or rate the track there. Swipe left on the record or the open player to hide it and keep listening. The player also hides after six seconds of inactivity. During a battle or on the results screen, press **M** to bring it back.

The game downloads the menu theme first and waits up to three seconds for it. If the track needs longer, you can start playing while it downloads. If you stay in the menu, the theme starts as soon as it is ready. The other nine tracks download one at a time in the background. The record appears when the music starts. If your browser blocks autoplay, tap the fullscreen button to start the music.

At the start of a battle the game picks a battle track that has finished downloading. If none is ready, you can start playing straight away. The music joins in when the first eligible track is ready. Clear all the stars from all eight battle tracks to play without battle music or the player.

### Development and offline play

[Run the game or build the offline HTML](tools/README.md#running-the-game) · [KUIPS screen map](design/README.md) · [KAIF workflow](KAIF_FRAMEWORK.md)

**Author** · [Mikalai Kryvusha · KOT KRINIK](https://github.com/MikalaiKryvusha) · [Game repository](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game)

---

<a id="russian"></a>

![Krinik-O-Virus](design/cover.webp)

<h1 align="center">Krinik-O-Virus</h1>

<h3 align="center"><em>Управляй роем. Определи его судьбу.</em></h3>

<p align="center">Браузерная стратегия в реальном времени, в которой от двух до четырёх колоний вирусов борются за выживание и развитие. Направляйте автономный рой флагами притяжения, опережайте соперников в борьбе за точки роста и решайте, когда разделить свои силы.</p>

<p align="center">
  <a href="#english"><img src="design/en.svg" alt="English"></a>
  &nbsp;
  <a href="#russian"><img src="design/ru.svg" alt="Русский"></a>
</p>

<p align="center">
  <a href="https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/?lang=ru"><img src="design/play-ru.svg" width="460" alt="ИГРАТЬ"></a>
</p>

<p align="center"><code>RTS</code> <code>Браузерная игра</code> <code>Роевой ИИ</code> <code>Мультиплеер</code> <code>Симуляция</code></p>

[Скачать 2.2.0 для игры без интернета](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/download/v2.2.0/Krinik-O-Virus-2.2.0.html) · Игра и все десять композиций в одном HTML-файле.

### Особенности игры

| На поле | В партии |
|---|---|
| **Живые рои** · Каждый вирус движется самостоятельно. | **Соперники с ИИ** · Интеллект и характер настраиваются отдельно. |
| **Флаги притяжения** · Разделите рой между двумя точками роста. | **Игра с друзьями** · Играйте за одним экраном или отправьте другу ссылку. |
| **Девять бустов** · Успейте подобрать их, пока они не исчезли. | **Семь режимов** · Играйте каждый за себя или командами. |

### Как выглядит игра

![Четыре колонии сражаются за точки A и B в режиме «Доминирование»](design/swarm.gif)

*«Доминирование». Четыре колонии борются за две точки. По мере захвата точки вокруг неё заполняется кольцо цвета команды.*

| [Главное меню](design/flow-map/screens/mobile.webp) | [Игровое поле](design/flow-map/screens/small.webp) |
|---|---|
| ![Главное меню и выбор языка](design/flow-map/screens/mobile.webp) | ![Две колонии и флаг](design/flow-map/screens/small.webp) |
| **[Справка о бустах](design/flow-map/screens/boostGuide.webp)** | **[Состав партии](design/flow-map/screens/squads.webp)** |
| ![Выбор значка открывает описание буста](design/flow-map/screens/boostGuide.webp) | ![Команды и настройки ИИ для четырёх колоний](design/flow-map/screens/squads.webp) |
| **[Доминирование](design/gallery/domination-ru.webp)** | **[Захват флага](design/gallery/ctf-ru.webp)** |
| ![Две команды удерживают по точке и получают по очку в секунду](design/gallery/domination-ru.webp) | ![Вирус несёт белый флаг с золотым ореолом сквозь рой](design/gallery/ctf-ru.webp) |
| **[«Охота» · Королева у второй колонии](design/gallery/hunt-before-ru.webp)** | **[«Охота» · Звание переходит к первой колонии](design/gallery/hunt-after-ru.webp)** |
| ![Золотой ореол вокруг розовой Королевы](design/gallery/hunt-before-ru.webp) | ![Бирюзовая Королева и корона у нового Охотника](design/gallery/hunt-after-ru.webp) |

### Как движется рой

Флаги притягивают каждый вирус вашей колонии и влияют на направление его следующего шага. Поставьте флаг неподалёку, и от роя может отделиться тонкая струйка вирусов. К далёкому флагу порой не плывёт никто. Одновременно на поле можно держать до десяти флагов.

Вирусы размножаются у золотых точек роста. Даже в густом рое видны и флаг, и сама точка. За пять секунд до исчезновения точка начинает плавно мерцать. При ограниченной анимации вокруг неё появляется светлая обводка. Порой на поле горят сразу несколько точек. Иногда последняя успевает погаснуть до появления новой. Вдали от них колония постепенно редеет. При столкновении двух вражеских вирусов без защиты погибают оба. Плотная колонна может пробить брешь в чужом рое ценой потери передних рядов.

### Семь способов победить

- **Смертельный матч.** Уничтожьте все вражеские колонии. Команда побеждает, если у неё осталась хотя бы одна живая колония.
- **Жатва.** Наберите больше очков, чем соперники. Команда получает по очку за каждого выращенного вируса и каждого убитого врага.
- **Доминирование.** Удерживайте ничью точку A или B пять секунд, и она станет вашей. Чужая точка за пять секунд становится ничьей и ещё за пять переходит к вам. Вокруг точки заполняется кольцо в цвет команды, которая её захватывает. Ваша точка приносит очки и после ухода вирусов, пока её не отвоюют. За одну точку команда получает очко в секунду, за обе — два. Когда на точке встречаются соперники, она белеет и пульсирует золотом. Пока идёт бой, эта точка никому не приносит очков. Команда без точек теряет по очку каждые пять секунд.
- **Захват флага.** Вирус поднимает белый флаг при касании. Пока он несёт флаг, его команда получает по очку в секунду. При гибели носителя флаг падает. Команды без флага теряют по очку каждые пять секунд.
- **Охота.** Крупный вирус с золотым ореолом — Королева. Её колония становится Охотником. У счёта этой колонии появляется корона. Только Охотник получает по очку за каждого убитого врага. Убейте Королеву, чтобы перехватить звание. Побеждает команда с наибольшим числом очков.
- **Расцвет.** К концу партии у вашей команды должно остаться больше вирусов, чем у соперников.
- **Выживание.** На старте у каждой колонии 12 вирусов. Задача — дольше всех удерживать численность от 1 до 20. Команде засчитывается лучший непрерывный отрезок одной из её колоний.

В «Жатве», «Расцвете», «Охоте» и «Выживании» на экране «Состав партии» выберите от 1 до 10 минут. По умолчанию партия длится 5 минут. Игра запомнит время для каждого режима отдельно. В сетевой игре время выбирает организатор. В остальных трёх режимах время не ограничено.

Если в игре осталась одна команда, партия на время заканчивается досрочно. Победителя определяют по правилам выбранного режима.

В «Охоте» Королевой становится первый вирус, который коснётся [спирали ДНК в центре поля](design/gallery/hunt-dna-ru.webp). Если вы убили Королеву, мутацию получит случайный вирус вашей команды рядом с местом боя. Если поблизости никого из команды нет, Королевой станет ближайший уцелевший вирус команды. Если команда убийцы вымерла, звание перейдёт к уцелевшему сопернику. От голода Королева может погибнуть, только когда осталась в колонии одна. Тогда ДНК остаётся на поле, и подобрать её может любой вирус. Мечи показывают все убийства, звезда или корона — очки за время Охоты. Очки союзников складываются.

В «Доминировании» и «Захвате флага» выберите, до скольких очков играть. Доступны значения от 50 до 300 с шагом 50. По умолчанию для победы нужно 100 очков. У союзников общий счёт. Побеждает команда, которая первой наберёт выбранное число очков. В «Захвате флага» последняя оставшаяся на поле команда побеждает сразу. В «Доминировании» ей нужно набрать оставшиеся очки. Если две команды достигли цели одновременно или все вирусы погибли до этого, партия заканчивается вничью.

Откройте **«Как играть» → «Режимы»**. У каждого из семи режимов свой урок. На рисунках видно, как звание Охотника переходит от одной колонии к другой и сколько очков приносят одна и две точки. В уроке «Захват флага» вы узнаете, куда поставить свой флаг, чтобы перехватить носителя.

### Частота кадров

Откройте **«Настройки» → «Частота кадров»**. В режиме **«Авто»** игра измеряет доступную в браузере частоту обновления экрана и выбирает ближайшее значение. Чтобы задать частоту вручную, выберите **30**, **60** или **120 FPS**. Если браузер разрешает сохранять настройки, игра запомнит ваш выбор. В сетевой партии каждый участник может установить свою частоту кадров.

### Итоги партии

На вкладке **«Итоги»** нажмите на имя игрока. В карточке колонии вы увидите, сколько вирусов родилось, сколько погибло и когда колония достигла наибольшей численности. Нажмите **«Ход партии»**, чтобы перейти к этому моменту на графике.

На вкладке **«Графики»** проведите пальцем по графику, чтобы посмотреть численность колоний в любую секунду партии. Нажмите **«Команды»**, чтобы сравнить численность команд. Касание имени под графиком скрывает линию, повторное касание возвращает её. Если на графике осталась одна линия, нажатие на её название вернёт остальные.

На вкладке **«События»** выберите смену лидера, чтобы увидеть результат каждой команды в этот момент.

### Бусты на карте

Откройте **«Как играть» → «Бусты»** и выберите значок. Под списком появится описание буста. Включите **«Бусты»** на экране «Состав партии». Переключатель доступен во всех режимах. Игра запомнит ваш выбор. В сетевой партии бусты включает организатор.

Поставьте флаг у светящегося шестиугольника. Буст подбирает уцелевший вирус, который подплыл ближе всех к центру значка. При равном расстоянии у двух ближайших соперников буст остаётся на поле.

Через 18 секунд несобранный буст исчезает. Последние пять секунд значок плавно мерцает. При ограниченной анимации у него появляется светлая обводка.

- **Кофеин**. На 20 секунд скорость движения колонии выше на 25 %.
- **Аутофагия** на 20 секунд защищает колонию от голода. В бою она не помогает.
- **Толчок** разбрасывает вирусы противника по всему полю. Ваша колония и союзники остаются на месте.
- **Иммунитет** на 20 секунд защищает колонию от врагов. От голода вирусы по-прежнему гибнут.
- **Берсерк** действует 20 секунд. У каждого вируса есть шанс 20 % пережить первое столкновение с врагом без «Иммунитета». Повторный подбор продлевает действие буста. Второго шанса у вируса, который уже пережил удар, не будет.
- **БиоБомба** убивает до 75% врагов в центре, к краю взрыва доля падает до 25%. Иммунитет защищает. Ударная волна слегка отталкивает остальных, в том числе под щитами. Свои и союзники в безопасности.
- **Стимулятор** на 20 секунд повышает вероятность рождения вируса у точек роста на 25 %. Буст действует на колонию, которая его подобрала.
- **Почкование**. В течение 20 секунд каждый вирус вашей колонии может разделиться надвое даже вдали от точек роста.
- **Биофобия**. На 20 секунд враги начинают отскакивать от вирусов вашей колонии.

В левом нижнем углу кольцо вокруг значка показывает, сколько времени осталось. У каждой колонии свой ряд значков и свой цвет колец. «Толчок» и «БиоБомба» срабатывают сразу. Для остальных семи бустов повторный подбор добавляет 20 секунд к оставшемуся времени. Несколько разных бустов действуют одновременно.

### ИИ и игра с друзьями

Выберите режим, затем задайте цвет и команду каждой колонии. Людям за одним экраном назначьте разные устройства управления. Можно выбрать клавиатуру с мышью, сенсорный экран или один из подключённых геймпадов.

Для игры на разных устройствах откройте опубликованную версию кнопкой **«Играть»**. Ссылка с локального сервера работает только на том компьютере, где он запущен.

Выберите «Гость», нажмите «Пригласить» и отправьте ссылку другу. Он выберет управление и присоединится. Когда все гости на месте, нажмите **«Начать игру»**.

Каждый игрок увидит правила и кнопку **«НАЧАТЬ»**. Время пойдёт, когда все нажмут её на своих устройствах. Вкладку организатора нужно оставить открытой. Каждая ссылка даёт одно место в партии. Комната действует два часа.

Можно отдать все занятые места ИИ и посмотреть бой. Если ваша колония погибла, можно дождаться победы союзника или выйти через паузу.

У каждого ИИ семь уровней интеллекта и пять характеров. Любой уровень мысленно проигрывает свои варианты вперёд и выбирает лучший исход. Глупышка видит на пару секунд, забывает о голоде и надеется выйти из драки целой. Гроссмейстер видит на двадцать секунд, считает рождения, голод, потери и действие бустов и учитывает ваш ответный ход. Остальные умения тоже растут понемногу, от уровня к уровню. Глупышка долго раздумывает и часто упускает удачный момент, Гроссмейстер принимает решение примерно раз в секунду. Колонию он ведёт несколькими флагами, до четырёх сразу. Рой держит точку роста, за бустом идёт тонкая струйка, слабого соперника Гроссмейстер берёт с двух сторон. Если рой прижали к стене, Гроссмейстер расплющивает рой о край поля и выскальзывает вдоль стены. Он следит за вашими флагами и запоминает, когда появлялись точки роста и бусты. Когда точка погаснет, он не знает. От характера зависит, насколько охотно ИИ рискует. Потери пугают осторожную колонию и злят смелую. В партии на троих и четверых ИИ помнит обидчика и мстит.

### Управление и устройства

Нажмите на поле мышью или коснитесь экрана, чтобы поставить флаг. Повторное нажатие снимает его. Флаг можно тянуть сразу. Вирусы потянутся за ним ещё до того, как вы отпустите его. На геймпаде левый стик управляет курсором, кнопка **A** ставит и снимает флаг, **Start** ставит игру на паузу.

Играйте на компьютере, планшете или телефоне в альбомной ориентации. Кнопка вверху справа разворачивает игру на весь экран. Выберите один из 15 языков в главном меню или в настройках. Игра запомнит ваш выбор. В разделе **«Автор»** можно посмотреть версию игры и номер сборки, перейти на страницу автора в GitHub и в репозиторий игры.

### Музыка

В меню звучит [Glass Slide Skirmish](web/music/glass_slide_skirmish.mp3). Когда на экране появляются результаты, боевая музыка плавно сменяется композицией [Cold Logic of War](web/music/cold_logic_of_war.mp3).

В бою звучит одна из восьми композиций — [Cold Iron Maneuver](web/music/cold_iron_maneuver.mp3), [Siege at Sector Four](web/music/siege_at_sector_four.mp3), [Vector of Conquest](web/music/vector_of_conquest.mp3), [Calculated Breach](web/music/calculated_breach.mp3), [Terminal Infiltration](web/music/terminal_infiltration.mp3), [Containment Protocol](web/music/containment_protocol.mp3), [Colony Under Glass](web/music/colony_under_glass.mp3) и [Pathogen Protocol](web/music/pathogen_protocol.mp3).

Откройте **«Настройки» → «Музыка»**. Коснитесь ноты, чтобы включить композицию. Слева вверху появится маленькая пластинка. Нота у звучащей композиции ставит её на паузу. Кнопка **ⓘ** открывает подсказку. Боевые композиции с высокой оценкой звучат чаще. Коснитесь последней подсвеченной звезды ещё раз. Все звёзды погаснут, и композиция отключится. Чтобы вернуть её, поставьте оценку.

Коснитесь пластинки, чтобы открыть плеер. В нём можно приостановить музыку, сменить композицию или поставить оценку. Смахните пластинку или раскрытый плеер влево. Музыка продолжит играть. Если шесть секунд не трогать плеер, он скроется сам. Во время боя и на экране результатов нажмите **M**, чтобы вернуть плеер.

Игра начинает загрузку с темы меню и ждёт её до трёх секунд. Если музыка ещё не готова, можно начать партию, пока файл загружается. Если вы остались в меню, музыка зазвучит сразу после загрузки. Остальные девять композиций загружаются в фоне по одной. Пластинка появится, когда зазвучит музыка. Если браузер запрещает автоматическое воспроизведение, коснитесь кнопки полного экрана.

В начале партии игра выбирает музыку из уже загруженных боевых композиций. Если ни одна ещё не готова, бой начнётся сразу, а музыка зазвучит, как только загрузится первая доступная композиция. Уберите все звёзды у восьми боевых композиций, чтобы играть без боевой музыки и плеера.

### Разработка и игра без интернета

[Запуск и сборка автономной версии](tools/README.md#running-the-game) · [Карта экранов KUIPS](design/README.md) · [Как устроена работа в KAIF](KAIF_FRAMEWORK.md)

**Автор** · [Николай Кривуша · Кот Криник](https://github.com/MikalaiKryvusha) · [Репозиторий игры](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game)

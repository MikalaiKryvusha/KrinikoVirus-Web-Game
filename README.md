<a id="english"></a>

![KrinikoVirus](design/cover.webp)

<p align="center">
  <a href="#english"><img src="design/en.svg" alt="English"></a>
  &nbsp;
  <a href="#russian"><img src="design/ru.svg" alt="Русский"></a>
</p>

# KrinikoVirus

A gold speck appears between two colonies. Your rival is closer. Do you race for it, wait for the next one, or plant a flag across the rival's path?

**KrinikoVirus** is a browser strategy game by Mikalai Kryvusha (KOT KRINIK). This playable prototype has two ways to win against AI. Eliminate the rival colony or earn the higher score in 90 seconds. Each birth and each enemy kill is worth one point. Elimination ends the clock early.

### Play

[Download the project](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/archive/refs/heads/main.zip), extract it and run `npm start` with Node.js 24. Open the address printed in the terminal. For a single offline file, run `npm run build` and open `dist/KrinikoVirus.html`. Neither command needs a package install.

| Action | Mouse or touch | Gamepad |
| --- | --- | --- |
| Choose a menu item | Click or tap | D-pad and A |
| Change a slider | Drag | D-pad left or right |
| Plant or remove a flag | Select a spot or an existing flag | Left stick and A |
| Move a flag | Hold, drag and release | Remove and replant with A |
| Fullscreen | Top-right arrows | Use the browser control |
| Pause | Pause button | Start |

You play turquoise. Your viruses multiply around scarce golden sites. Away from them, the population gradually dwindles. Brief encounters can be harmless. Sustained contact risks losing a virus on each side. You can plant up to ten flags at once. A nearby flag can draw a thin stream from a swarm. A distant flag may draw none.

![A match against the AI](design/flow-map/screens/small.webp)

**Your opponent.** Difficulty affects reaction time and how well the rival judges a journey. Personality affects how much it will risk. Try a cautious master and an aggressive rookie on the same settings. [How the AI uses KARMA](researches/01_karma.md).

**Music.** Pick your own files in Settings → Music. During a match, tap the record at the top left or press M. Tap the record again to pause, rate the song with stars or select Next. Tap the selected star again to exclude the song from automatic playback. Volume and ratings are stored in this browser. The public download contains no recordings.

**In development.** Local and online matches with friends and more ways to win are on the [roadmap](MASTER_PLAN.md). The working title may change.

<a id="russian"></a>

---

<p align="center">
  <a href="#english"><img src="design/en.svg" alt="English"></a>
  &nbsp;
  <a href="#russian"><img src="design/ru.svg" alt="Русский"></a>
</p>

# KrinikoVirus на русском

Между двумя колониями появилась золотая точка. Соперник ближе. Попробуете его опередить, подождёте следующую точку или поставите флаг у него на пути?

**KrinikoVirus** — браузерная стратегия автора под псевдонимом KOT KRINIK. В первой версии можно сыграть против ИИ. В одном режиме нужно уничтожить колонию соперника. В другом за 90 секунд нужно набрать больше очков. За каждого выращенного вируса и каждого убитого врага вы получаете по очку. Если колония погибла раньше срока, игра сразу подводит итог.

### Как запустить

[Скачайте архив](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/archive/refs/heads/main.zip) и распакуйте его. Понадобится Node.js 24. В папке игры выполните `npm start` и откройте в браузере адрес, который появится в терминале. Команда `npm run build` собирает всю игру в один файл `dist/KrinikoVirus.html`. Его можно открыть без интернета.

| Действие | Мышь или сенсорный экран | Геймпад |
| --- | --- | --- |
| Выбрать пункт меню | Нажмите на него | Крестовина и A |
| Передвинуть ползунок | Потяните его | Крестовина влево или вправо |
| Поставить или снять флаг | Нажмите на поле или на свой флаг | Левый стик и A |
| Перенести флаг | Удерживайте, перетащите и отпустите | Снимите и поставьте заново кнопкой A |
| На весь экран и обратно | Кнопка вверху справа | Через браузер |
| Сделать паузу | Кнопка паузы | Start |

Ваша колония бирюзовая. У золотых точек вирусы размножаются, вдали от них постепенно гибнут. Вирусы могут пережить короткую стычку. В затяжном бою обе колонии несут потери. Расставьте до десяти флагов. Чтобы снять флаг, нажмите на него ещё раз. Поставьте второй флаг неподалёку, и от роя может отделиться тонкая струйка вирусов. К далёкому флагу порой не плывёт никто.

![Выбор соперника](design/flow-map/screens/setup.webp)

**Соперник.** От сложности зависит, как быстро ИИ отреагирует и насколько точно оценит дорогу. От характера зависит, готов ли он рисковать. Попробуйте сыграть против осторожного мастера и агрессивного новичка.

**Музыка.** В настройках откройте «Музыку» и выберите свои файлы. Во время игры коснитесь пластинки вверху слева или нажмите M. Повторное нажатие на пластинку ставит музыку на паузу. Звёзды влияют на частоту воспроизведения. Чтобы исключить композицию из автоматического выбора, ещё раз нажмите выбранную звезду. Игра запомнит оценки и громкость в браузере. В открытом архиве аудиозаписей нет.

**В планах** игра с друзьями на одном устройстве и по сети, новые условия победы. KrinikoVirus пока рабочее название.

---

### Development

[Play through the JavaScript API, CLI or local MCP server](tools/README.md) · [Команды для игры через API, CLI и MCP](tools/README.md)

The game uses ES modules, Canvas 2D, a WebGL 2 texture shader and Web Audio. It uses the browser language and saves manual choices locally. Landscape on desktop, phone and tablet. [KUIPS screens](design/README.md) · [Project brief](GOAL.md) · [KAIF](KAIF_FRAMEWORK.md).

Run `npm test` for the rules. With Playwright and Chromium available locally or in a sibling KUIPS checkout, run `npm run build` and `npm run browser`. The latter checks pointer, touch, simulated gamepad, language persistence and offline play.

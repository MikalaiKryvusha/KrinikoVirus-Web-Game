export const strings = {
  ru: {
    music:'Музыка', volume:'Громкость музыки', next:'Дальше', chooseMusic:'С устройства',
    returnSettings:'Назад', listening:'Включить музыку', silence:'Приостановить музыку',
    noAudio:'Выберите композиции на устройстве.', stars:'Оценка', retryAudio:'Не удалось воспроизвести композицию.',
    failedList:'Не удалось загрузить список. Откройте раздел ещё раз.', excluded:'Все композиции отключены.',
    privateAudio:'Загрузить музыку',
    expand:'На весь экран', shrink:'Выйти из полноэкранного режима',
    unavailable:'В этом окне полноэкранный режим недоступен.',
    settings:'Настройки', begin:'Начать игру',
    personality: 'Характер ИИ', tempers: ['Осторожный','Расчётливый','Уравновешенный','Смелый','Агрессивный'],
    difficulty: 'Сложность ИИ', levels: ['Новичок','Ученик','Тактик','Стратег','Мастер'],
    play: 'Играть', last: 'До победы', time: '90 секунд', you: 'Вы', ai: 'Соперник',
    duel: 'Игра против ИИ', language: 'Язык', sound: 'Звук',
    lastHint: 'Уничтожьте колонию соперника', timeHint: 'По очку за каждого выращенного и убитого вируса',
    help: 'Как играть', pause: 'Пауза', resume: 'Продолжить', menu: 'В меню', again: 'Ещё партия',
    win: 'Победа', lose: 'Поражение', tied: 'Ничья', born: 'Выросло', kills: 'Убито', points: 'Очки',
    total: 'Вирусы', growth: 'Точка роста', limit: 'Уже 10 флагов. Снимите один из них.',
    first: 'Поставьте флаг на золотой точке',
    rule1: 'Ваша колония бирюзовая. У золотых точек вирусы размножаются, вдали от них постепенно гибнут.',
    rule2: 'Коснитесь поля, чтобы поставить флаг. Коснитесь ещё раз, чтобы снять. Для переноса удерживайте флаг, перетащите и отпустите. Все ваши флаги тянут колонию одновременно. Ближний флаг притягивает сильнее. До далёкого может не добраться никто.',
    rule3: 'Вирусы могут пережить короткое столкновение. Затяжная схватка опасна для обоих. Соберите силы и перехватите соперника у новой точки роста.',
    controls: 'Геймпад · Стик перемещает курсор, A ставит и снимает флаг, Start открывает паузу.',
    ok: 'Понятно', empty: 'Поле битвы', pad: 'Стик · курсор     A · флаг     Start · пауза'
  },
  en: {
    music:'Music', volume:'Music volume', next:'Next', chooseMusic:'From device',
    returnSettings:'Back', listening:'Play music', silence:'Pause music',
    noAudio:'Choose audio files from your device.', stars:'Rating', retryAudio:'Could not play this track.',
    failedList:'Could not load the library. Reopen this panel to retry.', excluded:'All tracks are disabled.',
    privateAudio:'Upload music',
    expand:'Enter fullscreen', shrink:'Exit fullscreen',
    unavailable:'Fullscreen is unavailable in this window.',
    settings:'Settings', begin:'Start game',
    personality: 'Personality', tempers: ['Cautious','Patient','Balanced','Bold','Aggressive'],
    difficulty: 'AI difficulty', levels: ['Rookie','Apprentice','Tactician','Strategist','Master'],
    play: 'Play', last: 'Last standing', time: '90 seconds', you: 'You', ai: 'Rival',
    duel: 'Play vs AI', language: 'Language', sound: 'Sound',
    lastHint: 'Wipe out the rival colony', timeHint: 'Earn one point per birth and enemy kill',
    help: 'How to play', pause: 'Paused', resume: 'Resume', menu: 'Main menu', again: 'Play again',
    win: 'Victory', lose: 'Defeat', tied: 'Draw', born: 'Born', kills: 'Kills', points: 'Score',
    total: 'Viruses', growth: 'Growth site', limit: '10 flags in play. Remove one first.',
    first: 'Place a flag on a golden site',
    rule1: 'Your colony is turquoise. Viruses multiply near golden sites and gradually die far from them.',
    rule2: 'Tap the field to plant a flag. Tap again to remove it. Hold, drag and release to move it. All your flags pull at once. Nearby flags pull harder. A distant flag might attract nobody.',
    rule3: 'Viruses can survive a brief encounter. Prolonged contact puts both at risk. Build up your numbers and intercept your opponent at a new site.',
    controls: 'Gamepad · Move with the stick, toggle a flag with A and pause with Start.',
    ok: 'Got it', empty: 'Battlefield', pad: 'Stick · move     A · flag     Start · pause'
  }
}
export function language(saved, preferred) {
  return [saved, ...preferred].map(tag => tag?.toLowerCase().split('-')[0])
    .find(key => Object.hasOwn(strings, key)) ?? 'en'
}

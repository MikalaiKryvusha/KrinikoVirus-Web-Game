# KARMA in Krinik-O-Virus

[OWNER] 27 December 2026. Keep the opponent simple. Interesting play should arise from the interaction of a few rules. <!-- attribution-ok: Krinik-O-Virus founding conversation, 27–28 Dec 2026, private RemoteLLM entry 1211 -->

Source: Mikalai Kryvusha, [KARMA draft 0.2, sections 0, 3, 5, 6 and 8](https://github.com/MikalaiKryvusha/KARMA/blob/0a5ca52916ed9c0bf4b22ba337b8144d054d2bb3/docs/MODEL.md). This is a game-specific adaptation. The colony makes one decision. Individual viruses respond to the field.

| Idea from KARMA | Observable consequence in this game |
| --- | --- |
| Keep a value only if an action uses it | The player sees which flag the rival raises and when it changes. |
| A trait changes how an event is valued | A rival at a growth site attracts a bold colony and discourages a cautious one. |
| Immediate needs compete with long-term goals | A depleted colony values growth. A full colony has less to gain from a safe site. |
| Judge an action by the goal it serves | In a timed match the pressure to chase is lower. The same candidate sites compete with interception. |
| Reconsider blocked goals and avoid oscillation | An expired site drops out of consideration. A small preference for the current flag prevents needless reversals. |

[AI] In [ai.js](../web/ai.js), each decision compares the closest rival with the current growth sites. The cost of reaching a site reduces its value. Foresight discounts growth that would disappear during travel. Difficulty changes this estimate and the time between decisions. Temperament changes the value of contact. The two sliders share one rule and one physics model.

Example. A nearby site is about to disappear. A skilled opponent may move early to a more distant site. Put an enemy there and a cautious opponent may avoid it. After growth, the same colony can choose to attack. There is no script per pairing.

## Коротко об игровом решении

Каждая колония решает, где расти и когда атаковать. У слабой колонии велика потребность в росте. Многочисленная чаще идёт в бой. Характер определяет готовность рисковать, интеллект помогает вовремя пересмотреть решение и оценить дорогу до точки роста. Одна ситуация даёт разные решения. Для каждой пары настроек достаточно общих правил.

ИИ управляет флагом. Отдельные вирусы движутся сами. Влияние всех флагов меняет вероятность очередного шага. Инерция удерживает направление. Новый флаг может увлечь за собой часть роя, а до далёкого порой никто не доберётся.

The colony scans the units once per candidate on a decision tick. There are at most two sites, one rival target and one active AI flag. See [tests](../tests/rules.test.mjs) for matched decisions at all 25 settings, a vanishing site and invalid settings. The five labels on each scale are tuning proposals. Skill order still needs evaluation against human strategies.

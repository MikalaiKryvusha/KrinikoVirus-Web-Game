# Research 04 — Language coverage for connected high-income economies

> **Created:** 2026-12-28
> **Parent:** Language selection request, 28 December 2026
> **Status:** Applied to the two in-game selectors
> **Outbound:** —

The goal is to rank languages by speakers within developed markets with widespread Internet use. This is a proxy for reach, not a measure of game users. The thresholds are project choices.

1. Use the [World Bank high-income group](https://datahelpdesk.worldbank.org/knowledgebase/articles/906519-world-bank-country-and-lending-groups-) from [country metadata](https://api.worldbank.org/v2/country?format=json&per_page=400). Exclude aggregates.
2. Keep economies whose latest available [Internet usage estimate](https://data.worldbank.org/indicator/IT.NET.USER.ZS) in [2020–2025](https://api.worldbank.org/v2/country/all/indicator/IT.NET.USER.ZS?format=json&date=2020:2025&per_page=3000) reaches 80%. The data snapshot was updated 16 December 2026. Missing observations do not qualify.
3. Join the matched 62 territories to [Unicode CLDR 48](https://www.unicode.org/cldr/charts/48/supplemental/territory_language_information.html) by territory code. From [territoryInfo](https://github.com/unicode-org/cldr/blob/release-48/common/supplemental/supplementalData.xml), sum territory population times language populationPercent divided by 100. Combine script variants by primary language code. Restrict this catalogue to two-letter languages, excluding regional varieties with only three-letter codes. Counts include additional languages where available and can overlap. They are estimates from different years.
4. Pin English and Russian first. At both the 80% and 85% thresholds the first 15 two-letter codes are en, ru, de, fr, es, ja, it, ar, ko, pl, nl, ro, zh, sv and cs. For Chinese the initial translation uses simplified characters. Arabic uses right-to-left menu navigation. Latin URLs, versions, the title and game coordinates keep their direction.

The launcher reference is LangSwitch and LangList in the sibling KrinikOblivionLauncher. A fixed-width language code opens a list of language names. The Settings selector shares the same catalogue and preference.

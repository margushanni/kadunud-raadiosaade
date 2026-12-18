# Kadunud raadiosaade

Eestikeelne SQL-mäng, kus taastad tormi järel raadiosaadet. Sul on 75 minutit ja kuni neli edastust. Vali salvestised ja ühendused nii, et eetrisse jõuaks vähemalt kolm heliliiki ning koguneks vähemalt 180 punkti.

## Käivitamine

Mängu saab avada serveris [Kadunud raadiosaade](http://5.222.36.249/kadunud-raadiosaade/).

Kohalikuks käivitamiseks ava terminal projekti kaustas ja käivita

    python -m http.server 8000

Seejärel ava brauseris [http://localhost:8000/](http://localhost:8000/).

## Mängujuhend

Taasta raadiosaade 75 minutiga. Vali kuni neli edastust nii, et taastuks vähemalt kolm heliliiki ja koguneks vähemalt 180 punkti.

1. Uuri SQL-töölaua jaotises „Tabelid ja seosed“ andmeid ning kirjuta SQL-päring.
2. Käivita päring. Edastuse valimiseks lisa tulemusse `reel_id` ja `channel_id`. Vali rida, mille kvaliteet on vähemalt 65.
3. Kinnita edastus. Järgmised päringud arvestavad allesjäänud aega ja varasemaid valikuid.
4. Lõpeta saade nupuga „Lõpeta saade“ või jätka, kuni võimalused lõpevad. Uue katse jaoks vali „Alusta uuesti“.

## Andmebaas

Mäng kasutab brauseris SQLite’i versiooni 3.49.1 teegi sql.js kaudu. Edenemine salvestub brauserisse. Teegi litsents asub failis `vendor/LICENSE`.

## SQL mängus

| Tegevus | SQL-võimalus |
| --- | --- |
| Salvestiste ja ühenduste uurimine | `SELECT`, veergude valimine |
| Sobiva kvaliteediga edastuste leidmine | `WHERE` |
| Parimate võimaluste võrdlemine | `ORDER BY`, `LIMIT` |
| Salvestiste ja edastuste seostamine | `JOIN` |
| Heliliikide võrdlemine | `GROUP BY`, `COUNT` |

Näiteks sobivate edastuste võrdlemiseks:

    SELECT reel_id, channel_id, title, quality, points
    FROM options
    WHERE quality >= 65
    ORDER BY points DESC;

## Avaldamine

GitHubi main-haru muudatused avaldatakse GitHub Actionsi kaudu aadressil [http://5.222.36.249/kadunud-raadiosaade/](http://5.222.36.249/kadunud-raadiosaade/). Töövoog kasutab hoidla saladust DEPLOY_SSH_KEY ja piiratud serverikontot. Avaldamise olekut näeb GitHubi Actions vaates.

# Kadunud raadiosaade

Torm rikkus saare raadioarhiivi eetriplaani. Taasta saade SQL-i abil. Sul on 75 minutit ja kuni neli edastust. Lõpus peab plaanis olema kolm heliliiki ja vähemalt 180 punkti.

## Käivitamine

Mängu saab avada aadressil [Kadunud raadiosaade](https://margushanni.dev/kadunud-raadiosaade/).

Kohalikuks käivitamiseks ava terminal projekti kaustas ja käivita

    python -m http.server 8000

Seejärel ava [http://localhost:8000/](http://localhost:8000/).

## Mängujuhend

1. Loe vasakult jooksva ülesande eesmärki. „Tabelid ja seosed“ näitab veerge ning võtmeid.
2. Kirjuta SQL-töölauale päring või käsk ja vajuta „Käivita SQL“. SQLite kuvab tulemuse või veateate.
3. Õige tulemuse korral vajuta „Järgmine ülesanne“. Plaani muutmise ülesannetes kasuta `transmissions` tabelit. Sobimatu muudatus jäetakse salvestamata.
4. Jälgi järelejäänud aega, punkte ja heliliike. Kõigi ülesannete järel vajuta „Lõpeta saade“. Uue katse jaoks vali „Alusta uuesti“.

Andmeid saab uurida ka muude päringutega. Edenemine säilib selle brauseri kohalikus salvestusruumis.

SQL-redaktor pakub kirjutamise ajal sobivaid märksõnu ja tabelinimesid. Vali soovitus nooleklahvide ja Tab- või Enter-klahviga või hiirega. Escape sulgeb loendi ja Ctrl+Space avab selle käsitsi.

## Andmebaas

Mäng kasutab brauseris SQLite’i versiooni 3.49.1 teegi sql.js kaudu. Teegi litsents on failis `vendor/LICENSE`.

## Kohustuslikud SQL-võimalused

| Nr | Võimalus | Ülesanne |
| --- | --- | --- |
| 1 | SELECT | 1 · Leia kaks olulist salvestist |
| 2 | FROM | 1 · Leia kaks olulist salvestist |
| 3 | DISTINCT | 2 · Kaardista heliliigid |
| 4 | WHERE | 1 · Leia kaks olulist salvestist |
| 5 | Võrdlused | 1 · Väärtus vähemalt 80 |
| 6 | AND | 1 · Ühenda tingimused |
| 7 | OR | 1 · Kaks nime algust |
| 8 | IN | 1 · Lubatud heliliigid |
| 9 | LIKE | 1 · Nime alguse otsing |
| 10 | ORDER BY | 2 · Heliliigid tähestiku järjekorras |
| 11 | LIMIT | 3 · Kuni kolm rühma |
| 12 | INNER JOIN | 3 · Seo salvestised võimalustega |
| 13 | COUNT | 3 · Loenda salvestised |
| 14 | SUM | 3 · Liida väärtused |
| 15 | GROUP BY | 3 · Rühmita heliliigi järgi |
| 16 | INSERT | 6 ja 7 · Lisa edastused |
| 17 | UPDATE | 5 · Muuda ühendust |
| 18 | DELETE | 4 · Eemalda vana edastus |

Näiteks ülesandes 5 saab muuta muusika ühendust käsuga

    UPDATE transmissions SET channel_id = 1 WHERE reel_id = 2;

## Läbimäng

Pildid on mängimise järjekorras. Vahepiltidel on ülesanne, sisestatud SQL ja tagasiside.

1. Algus · Eesmärk ja algne eetriplaan.

   ![Mängu algus](screenshots/01-algus.png)

2. Ülesanne 1 · Leidsin kaks olulist salvestist.

   ![Salvestiste otsing](screenshots/02-ulesanne.png)

3. Ülesanne 2 · Kuvades erinevad heliliigid sain kolm liiki.

   ![Heliliigid](screenshots/03-ulesanne.png)

4. Ülesanne 3 · Võrdlesin rühmade väärtusi ja arvu.

   ![Rühmade võrdlus](screenshots/04-ulesanne.png)

5. Ülesanne 4 · Eemaldasin vana edastuse.

   ![Vana edastuse eemaldamine](screenshots/05-ulesanne.png)

6. Ülesanne 5 · Muutsin muusika ühendust.

   ![Ühenduse muutmine](screenshots/06-ulesanne.png)

7. Ülesanne 6 · Lisasin intervjuu.

   ![Intervjuu lisamine](screenshots/07-ulesanne.png)

8. Ülesanne 7 · Lisasin helisalvestise.

   ![Helisalvestise lisamine](screenshots/08-ulesanne.png)

9. Lõpp · Saade taastatud, 222 punkti, kolm heliliiki ja kaks minutit varu.

   ![Lõpetatud mäng](screenshots/09-lopp.png)

## Avaldamine

GitHubi `main`-haru muudatused avaldatakse GitHub Actionsi kaudu aadressil [https://margushanni.dev/kadunud-raadiosaade/](https://margushanni.dev/kadunud-raadiosaade/). Töövoog kasutab hoidla saladust `DEPLOY_SSH_KEY` ja piiratud serverikontot. Avaldamise olekut näeb GitHubi Actions vaates.

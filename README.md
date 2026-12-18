# Kadunud saadetis

Eestikeelne SQL-müsteerium, kus mängija uurib sadama logisid ja lahendab kolm ülesannet SQLite'i päringutega.

## Käivitamine

Käivita projekti kaustas kohalik veebiserver

    python -m http.server 8000

Ava brauseris http://localhost:8000/.

Mäng töötab brauseris. Päringuid käitab sql.js ning edenemine salvestatakse brauseri kohalikku salvestusruumi. Ülesannete andmed ja vihjed asuvad failis data.js.

## Sõltuvus

Failid kaustas vendor pärinevad sql.js projektist. Litsents asub failis vendor/LICENSE.

## Automaatne avaldamine

GitHubi main-haru muudatused avaldatakse GitHub Actionsi kaudu aadressil http://5.222.36.249/kadunud-saadetis/. Töövoog kasutab hoidla saladust DEPLOY_SSH_KEY ja piiratud serverikontot. Avaldamise olekut näeb GitHubi Actions vaates.

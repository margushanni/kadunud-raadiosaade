# Kadunud saadetis

Eestikeelne SQL-mäng, kus taastad tormi järel raadiosaadet. Sul on 75 minutit ja kuni neli edastust. Vali salvestised ja ühendused nii, et eetrisse jõuaks vähemalt kolm heliliiki ning koguneks vähemalt 180 punkti.

## Käivitamine

Käivita projekti kaustas kohalik veebiserver

    python -m http.server 8000

Ava brauseris http://localhost:8000/.

Uuri tabeleid ja vaadet options SQL-päringutega. Edastuse valimiseks lisa tulemusse reel_id ja channel_id. Kinnitatud valik kulutab aega ning muudab järgmiste päringute tulemusi. Kvaliteet alla 65 punkte ei anna.

Mäng kasutab sql.js-i ja salvestab edenemise brauserisse. Sõltuvuse litsents asub failis vendor/LICENSE.

## Avaldamine

GitHubi main-haru muudatused avaldatakse GitHub Actionsi kaudu aadressil http://5.222.36.249/kadunud-saadetis/. Töövoog kasutab hoidla saladust DEPLOY_SSH_KEY ja piiratud serverikontot. Avaldamise olekut näeb GitHubi Actions vaates.

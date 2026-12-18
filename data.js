export const schema = {
  kaubad: 'konteiner, kaup, kogus, saabus',
  manifest: 'konteiner, sihtkoht',
  inventuur: 'konteiner, loetud_kogus, aeg',
  umbersuunamised: 'konteiner, terminal, kaart, aeg',
  tootajad: 'kaart, nimi, roll',
  varavalogi: 'konteiner, varav, veok, aeg',
  vastuvott: 'veok, ladu, konteiner, aeg'
};

export const seed = `
CREATE TABLE kaubad (konteiner TEXT PRIMARY KEY, kaup TEXT, kogus INTEGER, saabus TEXT);
INSERT INTO kaubad VALUES
 ('LH-208','Navigatsioonimajakad',12,'2026-10-17 19:42'),
 ('LH-214','Päästevestid',40,'2026-10-17 19:51'),
 ('LH-217','Navigatsioonimajakad',24,'2026-10-17 20:16'),
 ('LH-221','Poiketid',18,'2026-10-17 21:28'),
 ('LH-226','Navigatsioonimajakad',10,'2026-10-17 22:08');
CREATE TABLE manifest (konteiner TEXT PRIMARY KEY, sihtkoht TEXT);
INSERT INTO manifest VALUES ('LH-208','Põhjaladu'),('LH-214','Idaladu'),('LH-217','Põhjaladu'),('LH-221','Tehnikaladu'),('LH-226','Põhjaladu');
CREATE TABLE inventuur (konteiner TEXT PRIMARY KEY, loetud_kogus INTEGER, aeg TEXT);
INSERT INTO inventuur VALUES
 ('LH-208',12,'2026-10-18 06:05'),('LH-214',40,'2026-10-18 06:07'),('LH-217',0,'2026-10-18 06:10'),
 ('LH-221',17,'2026-10-18 06:12'),('LH-226',10,'2026-10-18 06:13');
CREATE TABLE umbersuunamised (konteiner TEXT, terminal TEXT, kaart TEXT, aeg TEXT);
INSERT INTO umbersuunamised VALUES
 ('LH-214','T-02','K-105','2026-10-17 22:12'),('LH-217','T-03','K-118','2026-10-18 01:14'),
 ('LH-221','T-03','K-109','2026-10-18 01:20'),('LH-226','T-05','K-121','2026-10-18 02:05');
CREATE TABLE tootajad (kaart TEXT PRIMARY KEY, nimi TEXT, roll TEXT);
INSERT INTO tootajad VALUES ('K-105','Kärt Vaher','Vahetuse juht'),('K-109','Oskar Ilves','Laotööline'),
 ('K-118','Marta Rannamäe','Logistik'),('K-121','Rasmus Lepp','Väravavalvur');
CREATE TABLE varavalogi (konteiner TEXT, varav TEXT, veok TEXT, aeg TEXT);
INSERT INTO varavalogi VALUES
 ('LH-217','V-2','604 LHE','2026-10-18 01:29'),('LH-221','V-1','779 LHM','2026-10-18 01:35'),
 ('LH-226','V-2','190 LHX','2026-10-18 02:21');
CREATE TABLE vastuvott (veok TEXT, ladu TEXT, konteiner TEXT, aeg TEXT);
INSERT INTO vastuvott VALUES
 ('604 LHE','Tehnikaladu','LH-201','2026-10-17 16:00'),
 ('604 LHE','Kailadu 6','LH-217','2026-10-18 01:47'),
 ('779 LHM','Tehnikaladu','LH-221','2026-10-18 01:56'),
 ('190 LHX','Põhjaladu','LH-226','2026-10-18 02:33');
`;

export const missions = [
  {
    title: 'Tuvasta kadunud konteiner',
    detail: 'Kõik navigatsioonimajakad pidid hommikul alles olema. Leia konteiner, millest inventuuri ajal ei leitud ühtki majakat.',
    hint: 'Ühenda kaubad ja inventuur veeru konteiner järgi. Filtreeri kaup ja loetud_kogus.',
    label: 'Konteineri kood', answer: 'LH-217',
    success: 'Konteiner tuvastatud. Hommikul loeti selles null majakat.',
    example: 'SELECT * FROM kaubad;'
  },
  {
    title: 'Tuvasta kasutatud kaardi omanik',
    detail: 'Leia, kelle nimele oli registreeritud kauba ümber suunamiseks kasutatud kaart.',
    hint: 'Ühenda umbersuunamised ja tootajad veeru kaart järgi. Kasuta eelmises etapis leitud konteinerit.',
    label: 'Töötaja ees- ja perekonnanimi', answer: 'Marta Rannamäe',
    success: 'Kaardi omanik tuvastatud. Järgmiseks kontrolli veoki teekonda.',
    example: 'SELECT * FROM umbersuunamised;'
  },
  {
    title: 'Leia tegelik sihtkoht',
    detail: 'Manifest näitab plaanitud sihtkohta. Leia värava- ja vastuvõtulogist, millisesse lattu sama veok kadunud konteineri tegelikult viis.',
    hint: 'Ühenda varavalogi ja vastuvott nii veeru veok kui ka veeru konteiner järgi. Samal veokil võib olla varasemaid sõite.',
    label: 'Lao nimi', answer: 'Kailadu 6',
    success: 'Juhtum lahendatud. Kadunud majakad asuvad Kailaos 6.',
    example: 'SELECT * FROM varavalogi;'
  }
];

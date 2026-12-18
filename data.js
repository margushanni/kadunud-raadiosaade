export const schema = [
  ['reels', 'reel_id (PK), title, genre, size_mb, fragility, value'],
  ['channels', 'channel_id (PK), name, rate_mb, setup_min, noise'],
  ['transmissions', 'reel_id (PK, FK → reels), channel_id (FK → channels)'],
  ['candidates', 'reel_id, channel_id, title, genre, channel, minutes, quality, points'],
  ['dispatches', 'Sama kui candidates, ainult plaanis olevad edastused'],
  ['options', 'Veel lisamata edastused, mis mahuvad allesjäänud aega']
];

export const seed = `
PRAGMA foreign_keys = ON;
CREATE TABLE reels (
  reel_id INTEGER PRIMARY KEY, title TEXT NOT NULL, genre TEXT NOT NULL,
  size_mb INTEGER NOT NULL, fragility INTEGER NOT NULL, value INTEGER NOT NULL
);
INSERT INTO reels VALUES
 (1,'Viimane öö sadamas','intervjuu',180,4,95),
 (2,'Tuule keelpillid','muusika',260,2,85),
 (3,'Saare kellad','heli',120,5,80),
 (4,'Tagasitee','intervjuu',210,3,75),
 (5,'Veealune koor','muusika',230,5,100),
 (6,'Vana raadio signaal','heli',150,2,65);
CREATE TABLE channels (
  channel_id INTEGER PRIMARY KEY, name TEXT NOT NULL, rate_mb INTEGER NOT NULL,
  setup_min INTEGER NOT NULL, noise INTEGER NOT NULL
);
INSERT INTO channels VALUES
 (1,'Otseühendus',12,3,8), (2,'Kaldarelee',8,5,3), (3,'Varuühendus',5,4,1);
CREATE TABLE transmissions (
  reel_id INTEGER PRIMARY KEY REFERENCES reels(reel_id),
  channel_id INTEGER NOT NULL REFERENCES channels(channel_id)
);
INSERT INTO transmissions VALUES (2,2),(4,1);
CREATE VIEW candidates AS
WITH calculated AS (
  SELECT r.reel_id, c.channel_id, r.title, r.genre, c.name AS channel, r.value,
    c.setup_min + (r.size_mb + c.rate_mb - 1) / c.rate_mb AS minutes,
    MAX(0, 100 - r.fragility * c.noise) AS quality
  FROM reels r CROSS JOIN channels c
)
SELECT reel_id, channel_id, title, genre, channel, minutes, quality,
  CASE WHEN quality >= 65 THEN value * quality / 100 ELSE 0 END AS points
FROM calculated;
CREATE VIEW dispatches AS
SELECT c.* FROM candidates c JOIN transmissions t
  ON c.reel_id = t.reel_id AND c.channel_id = t.channel_id;
CREATE VIEW options AS
SELECT * FROM candidates
WHERE reel_id NOT IN (SELECT reel_id FROM transmissions)
  AND minutes <= 75 - (SELECT COALESCE(SUM(minutes),0) FROM dispatches)
  AND (SELECT COUNT(*) FROM transmissions) < 4;
`;

// Each reference is evaluated by SQLite against the current game state.
export const tasks = [
  {
    title: 'Leia kaks olulist salvestist',
    goal: 'Leia reels-tabelist intervjuu „Viimane öö sadamas“ ja heli „Saare kellad“. Kuva reel_id ja title ID kasvavas järjekorras. Nimed algavad sõnadega Viimane ja Saare; väärtus peab olema vähemalt 80.',
    skills: [1,2,4,5,6,7,8,9,10],
    reference: "SELECT reel_id, title FROM reels WHERE value >= 80 AND genre IN ('intervjuu','heli') AND (title LIKE 'Viimane%' OR title LIKE 'Saare%') ORDER BY reel_id"
  },
  {
    title: 'Kaardista heliliigid',
    goal: 'Kuva reels-tabelist kõik erinevad genre väärtused tähestiku järjekorras.',
    skills: [3,10],
    reference: 'SELECT DISTINCT genre FROM reels ORDER BY genre'
  },
  {
    title: 'Võrdle usaldusväärseid salvestisi',
    goal: 'Ühenda reels ja candidates reel_id kaudu. Võta Kaldarelee (channel_id = 2) võimalused kvaliteediga vähemalt 65. Kuva iga genre, salvestiste arv ja väärtuste summa. Sordi summa kahanevalt ja kuva kuni kolm rühma.',
    skills: [11,12,13,14,15],
    reference: 'SELECT r.genre, COUNT(*), SUM(r.value) FROM reels r INNER JOIN candidates c ON c.reel_id = r.reel_id WHERE c.channel_id = 2 AND c.quality >= 65 GROUP BY r.genre ORDER BY SUM(r.value) DESC LIMIT 3'
  },
  {
    title: 'Eemalda vana edastus',
    goal: '„Tagasitee“ (reel_id 4) on vanas plaanis. Kustuta ainult selle salvestise rida transmissions-tabelist WHERE tingimusega.',
    skills: [17],
    reference: 'DELETE FROM transmissions WHERE reel_id = 4'
  },
  {
    title: 'Kiirenda muusika edastust',
    goal: 'Muuda „Tuule keelpillid“ (reel_id 2) ühenduseks Otseühendus (channel_id 1). Uuenda ainult selle salvestise rida.',
    skills: [18],
    reference: 'UPDATE transmissions SET channel_id = 1 WHERE reel_id = 2'
  },
  {
    title: 'Lisa intervjuu',
    goal: 'Lisa transmissions-tabelisse „Viimane öö sadamas“ (reel_id 1) Kaldarelee kaudu (channel_id 2).',
    skills: [16],
    reference: 'INSERT INTO transmissions (reel_id, channel_id) VALUES (1, 2)'
  },
  {
    title: 'Lisa kolmas heliliik',
    goal: 'Lisa „Saare kellad“ (reel_id 3) Kaldarelee kaudu (channel_id 2). Kontrolli seejärel eetriplaani tulemust.',
    skills: [16],
    reference: 'INSERT INTO transmissions (reel_id, channel_id) VALUES (3, 2)'
  }
];

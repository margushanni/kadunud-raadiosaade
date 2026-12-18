export const schema = [
  ['reels', 'reel_id (PK), title, genre, size_mb, fragility, value'],
  ['channels', 'channel_id (PK), name, rate_mb, setup_min, noise'],
  ['transmissions', 'reel_id (PK, FK → reels), channel_id (FK → channels), minutes, quality, points'],
  ['options', 'reel_id, channel_id, title, genre, channel, minutes, quality, points']
];

export const seed = `
CREATE TABLE reels (
  reel_id INTEGER PRIMARY KEY, title TEXT, genre TEXT, size_mb INTEGER,
  fragility INTEGER, value INTEGER
);
INSERT INTO reels VALUES
 (1,'Viimane öö sadamas','intervjuu',180,4,95),
 (2,'Tuule keelpillid','muusika',260,2,85),
 (3,'Saare kellad','heli',120,5,80),
 (4,'Tagasitee','intervjuu',210,3,75),
 (5,'Veealune koor','muusika',230,5,100),
 (6,'Vana raadio signaal','heli',150,2,65);
CREATE TABLE channels (
  channel_id INTEGER PRIMARY KEY, name TEXT, rate_mb INTEGER,
  setup_min INTEGER, noise INTEGER
);
INSERT INTO channels VALUES
 (1,'Otseühendus',12,3,8),
 (2,'Kaldarelee',8,5,3),
 (3,'Varuühendus',5,4,1);
CREATE TABLE transmissions (
  reel_id INTEGER PRIMARY KEY REFERENCES reels(reel_id),
  channel_id INTEGER REFERENCES channels(channel_id),
  minutes INTEGER, quality INTEGER, points INTEGER
);
CREATE VIEW options AS
WITH candidates AS (
  SELECT r.reel_id, c.channel_id, r.title, r.genre, c.name AS channel,
    c.setup_min + (r.size_mb + c.rate_mb - 1) / c.rate_mb AS minutes,
    MAX(0, 100 - r.fragility * c.noise) AS quality, r.value
  FROM reels r CROSS JOIN channels c
  WHERE r.reel_id NOT IN (SELECT reel_id FROM transmissions)
)
SELECT reel_id, channel_id, title, genre, channel, minutes, quality,
  CASE WHEN quality >= 65 THEN value * quality / 100 ELSE 0 END AS points
FROM candidates
WHERE minutes <= 75 - (SELECT COALESCE(SUM(minutes), 0) FROM transmissions)
  AND (SELECT COUNT(*) FROM transmissions) < 4;
`;



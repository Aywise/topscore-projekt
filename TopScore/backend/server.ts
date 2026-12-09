import express from 'express';
import type { Request, Response } from 'express';
import cors from 'cors';
import mysql from 'mysql2/promise';
import bcrypt from 'bcrypt';
import axios from 'axios';

const app = express();
app.use(cors());
app.use(express.json());

const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'topscore',
  waitForConnections: true,
  connectionLimit: 10,
});

const API_KEY = (process.env.API_FOOTBALL_KEY || '683dbd27082dd649b15869ffb1f5e386').trim();

const footballApiClient = axios.create({
  baseURL: 'https://v3.football.api-sports.io',
  timeout: 8000,
  headers: { 'x-apisports-key': API_KEY },
});

function mapFootballStatus(short: string): string {
  if (['1H', '2H', 'HT', 'ET', 'P', 'LIVE'].includes(short)) return 'LIVE';
  if (['FT', 'AET', 'PEN'].includes(short)) return 'FINISHED';
  return 'SCHEDULED';
}

async function seedMockMatches(targetDate: string) {
  await pool.execute(
    `INSERT INTO leagues (id, name, country, logo_url, season) VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE name=VALUES(name), country=VALUES(country), logo_url=VALUES(logo_url), season=VALUES(season)`,
    [1, 'UEFA Champions League', 'World', '', 2026]
  );
  await pool.execute(
    `INSERT INTO leagues (id, name, country, logo_url, season) VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE name=VALUES(name), country=VALUES(country), logo_url=VALUES(logo_url), season=VALUES(season)`,
    [2, 'PKO BP Ekstraklasa', 'Poland', '', 2026]
  );

  const mockTeams = [
    { id: 101, name: 'Real Madrid' },
    { id: 102, name: 'Bayern Munich' },
    { id: 103, name: 'Legia Warszawa' },
    { id: 104, name: 'Lech Poznań' },
    { id: 105, name: 'FC Barcelona' },
    { id: 106, name: 'Arsenal' },
  ];

  for (const team of mockTeams) {
    await pool.execute(
      `INSERT INTO teams (id, name, logo_url) VALUES (?, ?, '')
       ON DUPLICATE KEY UPDATE name=VALUES(name), logo_url=VALUES(logo_url)`,
      [team.id, team.name]
    );
  }

  const mockMatches = [
    { id: 8001, time: '18:00:00', status: 'FINISHED', minute: 90, leagueId: 2, homeId: 103, awayId: 104, hScore: 2, aScore: 1 },
    { id: 8002, time: '21:00:00', status: 'LIVE', minute: 64, leagueId: 1, homeId: 101, awayId: 102, hScore: 1, aScore: 1 },
    { id: 8003, time: '21:00:00', status: 'SCHEDULED', minute: null, leagueId: 1, homeId: 105, awayId: 106, hScore: null, aScore: null },
  ];

  for (const m of mockMatches) {
    const formattedDate = `${targetDate} ${m.time}`;
    await pool.execute(
      `INSERT INTO matches (id, date, status, minute, league_id, home_team_id, away_team_id, home_score, away_score)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE date=VALUES(date), status=VALUES(status), minute=VALUES(minute), home_score=VALUES(home_score), away_score=VALUES(away_score)`,
      [m.id, formattedDate, m.status, m.minute, m.leagueId, m.homeId, m.awayId, m.hScore, m.aScore]
    );
  }
}

app.post('/api/register', async (req: Request, res: Response) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const name = String(req.body.name || '').trim();
    if (!email || !password || !name) {
      return res.status(400).json({ success: false, message: 'Wypełnij wszystkie pola.' });
    }
    const [existing]: any = await pool.execute('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(400).json({ success: false, message: 'Konto o tym adresie email już istnieje.' });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    await pool.execute(
      'INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)',
      [email, hashedPassword, name]
    );
    res.status(201).json({ success: true, message: 'Konto utworzone pomyślnie.' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post('/api/auth/register', async (req: Request, res: Response) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const name = String(req.body.name || '').trim();
    if (!email || !password || !name) {
      return res.status(400).json({ success: false, message: 'Wypełnij wszystkie pola.' });
    }
    const [existing]: any = await pool.execute('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(400).json({ success: false, message: 'Konto o tym adresie email już istnieje.' });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    await pool.execute(
      'INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)',
      [email, hashedPassword, name]
    );
    res.status(201).json({ success: true, message: 'Konto utworzone pomyślnie.' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post('/api/login', async (req: Request, res: Response) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const [rows]: any = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Nieprawidłowy email lub hasło.' });
    }
    const user = rows[0];
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ success: false, message: 'Nieprawidłowy email lub hasło.' });
    }
    res.json({ success: true, user: { id: user.id, email: user.email, name: user.name } });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post('/api/auth/login', async (req: Request, res: Response) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const [rows]: any = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Nieprawidłowy email lub hasło.' });
    }
    const user = rows[0];
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ success: false, message: 'Nieprawidłowy email lub hasło.' });
    }
    res.json({ success: true, user: { id: user.id, email: user.email, name: user.name } });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get('/api/matches', async (req: Request, res: Response) => {
  try {
    const date = String(req.query.date || new Date().toISOString().split('T')[0]);
    const status = String(req.query.status || '').trim();

    let query = `
      SELECT m.*,
             l.name AS league_name,
             ht.name AS home_team_name, ht.logo_url AS home_team_logo,
             at.name AS away_team_name, at.logo_url AS away_team_logo
      FROM matches m
      JOIN leagues l ON m.league_id = l.id
      JOIN teams ht ON m.home_team_id = ht.id
      JOIN teams at ON m.away_team_id = at.id
      WHERE DATE(m.date) = ?
    `;
    const params: any[] = [date];

    if (status) {
      query += ` AND m.status = ?`;
      params.push(status);
    }
    query += ` ORDER BY m.date ASC`;

    const [rows]: any = await pool.execute(query, params);
    res.json({ success: true, data: rows });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post('/api/matches/sync', async (req: Request, res: Response) => {
  const targetDate = String(req.body?.date || new Date().toISOString().split('T')[0]);

  try {
    const apiRes = await footballApiClient.get('/fixtures', {
      params: { date: targetDate },
      headers: { 'x-apisports-key': API_KEY.trim() },
    });

    if (apiRes.data?.errors && Object.keys(apiRes.data.errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: `Błąd API: ${JSON.stringify(apiRes.data.errors)}`,
      });
    }

    const list = Array.isArray(apiRes.data?.response) ? apiRes.data.response : [];
    let saved = 0;

    for (const item of list) {
      const fixtureId = item?.fixture?.id;
      const leagueId = item?.league?.id;
      const homeId = item?.teams?.home?.id;
      const awayId = item?.teams?.away?.id;

      if (!fixtureId || !leagueId || !homeId || !awayId) continue;

      await pool.execute(
        `INSERT INTO leagues (id, name, country, logo_url, season)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name),
           country = VALUES(country),
           logo_url = VALUES(logo_url),
           season = VALUES(season)`,
        [
          leagueId,
          item.league.name || 'Liga',
          item.league.country || '',
          item.league.logo || '',
          Number(item.league.season) || 2026,
        ]
      );

      await pool.execute(
        `INSERT INTO teams (id, name, logo_url)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name),
           logo_url = VALUES(logo_url)`,
        [homeId, item.teams.home.name || 'Gospodarz', item.teams.home.logo || '']
      );

      await pool.execute(
        `INSERT INTO teams (id, name, logo_url)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name),
           logo_url = VALUES(logo_url)`,
        [awayId, item.teams.away.name || 'Gość', item.teams.away.logo || '']
      );

      const formattedDate = new Date(item.fixture.date)
        .toISOString()
        .slice(0, 19)
        .replace('T', ' ');

      await pool.execute(
        `INSERT INTO matches (id, date, status, minute, league_id, home_team_id, away_team_id, home_score, away_score)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           date = VALUES(date),
           status = VALUES(status),
           minute = VALUES(minute),
           home_score = VALUES(home_score),
           away_score = VALUES(away_score)`,
        [
          fixtureId,
          formattedDate,
          mapFootballStatus(item.fixture.status?.short || ''),
          item.fixture.status?.elapsed ?? null,
          leagueId,
          homeId,
          awayId,
          item.goals?.home ?? null,
          item.goals?.away ?? null,
        ]
      );

      saved++;
    }

    return res.json({
      success: true,
      count: saved,
      message: `Zsynchronizowano ${saved} meczów z API.`,
    });
  } catch (err: any) {
    const details = err?.response?.data
      ? JSON.stringify(err.response.data)
      : err?.message || 'Błąd synchronizacji';
    return res.status(err?.response?.status || 500).json({
      success: false,
      message: details,
    });
  }
});

app.listen(5000, () => {
  console.log('Serwer TopScore działa na http://localhost:5000');
});
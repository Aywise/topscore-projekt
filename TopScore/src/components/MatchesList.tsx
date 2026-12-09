import React, { useState, useEffect, useCallback } from 'react';

interface MatchesListProps {
  theme: 'dark' | 'light';
}

interface UnifiedMatch {
  id: number;
  date: string;
  status: string;
  minute?: number | null;
  league_name: string;
  home_team: string;
  home_logo: string;
  away_team: string;
  away_logo: string;
  home_score: number | null;
  away_score: number | null;
}

const shiftDateByDays = (isoDate: string, deltaDays: number): string => {
  const base = new Date(`${isoDate}T12:00:00`);
  base.setDate(base.getDate() + deltaDays);
  return base.toISOString().split('T')[0];
};

export const MatchesList: React.FC<MatchesListProps> = ({ theme }) => {
  const todayIso = new Date().toISOString().split('T')[0];
  const [date, setDate] = useState<string>(todayIso);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [matches, setMatches] = useState<UnifiedMatch[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [bannerMessage, setBannerMessage] = useState<{ text: string; isError: boolean } | null>(null);

  const isDark = theme === 'dark';

  const fetchMatches = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ date });
      if (statusFilter) params.append('status', statusFilter);

      const res = await fetch(`http://localhost:5000/api/matches?${params.toString()}`);
      const json = await res.json();

      if (json.success && Array.isArray(json.data)) {
        const normalized: UnifiedMatch[] = json.data.map((item: any) => ({
          id: item.id,
          date: item.date,
          status: item.status,
          minute: item.minute ?? null,
          league_name: item.league_name || 'Liga',
          home_team: item.home_team_name || item.home_team || 'Gospodarz',
          home_logo: item.home_team_logo || item.home_logo || '',
          away_team: item.away_team_name || item.away_team || 'Gość',
          away_logo: item.away_team_logo || item.away_logo || '',
          home_score: item.home_score ?? null,
          away_score: item.away_score ?? null,
        }));
        setMatches(normalized);
      } else {
        setMatches([]);
      }
    } catch {
      setMatches([]);
      setBannerMessage({ text: 'Błąd pobierania meczów z serwera.', isError: true });
    } finally {
      setLoading(false);
    }
  }, [date, statusFilter]);

  useEffect(() => {
    fetchMatches();
  }, [fetchMatches]);

  const handleSync = async () => {
    setSyncing(true);
    setBannerMessage(null);
    try {
      const res = await fetch('http://localhost:5000/api/matches/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date }),
      });
      const data = await res.json();

      if (data.success) {
        setBannerMessage({ text: data.message || 'Zsynchronizowano pomyślnie!', isError: false });
        await fetchMatches();
      } else {
        setBannerMessage({ text: data.message || 'Błąd synchronizacji.', isError: true });
      }
    } catch {
      setBannerMessage({ text: 'Brak połączenia z serwerem backendowym.', isError: true });
    } finally {
      setSyncing(false);
    }
  };

  const filteredMatches = matches.filter((m) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      m.home_team.toLowerCase().includes(q) ||
      m.away_team.toLowerCase().includes(q) ||
      m.league_name.toLowerCase().includes(q)
    );
  });

  const liveCount = matches.filter((m) => m.status === 'LIVE').length;
  const finishedCount = matches.filter((m) => m.status === 'FINISHED').length;

  const renderStatusBadge = (match: UnifiedMatch) => {
    if (match.status === 'LIVE') {
      return (
        <span
          style={{
            padding: '4px 10px',
            borderRadius: '999px',
            background: 'rgba(239, 68, 68, 0.16)',
            border: '1px solid rgba(239, 68, 68, 0.45)',
            color: isDark ? '#fca5a5' : '#dc2626',
            fontSize: '11px',
            fontWeight: 800,
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          ● NA ŻYWO {match.minute ? `${match.minute}'` : ''}
        </span>
      );
    }
    if (match.status === 'FINISHED') {
      return (
        <span
          style={{
            padding: '4px 10px',
            borderRadius: '999px',
            background: isDark ? 'rgba(148, 163, 184, 0.14)' : '#e2e8f0',
            color: isDark ? '#cbd5e1' : '#475569',
            fontSize: '11px',
            fontWeight: 700,
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          KONIEC
        </span>
      );
    }
    const timeStr = new Date(match.date).toLocaleTimeString('pl-PL', {
      hour: '2-digit',
      minute: '2-digit',
    });
    return (
      <span
        style={{
          padding: '4px 10px',
          borderRadius: '999px',
          background: 'rgba(56, 189, 248, 0.14)',
          border: '1px solid rgba(56, 189, 248, 0.35)',
          color: isDark ? '#7dd3fc' : '#0284c7',
          fontSize: '11px',
          fontWeight: 700,
          whiteSpace: 'nowrap',
          flexShrink: 0,
        }}
      >
        {timeStr}
      </span>
    );
  };

  const quickChipStyle = (active: boolean): React.CSSProperties => ({
    padding: '6px 12px',
    borderRadius: '999px',
    border: '1px solid',
    borderColor: active
      ? '#3b82f6'
      : isDark
        ? 'rgba(148, 163, 184, 0.22)'
        : '#cbd5e1',
    background: active
      ? 'rgba(59, 130, 246, 0.18)'
      : isDark
        ? 'rgba(15, 23, 42, 0.45)'
        : '#ffffff',
    color: active ? (isDark ? '#93c5fd' : '#1d4ed8') : isDark ? '#cbd5e1' : '#475569',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
  });

  return (
    <div
      style={{
        width: '100%',
        maxWidth: '1040px',
        margin: '0 auto',
        padding: '24px 16px 48px',
        boxSizing: 'border-box',
      }}
    >
      {/* Nagłówek i akcja synchronizacji */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: '16px',
          marginBottom: '20px',
        }}
      >
        <div>
          <h2
            style={{
              margin: 0,
              fontSize: '28px',
              fontWeight: 800,
              letterSpacing: '-0.02em',
              color: isDark ? '#f8fafc' : '#0f172a',
            }}
          >
            Terminarz i Wyniki
          </h2>
          <p
            style={{
              margin: '6px 0 0 0',
              fontSize: '13px',
              color: isDark ? '#94a3b8' : '#64748b',
            }}
          >
            Mecze: <b>{filteredMatches.length}</b> • Na żywo: <b>{liveCount}</b> • Zakończone:{' '}
            <b>{finishedCount}</b>
          </p>
        </div>

        <button
          type="button"
          onClick={handleSync}
          disabled={syncing}
          style={{
            padding: '11px 20px',
            background: 'linear-gradient(90deg, #10b981 0%, #059669 100%)',
            color: '#ffffff',
            border: 'none',
            borderRadius: '10px',
            fontWeight: 700,
            fontSize: '14px',
            cursor: syncing ? 'not-allowed' : 'pointer',
            opacity: syncing ? 0.7 : 1,
            boxShadow: '0 8px 20px rgba(16, 185, 129, 0.25)',
          }}
        >
          {syncing ? 'Pobieranie z API...' : '↻ Pobierz z API'}
        </button>
      </div>

      {/* Szybkie przełączniki dni i statusów */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px',
          marginBottom: '16px',
        }}
      >
        <button
          type="button"
          onClick={() => setDate(shiftDateByDays(todayIso, -1))}
          style={quickChipStyle(date === shiftDateByDays(todayIso, -1))}
        >
          Wczoraj
        </button>
        <button
          type="button"
          onClick={() => setDate(todayIso)}
          style={quickChipStyle(date === todayIso)}
        >
          Dzisiaj
        </button>
        <button
          type="button"
          onClick={() => setDate(shiftDateByDays(todayIso, 1))}
          style={quickChipStyle(date === shiftDateByDays(todayIso, 1))}
        >
          Jutro
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'LIVE' ? '' : 'LIVE')}
          style={quickChipStyle(statusFilter === 'LIVE')}
        >
          ● Tylko na żywo
        </button>
      </div>

      {/* Panel filtrów */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '16px',
          padding: '20px',
          background: isDark ? '#141e33' : '#ffffff',
          borderRadius: '14px',
          border: '1px solid',
          borderColor: isDark ? 'rgba(148, 163, 184, 0.16)' : '#e2e8f0',
          boxShadow: isDark ? 'none' : '0 4px 16px rgba(15, 23, 42, 0.04)',
          marginBottom: '20px',
          boxSizing: 'border-box',
        }}
      >
        <div>
          <label
            style={{
              display: 'block',
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              color: '#94a3b8',
              marginBottom: '6px',
            }}
          >
            DATA
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: '9px',
              border: '1px solid',
              borderColor: isDark ? '#334155' : '#cbd5e1',
              background: isDark ? '#0b1120' : '#f8fafc',
              color: isDark ? '#f8fafc' : '#0f172a',
              fontSize: '14px',
              boxSizing: 'border-box',
            }}
          />
        </div>

        <div>
          <label
            style={{
              display: 'block',
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              color: '#94a3b8',
              marginBottom: '6px',
            }}
          >
            STATUS
          </label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: '9px',
              border: '1px solid',
              borderColor: isDark ? '#334155' : '#cbd5e1',
              background: isDark ? '#0b1120' : '#f8fafc',
              color: isDark ? '#f8fafc' : '#0f172a',
              fontSize: '14px',
              boxSizing: 'border-box',
            }}
          >
            <option value="">Wszystkie statusy</option>
            <option value="LIVE">Na żywo (LIVE)</option>
            <option value="FINISHED">Zakończone</option>
            <option value="SCHEDULED">Zaplanowane</option>
          </select>
        </div>

        <div>
          <label
            style={{
              display: 'block',
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              color: '#94a3b8',
              marginBottom: '6px',
            }}
          >
            SZUKAJ
          </label>
          <input
            type="text"
            placeholder="Drużyna lub liga..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: '9px',
              border: '1px solid',
              borderColor: isDark ? '#334155' : '#cbd5e1',
              background: isDark ? '#0b1120' : '#f8fafc',
              color: isDark ? '#f8fafc' : '#0f172a',
              fontSize: '14px',
              boxSizing: 'border-box',
            }}
          />
        </div>
      </div>

      {bannerMessage && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: '10px',
            marginBottom: '20px',
            textAlign: 'center',
            fontWeight: 600,
            fontSize: '14px',
            background: bannerMessage.isError
              ? 'rgba(239, 68, 68, 0.15)'
              : 'rgba(59, 130, 246, 0.16)',
            border: '1px solid',
            borderColor: bannerMessage.isError ? '#ef4444' : '#3b82f6',
            color: bannerMessage.isError ? '#f87171' : isDark ? '#93c5fd' : '#1d4ed8',
          }}
        >
          {bannerMessage.text}
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '44px 16px', color: '#94a3b8', fontSize: '14px' }}>
          Ładowanie meczów...
        </div>
      ) : filteredMatches.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '48px 20px',
            background: isDark ? '#141e33' : '#ffffff',
            borderRadius: '14px',
            border: '1px solid',
            borderColor: isDark ? 'rgba(148, 163, 184, 0.16)' : '#e2e8f0',
            color: '#94a3b8',
            fontSize: '14px',
          }}
        >
          Brak meczów dla wybranych filtrów. Kliknij <b>„↻ Pobierz z API”</b>, aby pobrać dane dla tej daty.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {filteredMatches.map((match) => (
            <div
              key={match.id}
              style={{
                background: isDark ? '#141e33' : '#ffffff',
                border: '1px solid',
                borderColor:
                  match.status === 'LIVE'
                    ? 'rgba(239, 68, 68, 0.4)'
                    : isDark
                      ? 'rgba(148, 163, 184, 0.14)'
                      : '#e2e8f0',
                borderRadius: '14px',
                padding: '16px 18px',
                boxShadow: isDark ? 'none' : '0 2px 8px rgba(15, 23, 42, 0.03)',
                boxSizing: 'border-box',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                  marginBottom: '12px',
                }}
              >
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    color: '#94a3b8',
                    textTransform: 'uppercase',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {match.league_name}
                </span>
                {renderStatusBadge(match)}
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0, 1fr) auto minmax(0, 1fr)',
                  alignItems: 'center',
                  gap: '12px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    gap: '10px',
                    fontWeight: 700,
                    fontSize: '15px',
                    minWidth: 0,
                  }}
                >
                  <span
                    style={{
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {match.home_team}
                  </span>
                  {match.home_logo && (
                    <img
                      src={match.home_logo}
                      alt={match.home_team}
                      style={{ width: '26px', height: '26px', objectFit: 'contain', flexShrink: 0 }}
                    />
                  )}
                </div>

                <div
                  style={{
                    padding: '6px 14px',
                    borderRadius: '9px',
                    background: isDark ? '#0b1120' : '#f1f5f9',
                    border: '1px solid',
                    borderColor:
                      match.status === 'LIVE'
                        ? 'rgba(239, 68, 68, 0.5)'
                        : isDark
                          ? '#26344d'
                          : '#cbd5e1',
                    fontWeight: 800,
                    fontSize: '16px',
                    color: match.status === 'LIVE' ? '#f87171' : '#38bdf8',
                    minWidth: '68px',
                    textAlign: 'center',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {match.status !== 'SCHEDULED' &&
                  match.home_score !== null &&
                  match.away_score !== null
                    ? `${match.home_score} - ${match.away_score}`
                    : 'vs'}
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'flex-start',
                    gap: '10px',
                    fontWeight: 700,
                    fontSize: '15px',
                    minWidth: 0,
                  }}
                >
                  {match.away_logo && (
                    <img
                      src={match.away_logo}
                      alt={match.away_team}
                      style={{ width: '26px', height: '26px', objectFit: 'contain', flexShrink: 0 }}
                    />
                  )}
                  <span
                    style={{
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {match.away_team}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
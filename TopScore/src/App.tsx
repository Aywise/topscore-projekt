import React, { useState } from 'react';
import { MatchesList } from './components/MatchesList';

export function App() {
  const [user, setUser] = useState<{ id: number; email: string; name: string } | null>(null);
  const [isRegistering, setIsRegistering] = useState<boolean>(false);
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  const isDark = theme === 'dark';

  const neonLogoStyle = (size: string): React.CSSProperties => ({
    margin: 0,
    fontSize: size,
    fontWeight: 900,
    letterSpacing: '-0.03em',
    color: isDark ? '#e0f2fe' : '#0284c7',
    textShadow: isDark
      ? '0 0 6px rgba(125, 211, 252, 0.92), 0 0 15px rgba(56, 189, 248, 0.8), 0 0 30px rgba(14, 165, 233, 0.58)'
      : '0 0 8px rgba(56, 189, 248, 0.42), 0 0 18px rgba(14, 165, 233, 0.22)',
    userSelect: 'none',
  });

  const authInputStyle: React.CSSProperties = {
    width: '100%',
    padding: '12px 15px',
    borderRadius: '12px',
    border: isDark
      ? '1px solid rgba(255, 255, 255, 0.16)'
      : '1px solid rgba(15, 23, 42, 0.12)',
    background: isDark ? 'rgba(15, 23, 42, 0.5)' : 'rgba(255, 255, 255, 0.68)',
    color: isDark ? '#f8fafc' : '#0f172a',
    fontSize: '14px',
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'border-color 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease',
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const endpoint = isRegistering ? '/api/auth/register' : '/api/auth/login';

    try {
      const res = await fetch(`http://localhost:5000${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name }),
      });
      const data = await res.json();

      if (!data.success) {
        setError(data.message || 'Wystąpił błąd');
        return;
      }

      if (isRegistering) {
        alert('Rejestracja udana! Zaloguj się na swoje konto.');
        setIsRegistering(false);
        setPassword('');
      } else {
        setUser(data.user);
      }
    } catch {
      setError('Błąd połączenia z serwerem (sprawdź, czy backend działa na porcie 5000).');
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div
        style={{
          minHeight: '100vh',
          width: '100%',
          background: isDark
            ? 'linear-gradient(135deg, #070d1b 0%, #111f42 52%, #19183b 100%)'
            : 'linear-gradient(135deg, #eff6ff 0%, #e0f2fe 52%, #eef2ff 100%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px 16px',
          boxSizing: 'border-box',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '420px',
            display: 'flex',
            justifyContent: 'flex-end',
            marginBottom: '12px',
          }}
        >
          <button
            type="button"
            onClick={toggleTheme}
            style={{
              padding: '8px 15px',
              background: isDark ? 'rgba(15, 23, 42, 0.58)' : 'rgba(255, 255, 255, 0.72)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
              color: isDark ? '#f1f5f9' : '#1e293b',
              border: isDark
                ? '1px solid rgba(255, 255, 255, 0.16)'
                : '1px solid rgba(255, 255, 255, 0.9)',
              borderRadius: '999px',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '13px',
            }}
          >
            {isDark ? '☀️ Jasny' : '🌙 Ciemny'}
          </button>
        </div>

        <div
          style={{
            width: '100%',
            maxWidth: '420px',
            padding: 'clamp(28px, 6vw, 42px) clamp(22px, 6vw, 38px)',
            background: isDark
              ? 'linear-gradient(145deg, rgba(30, 41, 59, 0.62) 0%, rgba(15, 23, 42, 0.48) 100%)'
              : 'linear-gradient(145deg, rgba(255, 255, 255, 0.68) 0%, rgba(255, 255, 255, 0.42) 100%)',
            backdropFilter: 'blur(22px)',
            WebkitBackdropFilter: 'blur(22px)',
            borderRadius: '26px',
            border: isDark
              ? '1px solid rgba(255, 255, 255, 0.16)'
              : '1px solid rgba(255, 255, 255, 0.9)',
            boxShadow: isDark
              ? '0 24px 60px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.14)'
              : '0 24px 60px rgba(15, 23, 42, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
            boxSizing: 'border-box',
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: '26px' }}>
            <h1 style={neonLogoStyle('34px')}>TopScore</h1>
            <p
              style={{
                margin: '8px 0 0 0',
                fontSize: '14px',
                color: isDark ? '#cbd5e1' : '#475569',
              }}
            >
              {isRegistering
                ? 'Utwórz konto, aby śledzić wyniki na żywo'
                : 'Zaloguj się do swojego panelu piłkarskiego'}
            </p>
          </div>

          {error && (
            <div
              style={{
                padding: '11px 14px',
                background: 'rgba(239, 68, 68, 0.16)',
                border: '1px solid rgba(239, 68, 68, 0.5)',
                color: isDark ? '#fca5a5' : '#b91c1c',
                borderRadius: '12px',
                marginBottom: '18px',
                fontSize: '13px',
                textAlign: 'center',
                fontWeight: 600,
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleAuth} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {isRegistering && (
              <div>
                <label
                  style={{
                    display: 'block',
                    marginBottom: '6px',
                    fontSize: '12px',
                    fontWeight: 700,
                    letterSpacing: '0.04em',
                    textTransform: 'uppercase',
                    color: isDark ? '#cbd5e1' : '#334155',
                  }}
                >
                  Imię
                </label>
                <input
                  type="text"
                  placeholder="Twoje imię"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  style={authInputStyle}
                />
              </div>
            )}

            <div>
              <label
                style={{
                  display: 'block',
                  marginBottom: '6px',
                  fontSize: '12px',
                  fontWeight: 700,
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                  color: isDark ? '#cbd5e1' : '#334155',
                }}
              >
                Adres e-mail
              </label>
              <input
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={authInputStyle}
              />
            </div>

            <div>
              <label
                style={{
                  display: 'block',
                  marginBottom: '6px',
                  fontSize: '12px',
                  fontWeight: 700,
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                  color: isDark ? '#cbd5e1' : '#334155',
                }}
              >
                Hasło
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  style={{ ...authInputStyle, paddingRight: '44px' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Pokaż lub ukryj hasło"
                  style={{
                    position: 'absolute',
                    right: '10px',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    color: isDark ? '#cbd5e1' : '#64748b',
                    fontSize: '15px',
                    padding: '4px',
                  }}
                >
                  {showPassword ? '🙈' : '👁'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              style={{
                marginTop: '6px',
                width: '100%',
                padding: '13px 16px',
                background: 'linear-gradient(90deg, #6366f1 0%, #3b82f6 100%)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '12px',
                fontWeight: 700,
                fontSize: '15px',
                cursor: submitting ? 'not-allowed' : 'pointer',
                opacity: submitting ? 0.75 : 1,
                boxShadow: '0 10px 24px rgba(59, 130, 246, 0.35)',
              }}
            >
              {submitting
                ? 'Proszę czekać...'
                : isRegistering
                  ? 'Zarejestruj się'
                  : 'Zaloguj się'}
            </button>
          </form>

          <div
            style={{
              textAlign: 'center',
              marginTop: '22px',
              fontSize: '13px',
              color: isDark ? '#cbd5e1' : '#475569',
            }}
          >
            {isRegistering ? 'Masz już konto?' : 'Nie masz konta?'}{' '}
            <span
              onClick={() => {
                setIsRegistering(!isRegistering);
                setError('');
              }}
              style={{
                color: isDark ? '#7dd3fc' : '#2563eb',
                cursor: 'pointer',
                fontWeight: 700,
              }}
            >
              {isRegistering ? 'Zaloguj się' : 'Utwórz konto'}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100%',
        background: isDark ? '#0b1120' : '#f1f5f9',
        color: isDark ? '#f8fafc' : '#0f172a',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <header
        style={{
          width: '100%',
          position: 'sticky',
          top: 0,
          zIndex: 10,
          background: isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(255, 255, 255, 0.88)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderBottom: '1px solid',
          borderColor: isDark ? 'rgba(148, 163, 184, 0.16)' : '#e2e8f0',
          padding: '14px clamp(16px, 4vw, 32px)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <h1 style={neonLogoStyle('23px')}>TopScore</h1>
          <span
            style={{
              fontSize: '11px',
              fontWeight: 700,
              padding: '3px 8px',
              borderRadius: '999px',
              background: isDark ? 'rgba(56, 189, 248, 0.14)' : 'rgba(2, 132, 199, 0.1)',
              color: isDark ? '#7dd3fc' : '#0284c7',
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
            }}
          >
            Football
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '10px',
            fontSize: '14px',
          }}
        >
          <button
            type="button"
            onClick={toggleTheme}
            style={{
              padding: '7px 12px',
              background: isDark ? '#1e293b' : '#e2e8f0',
              color: isDark ? '#f8fafc' : '#0f172a',
              border: isDark ? '1px solid #334155' : '1px solid #cbd5e1',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '12px',
            }}
          >
            {isDark ? '☀️ Jasny' : '🌙 Ciemny'}
          </button>

          <span
            style={{
              padding: '6px 11px',
              borderRadius: '8px',
              background: isDark ? 'rgba(30, 41, 59, 0.7)' : '#f8fafc',
              border: isDark ? '1px solid #334155' : '1px solid #e2e8f0',
              fontSize: '13px',
              whiteSpace: 'nowrap',
            }}
          >
            Witaj, <b>{user.name}</b>
          </span>

          <button
            type="button"
            onClick={() => setUser(null)}
            style={{
              padding: '7px 13px',
              background: '#ef4444',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '12px',
            }}
          >
            Wyloguj
          </button>
        </div>
      </header>

      <main style={{ width: '100%', flex: 1 }}>
        <MatchesList theme={theme} />
      </main>
    </div>
  );
}

export default App;
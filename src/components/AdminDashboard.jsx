import React, { useState, useEffect } from 'react';
import { auth, db } from '../config/firebase';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { collection, query, onSnapshot, orderBy } from 'firebase/firestore';
import ResolveIssueModal from './ResolveIssueModal';
import { MOCK_ISSUES } from '../config/mockData';
import { AlertTriangle, CheckCircle, Clock, Shield, LogOut, Search, Filter } from 'lucide-react';

const SEVERITY_COLORS = {
  1: { bg: 'rgba(16,185,129,0.15)', text: '#10b981', label: 'Low' },
  2: { bg: 'rgba(251,191,36,0.15)', text: '#fbbf24', label: 'Minor' },
  3: { bg: 'rgba(245,158,11,0.15)', text: '#f59e0b', label: 'Moderate' },
  4: { bg: 'rgba(239,68,68,0.15)', text: '#ef4444', label: 'High' },
  5: { bg: 'rgba(220,38,38,0.2)', text: '#dc2626', label: 'Critical' },
};

const STATUS_CONFIG = {
  reported:    { color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', label: 'Reported',    icon: <Clock size={12} /> },
  in_progress: { color: '#3b82f6', bg: 'rgba(59,130,246,0.12)', label: 'In Progress', icon: <Shield size={12} /> },
  resolved:    { color: '#10b981', bg: 'rgba(16,185,129,0.12)', label: 'Resolved',    icon: <CheckCircle size={12} /> },
};

function StatCard({ label, value, icon, color }) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.04)',
      border: '1px solid rgba(255,255,255,0.08)',
      borderRadius: 16,
      padding: '1.25rem 1.5rem',
      display: 'flex',
      alignItems: 'center',
      gap: '1rem',
    }}>
      <div style={{
        width: 44, height: 44, borderRadius: 12,
        background: `${color}22`,
        border: `1px solid ${color}44`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color,
      }}>
        {icon}
      </div>
      <div>
        <div style={{ fontSize: '1.75rem', fontWeight: 700, lineHeight: 1, color: '#f4f4f0' }}>{value}</div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>{label}</div>
      </div>
    </div>
  );
}

function IssueCard({ issue, onVerify }) {
  const sev = SEVERITY_COLORS[issue.severity] || SEVERITY_COLORS[3];
  const status = STATUS_CONFIG[issue.status] || STATUS_CONFIG['reported'];

  return (
    <div style={{
      background: 'rgba(255,255,255,0.04)',
      border: '1px solid rgba(255,255,255,0.07)',
      borderRadius: 20,
      overflow: 'hidden',
      transition: 'border-color 0.2s, transform 0.2s',
      cursor: 'default',
    }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(212,175,55,0.3)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)'; e.currentTarget.style.transform = 'translateY(0)'; }}
    >
      {/* Image */}
      <div style={{ position: 'relative', height: 180, overflow: 'hidden' }}>
        <img
          src={issue.imageUrl}
          alt={issue.title}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          onError={e => { e.target.style.display = 'none'; }}
        />
        {/* Gradient overlay */}
        <div style={{
          position: 'absolute', inset: 0,
          background: 'linear-gradient(to top, rgba(18,18,18,0.85) 0%, transparent 50%)',
        }} />
        {/* Status badge */}
        <div style={{
          position: 'absolute', top: 12, right: 12,
          background: status.bg,
          border: `1px solid ${status.color}44`,
          color: status.color,
          borderRadius: 20,
          padding: '3px 10px',
          fontSize: '0.7rem',
          fontWeight: 600,
          letterSpacing: '0.05em',
          textTransform: 'uppercase',
          display: 'flex', alignItems: 'center', gap: 4,
          backdropFilter: 'blur(8px)',
        }}>
          {status.icon} {status.label}
        </div>
        {/* Severity badge */}
        <div style={{
          position: 'absolute', top: 12, left: 12,
          background: sev.bg,
          border: `1px solid ${sev.text}44`,
          color: sev.text,
          borderRadius: 20,
          padding: '3px 10px',
          fontSize: '0.7rem',
          fontWeight: 700,
          backdropFilter: 'blur(8px)',
        }}>
          SEV {issue.severity}
        </div>
      </div>

      {/* Body */}
      <div style={{ padding: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: '#f4f4f0', lineHeight: 1.3, flex: 1 }}>
            {issue.title}
          </h3>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <span style={{
            fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em',
            color: 'var(--primary)', background: 'rgba(212,175,55,0.1)',
            padding: '2px 8px', borderRadius: 20, border: '1px solid rgba(212,175,55,0.2)'
          }}>
            {issue.category}
          </span>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
            · {issue.upvotes || 0} upvotes
          </span>
        </div>

        {issue.description && (
          <p style={{
            fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1rem',
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
            lineHeight: 1.5,
          }}>
            {issue.description}
          </p>
        )}

        {issue.status !== 'resolved' && (
          <button
            onClick={() => onVerify(issue)}
            style={{
              width: '100%',
              padding: '0.65rem 1rem',
              borderRadius: 12,
              border: '1px solid rgba(212,175,55,0.4)',
              background: 'linear-gradient(135deg, rgba(212,175,55,0.15), rgba(139,92,246,0.1))',
              color: '#f4f4f0',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
              letterSpacing: '0.04em',
              transition: 'all 0.2s',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'linear-gradient(135deg, rgba(212,175,55,0.3), rgba(139,92,246,0.2))'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'linear-gradient(135deg, rgba(212,175,55,0.15), rgba(139,92,246,0.1))'; }}
          >
            <CheckCircle size={14} /> Verify Resolution
          </button>
        )}
        {issue.status === 'resolved' && (
          <div style={{
            width: '100%', padding: '0.65rem 1rem', borderRadius: 12,
            background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)',
            color: '#10b981', fontSize: '0.8rem', fontWeight: 600,
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem',
          }}>
            <CheckCircle size={14} /> Resolved
          </div>
        )}
      </div>
    </div>
  );
}

function AdminDashboard({ user, setUser }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [issues, setIssues] = useState([]);
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  const isAdmin = user && !user.isAnonymous;

  useEffect(() => {
    if (!isAdmin) return;

    if (user?.isMock) {
      setIssues(MOCK_ISSUES);
      return;
    }

    const q = query(collection(db, 'issues'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snap) => {
      const data = [];
      snap.forEach(doc => data.push({ id: doc.id, ...doc.data() }));
      setIssues(data.length > 0 ? data : MOCK_ISSUES);
    }, (err) => {
      console.warn('Firestore failed, using mock fallback:', err);
      setIssues(MOCK_ISSUES);
    });

    return () => unsubscribe();
  }, [isAdmin, user]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      if (err.code === 'auth/configuration-not-found' || err.message.includes('configuration-not-found')) {
        if (setUser) {
          setUser({ uid: 'demo-admin', displayName: 'City Admin (Demo)', email: email || 'admin@localfix.com', photoURL: 'https://api.dicebear.com/7.x/bottts/svg?seed=admin', isAnonymous: false, isMock: true });
          return;
        }
      }
      setLoginError('Login failed. Check your credentials.');
    }
  };

  const handleLogout = () => {
    signOut(auth);
    if (setUser) setUser(null);
  };

  // ── Login Screen ──────────────────────────────────────────────────────────
  if (!isAdmin) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '2rem' }}>
        <div style={{
          width: '100%', maxWidth: 400,
          background: 'rgba(255,255,255,0.04)',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: 24, padding: '2.5rem',
          backdropFilter: 'blur(20px)',
        }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div style={{
              width: 56, height: 56, borderRadius: 16,
              background: 'rgba(212,175,55,0.15)', border: '1px solid rgba(212,175,55,0.3)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 1rem',
            }}>
              <Shield size={26} color="var(--primary)" />
            </div>
            <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 700 }}>City Admin Portal</h2>
            <p style={{ margin: '0.4rem 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Sign in to manage community reports</p>
          </div>

          {loginError && (
            <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 10, padding: '0.75rem 1rem', marginBottom: '1rem', fontSize: '0.85rem', color: '#ef4444' }}>
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="input-field" style={{ margin: 0 }} placeholder="admin@city.gov" required />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="input-field" style={{ margin: 0 }} placeholder="••••••••" required />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }}>Sign In</button>
          </form>

          <div style={{ position: 'relative', margin: '1.5rem 0', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.08)' }} />
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>or</span>
            <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.08)' }} />
          </div>

          <button
            type="button"
            onClick={() => setUser && setUser({ uid: 'demo-admin', displayName: 'City Admin (Demo)', email: 'admin@localfix.com', photoURL: 'https://api.dicebear.com/7.x/bottts/svg?seed=admin', isAnonymous: false, isMock: true })}
            style={{
              width: '100%', padding: '0.75rem', borderRadius: 12, cursor: 'pointer',
              background: 'rgba(212,175,55,0.08)', border: '1px solid rgba(212,175,55,0.3)',
              color: 'var(--primary)', fontSize: '0.85rem', fontWeight: 600,
              transition: 'all 0.2s',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(212,175,55,0.18)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(212,175,55,0.08)'; }}
          >
            ✦ Sign In with Demo Admin
          </button>
          <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '0.75rem', margin: '0.75rem 0 0' }}>
            Demo mode uses sample data. No Firebase required.
          </p>
        </div>
      </div>
    );
  }

  // ── Filtered Issues ───────────────────────────────────────────────────────
  const filtered = issues.filter(issue => {
    const matchSearch = issue.title.toLowerCase().includes(search.toLowerCase()) ||
      issue.category.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === 'all' || issue.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const total = issues.length;
  const resolved = issues.filter(i => i.status === 'resolved').length;
  const inProgress = issues.filter(i => i.status === 'in_progress').length;
  const critical = issues.filter(i => i.isCritical || i.severity >= 5).length;

  // ── Dashboard ─────────────────────────────────────────────────────────────
  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: '1.5rem' }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700 }}>Admin Dashboard</h2>
          <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Welcome, {user.displayName || 'Admin'} {user.isMock && <span style={{ color: 'var(--primary)', marginLeft: 4 }}>· Demo Mode</span>}
          </p>
        </div>
        <button
          onClick={handleLogout}
          style={{
            display: 'flex', alignItems: 'center', gap: '0.4rem',
            padding: '0.5rem 1rem', borderRadius: 10, cursor: 'pointer',
            background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)',
            color: '#ef4444', fontSize: '0.8rem', fontWeight: 600, transition: 'all 0.2s',
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.18)'}
          onMouseLeave={e => e.currentTarget.style.background = 'rgba(239,68,68,0.08)'}
        >
          <LogOut size={15} /> Logout
        </button>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
        <StatCard label="Total Reports"  value={total}      icon={<Shield size={20} />}       color="#d4af37" />
        <StatCard label="Resolved"       value={resolved}   icon={<CheckCircle size={20} />}  color="#10b981" />
        <StatCard label="In Progress"    value={inProgress} icon={<Clock size={20} />}         color="#3b82f6" />
        <StatCard label="Critical"       value={critical}   icon={<AlertTriangle size={20} />} color="#ef4444" />
      </div>

      {/* Search & Filter Bar */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 200, position: 'relative' }}>
          <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="text"
            placeholder="Search issues..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="input-field"
            style={{ margin: 0, paddingLeft: '2.25rem', width: '100%', boxSizing: 'border-box' }}
          />
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <Filter size={15} style={{ color: 'var(--text-muted)' }} />
          {['all', 'reported', 'in_progress', 'resolved'].map(s => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              style={{
                padding: '0.45rem 0.9rem', borderRadius: 8, cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600,
                border: filterStatus === s ? '1px solid var(--primary)' : '1px solid rgba(255,255,255,0.1)',
                background: filterStatus === s ? 'rgba(212,175,55,0.15)' : 'rgba(255,255,255,0.04)',
                color: filterStatus === s ? 'var(--primary)' : 'var(--text-muted)',
                textTransform: 'capitalize', transition: 'all 0.15s',
              }}
            >
              {s === 'in_progress' ? 'In Progress' : s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Issues Grid */}
      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
          <Shield size={40} style={{ marginBottom: '1rem', opacity: 0.4 }} />
          <p>No issues match your filters.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
          {filtered.map(issue => (
            <IssueCard key={issue.id} issue={issue} onVerify={setSelectedIssue} />
          ))}
        </div>
      )}

      {/* Modal */}
      {selectedIssue && (
        <ResolveIssueModal
          issue={selectedIssue}
          onClose={() => setSelectedIssue(null)}
          isMock={user?.isMock}
        />
      )}
    </div>
  );
}

export default AdminDashboard;

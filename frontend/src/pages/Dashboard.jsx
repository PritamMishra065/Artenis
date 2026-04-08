import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/apiClient';
import {
  LogOut, LayoutDashboard, GitBranch, GitCommit,
  ChevronRight, ChevronLeft, Zap, Layers, Tag,
  Plus, Minus, RefreshCw, ExternalLink
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';

// ─── Category Metadata ───────────────────────────────────────────────────────
const CATEGORY_META = {
  Feature:     { color: '#10B981', bg: 'rgba(16,185,129,0.12)',  border: 'rgba(16,185,129,0.3)',  emoji: '✨' },
  Bug:         { color: '#EF4444', bg: 'rgba(239,68,68,0.12)',   border: 'rgba(239,68,68,0.3)',   emoji: '🐛' },
  UI:          { color: '#F59E0B', bg: 'rgba(245,158,11,0.12)',  border: 'rgba(245,158,11,0.3)',  emoji: '🎨' },
  Test:        { color: '#8B5CF6', bg: 'rgba(139,92,246,0.12)', border: 'rgba(139,92,246,0.3)', emoji: '🧪' },
  Performance: { color: '#06B6D4', bg: 'rgba(6,182,212,0.12)',  border: 'rgba(6,182,212,0.3)',  emoji: '⚡' },
  Refactor:    { color: '#F97316', bg: 'rgba(249,115,22,0.12)', border: 'rgba(249,115,22,0.3)', emoji: '🔧' },
  Docs:        { color: '#64748B', bg: 'rgba(100,116,139,0.12)',border: 'rgba(100,116,139,0.3)',emoji: '📝' },
  Chore:       { color: '#94A3B8', bg: 'rgba(148,163,184,0.12)',border: 'rgba(148,163,184,0.3)',emoji: '🔩' },
};

// ─── Onboard Slide ──────────────────────────────────────────────────────────
function OnboardSlide({ selectedRepo, provider, onNext }) {
  const [setupGuide, setSetupGuide] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (selectedRepo) fetchGuide();
  }, [selectedRepo, provider]);

  const fetchGuide = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await apiClient.post('/onboard/setup-guide', {
        repo_full_name: selectedRepo,
        provider,
      });
      setSetupGuide(res.data.setup_guide);
    } catch (err) {
      setError(`Request failed: ${err.response?.data?.message || err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-panel" style={{ padding: '2rem', minHeight: '480px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid var(--glass-border)' }}>
        <div>
          <h3 style={{ margin: 0 }}>Local Setup Guide</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '4px' }}>
            AI-generated from README.md
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button className="btn-logout" onClick={fetchGuide} title="Regenerate" style={{ padding: '8px' }}>
            <RefreshCw size={14} />
          </button>
          <button className="btn-primary" style={{ padding: '8px 16px', fontSize: '0.9rem' }} onClick={onNext}>
            Next <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem 0' }}>
          <div className="loader" style={{ margin: '0 auto 1.5rem' }} />
          <p style={{ color: 'var(--accent-color)' }}>{provider.toUpperCase()} is reading the README...</p>
        </div>
      ) : error ? (
        <div className="alert error">{error}</div>
      ) : (
        <div className="markdown-body" style={{ maxHeight: '520px', overflowY: 'auto', paddingRight: '8px' }}>
          <ReactMarkdown>{setupGuide || 'Click the refresh button to generate your setup guide.'}</ReactMarkdown>
        </div>
      )}
    </div>
  );
}

// ─── Commit Node (git tree item) ─────────────────────────────────────────────
function CommitNode({ commit, index, isLeft }) {
  const isSignificant = commit.additions + commit.deletions > 50;
  const dotColor = isSignificant ? 'var(--accent-color)' : '#475569';
  const dotGlow = isSignificant ? '0 0 10px rgba(88, 101, 242, 0.6)' : 'none';

  return (
    <div style={{
      display: 'flex',
      alignItems: 'flex-start',
      gap: '0',
      marginBottom: '2px',
      flexDirection: isLeft ? 'row' : 'row-reverse',
    }}>
      {/* Card */}
      <div style={{
        width: 'calc(50% - 28px)',
        background: 'rgba(22, 22, 35, 0.7)',
        border: `1px solid ${isSignificant ? 'rgba(88,101,242,0.4)' : 'var(--glass-border)'}`,
        borderRadius: '10px',
        padding: '12px 16px',
        position: 'relative',
      }}>
        {/* Arrow pointing to center */}
        <div style={{
          position: 'absolute',
          top: '14px',
          [isLeft ? 'right' : 'left']: '-8px',
          width: '8px',
          height: '8px',
          borderTop: '1px solid var(--glass-border)',
          borderRight: isLeft ? '1px solid var(--glass-border)' : 'none',
          borderLeft: isLeft ? 'none' : '1px solid var(--glass-border)',
          transform: isLeft ? 'rotate(45deg)' : 'rotate(-135deg)',
          background: 'rgba(22,22,35,0.9)',
        }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
          <code style={{ fontSize: '0.75rem', background: 'rgba(0,0,0,0.4)', padding: '2px 6px', borderRadius: '4px', color: 'var(--accent-color)' }}>
            {commit.sha}
          </code>
          {isSignificant && (
            <span style={{ fontSize: '0.7rem', background: 'rgba(88,101,242,0.15)', color: 'var(--accent-color)', padding: '1px 6px', borderRadius: '10px', border: '1px solid rgba(88,101,242,0.3)' }}>
              key commit
            </span>
          )}
        </div>
        <p style={{ margin: '0 0 8px', fontSize: '0.9rem', fontWeight: '500', color: 'var(--text-primary)', lineHeight: '1.4' }}>
          {commit.message}
        </p>
        <div style={{ display: 'flex', gap: '12px', fontSize: '0.78rem', color: 'var(--text-secondary)', alignItems: 'center', flexWrap: 'wrap' }}>
          <span>{commit.author}</span>
          <span>·</span>
          <span>{new Date(commit.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '3px', color: '#10B981' }}>
            <Plus size={10} />{commit.additions}
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '3px', color: '#EF4444' }}>
            <Minus size={10} />{commit.deletions}
          </span>
        </div>
        {commit.files_changed?.length > 0 && (
          <div style={{ marginTop: '8px', display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
            {commit.files_changed.slice(0, 4).map(f => (
              <span key={f} style={{ fontSize: '0.7rem', background: 'rgba(0,0,0,0.3)', padding: '2px 6px', borderRadius: '4px', color: '#94A3B8', fontFamily: 'monospace' }}>
                {f.split('/').pop()}
              </span>
            ))}
            {commit.files_changed.length > 4 && (
              <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>+{commit.files_changed.length - 4} more</span>
            )}
          </div>
        )}
      </div>

      {/* Center spine + dot */}
      <div style={{ width: '56px', display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0, paddingTop: '14px' }}>
        <div style={{
          width: '12px',
          height: '12px',
          borderRadius: '50%',
          background: dotColor,
          border: '2px solid var(--bg-deep)',
          boxShadow: dotGlow,
          zIndex: 1,
          transition: 'all 0.2s',
        }} />
      </div>
    </div>
  );
}

// ─── Explore Slide ───────────────────────────────────────────────────────────
function ExploreSlide({ selectedRepo, provider, onPrev, onNext }) {
  const [commits, setCommits] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (selectedRepo) fetchCommits();
  }, [selectedRepo, provider]);

  const fetchCommits = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await apiClient.post('/onboard/commit-analysis', {
        repo_full_name: selectedRepo,
        provider,
      });
      setCommits(res.data.commits || []);
      setAnalysis(res.data.analysis);
    } catch (err) {
      setError(`Request failed: ${err.response?.data?.message || err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-panel" style={{ padding: '2rem', minHeight: '480px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid var(--glass-border)' }}>
        <button className="btn-logout" onClick={onPrev}><ChevronLeft size={16} /> Back</button>
        <div style={{ textAlign: 'center' }}>
          <h3 style={{ margin: 0 }}>Commit History</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '4px' }}>Last 10 commits · AI analysis</p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn-logout" onClick={fetchCommits} title="Refresh" style={{ padding: '8px' }}>
            <RefreshCw size={14} />
          </button>
          <button className="btn-primary" style={{ padding: '8px 16px', fontSize: '0.9rem' }} onClick={onNext}>
            Next <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem 0' }}>
          <div className="loader" style={{ margin: '0 auto 1.5rem' }} />
          <p style={{ color: 'var(--accent-color)' }}>Fetching commits and analysing with {provider.toUpperCase()}...</p>
        </div>
      ) : error ? (
        <div className="alert error">{error}</div>
      ) : (
        <div style={{ display: 'flex', gap: '24px', flexDirection: 'column' }}>

          {/* AI Analysis Panel */}
          {analysis && (
            <div style={{ background: 'rgba(88,101,242,0.07)', border: '1px solid rgba(88,101,242,0.25)', borderRadius: '10px', padding: '1.2rem 1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', color: 'var(--accent-color)', fontWeight: '600' }}>
                <Zap size={16} /> AI Project Overview
              </div>
              <div className="markdown-body" style={{ fontSize: '0.9rem', maxHeight: '220px', overflowY: 'auto' }}>
                <ReactMarkdown>{analysis}</ReactMarkdown>
              </div>
            </div>
          )}

          {/* Git Tree */}
          {commits.length > 0 && (
            <div style={{ position: 'relative' }}>
              {/* Vertical spine */}
              <div style={{
                position: 'absolute',
                left: '50%',
                transform: 'translateX(-50%)',
                width: '2px',
                top: 0,
                bottom: 0,
                background: 'linear-gradient(to bottom, var(--accent-color), rgba(88,101,242,0.1))',
              }} />

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', paddingBottom: '16px' }}>
                {/* Top label */}
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '4px', zIndex: 1, position: 'relative' }}>
                  <span style={{ background: 'var(--accent-color)', color: '#fff', fontSize: '0.75rem', padding: '2px 12px', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <GitBranch size={11} /> main
                  </span>
                </div>

                {commits.map((commit, idx) => (
                  <CommitNode key={commit.sha} commit={commit} index={idx} isLeft={idx % 2 === 0} />
                ))}

                {/* Bottom label */}
                <div style={{ display: 'flex', justifyContent: 'center', marginTop: '4px', zIndex: 1, position: 'relative' }}>
                  <span style={{ background: 'rgba(0,0,0,0.4)', color: 'var(--text-secondary)', fontSize: '0.75rem', padding: '2px 12px', borderRadius: '10px', border: '1px solid var(--glass-border)' }}>
                    oldest of last 10
                  </span>
                </div>
              </div>
            </div>
          )}

        </div>
      )}
    </div>
  );
}

// ─── Classify Slide ──────────────────────────────────────────────────────────
function ClassifySlide({ selectedRepo, provider, onPrev }) {
  const [allCommits, setAllCommits] = useState([]);
  const [categories, setCategories] = useState([]);
  const [activeFilter, setActiveFilter] = useState('All');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (selectedRepo) fetchClassification();
  }, [selectedRepo, provider]);

  const fetchClassification = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await apiClient.post('/onboard/classify-commits', {
        repo_full_name: selectedRepo,
        provider,
      });
      setAllCommits(res.data.commits || []);
      setCategories(['All', ...(res.data.categories || [])]);
    } catch (err) {
      setError(`Request failed: ${err.response?.data?.message || err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const filtered = activeFilter === 'All'
    ? allCommits
    : allCommits.filter(c => c.category === activeFilter);

  // Count per category
  const counts = {};
  allCommits.forEach(c => { counts[c.category] = (counts[c.category] || 0) + 1; });

  const allCategories = ['All', ...Object.keys(CATEGORY_META)];

  return (
    <div className="glass-panel" style={{ padding: '2rem', minHeight: '480px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid var(--glass-border)' }}>
        <button className="btn-logout" onClick={onPrev}><ChevronLeft size={16} /> Back</button>
        <div style={{ textAlign: 'center' }}>
          <h3 style={{ margin: 0 }}>Commit Intelligence</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '4px' }}>AI-classified by type</p>
        </div>
        <button className="btn-logout" onClick={fetchClassification} title="Reanalyse" style={{ padding: '8px' }}>
          <RefreshCw size={14} />
        </button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem 0' }}>
          <div className="loader" style={{ margin: '0 auto 1.5rem' }} />
          <p style={{ color: 'var(--accent-color)' }}>{provider.toUpperCase()} is classifying commits...</p>
        </div>
      ) : error ? (
        <div className="alert error">{error}</div>
      ) : (
        <>
          {/* Category Filter Pills */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '24px' }}>
            {allCategories.map(cat => {
              const meta = CATEGORY_META[cat] || { color: 'var(--text-secondary)', bg: 'rgba(255,255,255,0.05)', border: 'var(--glass-border)', emoji: '📦' };
              const count = cat === 'All' ? allCommits.length : (counts[cat] || 0);
              const isActive = activeFilter === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setActiveFilter(cat)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '6px',
                    padding: '6px 14px',
                    borderRadius: '20px',
                    border: `1px solid ${isActive ? meta.color : meta.border}`,
                    background: isActive ? meta.bg : 'rgba(0,0,0,0.2)',
                    color: isActive ? meta.color : 'var(--text-secondary)',
                    cursor: 'pointer',
                    fontSize: '0.82rem',
                    fontWeight: isActive ? '600' : '400',
                    transition: 'all 0.2s ease',
                    transform: isActive ? 'translateY(-1px)' : 'none',
                    boxShadow: isActive ? `0 4px 12px ${meta.bg}` : 'none',
                  }}
                >
                  <span>{cat === 'All' ? '🗂️' : meta.emoji}</span>
                  {cat}
                  {count > 0 && (
                    <span style={{
                      background: isActive ? meta.color : 'rgba(255,255,255,0.1)',
                      color: isActive ? '#000' : 'var(--text-secondary)',
                      padding: '1px 6px', borderRadius: '10px', fontSize: '0.72rem', fontWeight: '600',
                    }}>{count}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Commit Cards Grid */}
          {filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
              <p>No commits in this category.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '480px', overflowY: 'auto', paddingRight: '4px' }}>
              {filtered.map(commit => {
                const meta = CATEGORY_META[commit.category] || CATEGORY_META['Chore'];
                return (
                  <div key={commit.sha} style={{
                    background: 'rgba(0,0,0,0.25)',
                    border: `1px solid ${meta.border}`,
                    borderLeft: `3px solid ${meta.color}`,
                    borderRadius: '10px',
                    padding: '14px 16px',
                    transition: 'all 0.2s ease',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = meta.bg; e.currentTarget.style.transform = 'translateX(3px)'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'rgba(0,0,0,0.25)'; e.currentTarget.style.transform = 'translateX(0)'; }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', flexWrap: 'wrap' }}>
                          <code style={{ fontSize: '0.72rem', background: 'rgba(0,0,0,0.4)', padding: '2px 7px', borderRadius: '4px', color: meta.color }}>{commit.sha}</code>
                          <span style={{ fontSize: '0.72rem', background: meta.bg, color: meta.color, padding: '2px 8px', borderRadius: '10px', border: `1px solid ${meta.border}`, fontWeight: '600' }}>
                            {meta.emoji} {commit.category}
                          </span>
                        </div>
                        <p style={{ margin: '0 0 8px', fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: '500', lineHeight: '1.4' }}>
                          {commit.message}
                        </p>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '0.78rem', color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
                          <span>{commit.author}</span>
                          <span>·</span>
                          <span>{new Date(commit.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                          <span style={{ color: '#10B981', display: 'flex', alignItems: 'center', gap: '2px' }}><Plus size={10} />{commit.additions}</span>
                          <span style={{ color: '#EF4444', display: 'flex', alignItems: 'center', gap: '2px' }}><Minus size={10} />{commit.deletions}</span>
                        </div>
                        {commit.files_changed?.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '8px' }}>
                            {commit.files_changed.map(f => (
                              <span key={f} style={{ fontSize: '0.68rem', background: 'rgba(0,0,0,0.3)', padding: '2px 7px', borderRadius: '4px', color: 'var(--text-secondary)', fontFamily: 'monospace' }}>
                                {f.split('/').pop()}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      {commit.url && (
                        <a href={commit.url} target="_blank" rel="noopener noreferrer"
                          style={{ color: 'var(--text-secondary)', flexShrink: 0, marginTop: '2px' }}
                          onMouseEnter={e => e.currentTarget.style.color = 'var(--accent-color)'}
                          onMouseLeave={e => e.currentTarget.style.color = 'var(--text-secondary)'}
                        >
                          <ExternalLink size={14} />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────
export default function Dashboard() {
  const navigate = useNavigate();
  const [selectedRepo, setSelectedRepo] = useState(null);
  const [provider, setProvider] = useState('gemini');
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const repoName = localStorage.getItem('selected_repo_name');
    if (!repoName) { navigate('/get-started'); return; }
    setSelectedRepo(repoName);
  }, [navigate]);

  const handleLogout = async () => {
    try { await apiClient.post('/auth/logout'); } catch (e) { /* silent */ }
    localStorage.clear();
    navigate('/');
  };

  const slides = [
    { title: 'Onboard', icon: <Zap size={15} /> },
    { title: 'Explore',  icon: <GitCommit size={15} /> },
    { title: 'Classify', icon: <Tag size={15} /> },
  ];

  return (
    <div className="dashboard-wrapper">

      {/* ── Top Bar ── */}
      <div className="dashboard-topbar">
        <div className="topbar-section">
          <div className="topbar-field">
            <LayoutDashboard size={15} color="var(--accent-color)" />
            <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Mission Control</span>
          </div>
          <div className="topbar-field">
            <GitBranch size={15} color="#10B981" />
            <span style={{ fontSize: '0.85rem', maxWidth: '220px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{selectedRepo}</span>
          </div>
        </div>

        <div className="topbar-section">
          <div className="topbar-field">
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>AI Model:</label>
            <select className="provider-select" value={provider} onChange={e => setProvider(e.target.value)}>
              <option value="gemini">Gemini 1.5 Flash</option>
              <option value="groq">Groq (Llama 3.1)</option>
            </select>
          </div>
          <button onClick={handleLogout} className="btn-logout" title="Logout">
            <LogOut size={15} />
          </button>
        </div>
      </div>

      {/* ── Timeline Steps ── */}
      <div className="timeline-header">
        {slides.map((slide, idx) => (
          <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0' }}>
            <div className={`timeline-step ${currentSlide === idx ? 'active' : ''}`} onClick={() => setCurrentSlide(idx)}>
              {slide.icon}&nbsp;{slide.title}
            </div>
            {idx < slides.length - 1 && <div className="timeline-line" />}
          </div>
        ))}
      </div>

      {/* ── Slider ── */}
      <div className="timeline-container">
        <div className="timeline-slider" style={{ transform: `translateX(-${currentSlide * 33.3333}%)` }}>

          {/* Slide 1: Onboard */}
          <div className="timeline-slide">
            <OnboardSlide selectedRepo={selectedRepo} provider={provider} onNext={() => setCurrentSlide(1)} />
          </div>

          {/* Slide 2: Explore/Commits */}
          <div className="timeline-slide">
            <ExploreSlide selectedRepo={selectedRepo} provider={provider} onPrev={() => setCurrentSlide(0)} onNext={() => setCurrentSlide(2)} />
          </div>

          {/* Slide 3: Classify */}
          <div className="timeline-slide">
            <ClassifySlide selectedRepo={selectedRepo} provider={provider} onPrev={() => setCurrentSlide(1)} />
          </div>

        </div>
      </div>
    </div>
  );
}

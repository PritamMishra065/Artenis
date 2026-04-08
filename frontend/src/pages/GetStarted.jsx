import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import apiClient from '../api/apiClient';
import { Rocket, GitBranch, ArrowRight } from 'lucide-react';

export default function GetStarted() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [repos, setRepos] = useState([]);

  useEffect(() => {
    // 1. Process URL tokens if redirected from Backend GitHub OAuth
    const accessToken = searchParams.get('access_token');
    const refreshToken = searchParams.get('refresh_token');
    const userId = searchParams.get('user_id');

    if (accessToken && refreshToken && userId) {
      localStorage.setItem('access_token', accessToken);
      localStorage.setItem('refresh_token', refreshToken);
      localStorage.setItem('user_id', userId);

      // Clean the URL
      window.history.replaceState({}, document.title, '/get-started');
    }

    // 2. Fetch Repos
    const fetchRepos = async () => {
      const storedToken = localStorage.getItem('access_token');
      if (!storedToken) {
        navigate('/?error=unauthorized&message=Please+log+in+first');
        return;
      }

      try {
        setLoading(true);
        const res = await apiClient.get('/users/me/repos');
        setRepos(res.data.repos || []);
      } catch (err) {
        console.error('Failed to fetch repos:', err);
        setError('Failed to load repositories. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchRepos();
  }, [searchParams, navigate]);

  const selectRepo = (repo) => {
    localStorage.setItem('selected_repo_id', repo.id);
    localStorage.setItem('selected_repo_name', repo.full_name);
    navigate('/dashboard');
  };

  if (loading) {
    return (
      <div className="loader-wrapper">
        <div className="loader"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert error" style={{ margin: '2rem auto', maxWidth: '600px' }}>
        <span>{error}</span>
      </div>
    );
  }

  return (
    <div className="dashboard-wrapper">
      <header className="dashboard-header" style={{ justifyContent: 'center' }}>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '2rem' }}>
          <Rocket size={28} color="var(--accent-color)" /> Get Started
        </h2>
      </header>

      <section className="dashboard-content" style={{ marginTop: '2rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h3 style={{ color: 'var(--text-primary)', fontSize: '1.5rem', marginBottom: '0.5rem' }}>Select a Repository</h3>
          <p style={{ color: 'var(--text-secondary)' }}>Choose a target to begin your mission in the deep space universe.</p>
        </div>
        
        <div className="users-grid">
          {repos.length === 0 ? (
            <p style={{ gridColumn: '1 / -1', textAlign: 'center', color: 'var(--text-secondary)' }}>No repositories found.</p>
          ) : (
            repos.map((repo) => (
              <div 
                key={repo.id} 
                className="glass-panel user-card" 
                style={{ cursor: 'pointer', transition: 'all 0.3s ease' }}
                onClick={() => selectRepo(repo)}
                onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
                onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
              >
                <div className="user-card-header" style={{ marginBottom: '16px' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <GitBranch size={20} color="var(--accent-color)" />
                  </div>
                  <div className="user-info">
                    <h3 style={{ fontSize: '1.1rem', wordBreak: 'break-word' }}>{repo.name}</h3>
                    <p>{repo.private ? 'Private' : 'Public'}</p>
                  </div>
                </div>
                
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '20px', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {repo.description || 'No description provided.'}
                  </p>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-color)', fontWeight: '500', fontSize: '0.9rem' }}>
                    Initialize Mission <ArrowRight size={16} />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import apiClient from '../api/apiClient';
import { LogOut, Rocket, Users as UsersIcon, MapPin, Building, GitPullRequest } from 'lucide-react';

export default function Dashboard() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [me, setMe] = useState(null);
  const [users, setUsers] = useState([]);

  useEffect(() => {
    // 1. Process URL tokens if redirected from Backend GitHub OAuth
    const accessToken = searchParams.get('access_token');
    const refreshToken = searchParams.get('refresh_token');
    const userId = searchParams.get('user_id');

    if (accessToken && refreshToken && userId) {
      localStorage.setItem('access_token', accessToken);
      localStorage.setItem('refresh_token', refreshToken);
      localStorage.setItem('user_id', userId);

      // Clean the URL so tokens aren't just sitting there
      window.history.replaceState({}, document.title, '/dashboard');
    }

    // 2. Initial Data Fetch
    const checkAuthAndFetchData = async () => {
      const storedToken = localStorage.getItem('access_token');
      if (!storedToken) {
        navigate('/?error=unauthorized&message=Please+log+in+first');
        return;
      }

      try {
        setLoading(true);
        // Fetch current user
        const meRes = await apiClient.get('/auth/me');
        setMe(meRes.data.user);

        // Fetch all users
        const usersRes = await apiClient.get('/users/');
        setUsers(usersRes.data.users);
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err);
        setError('Failed to load universe data. Make sure you are authenticated.');
      } finally {
        setLoading(false);
      }
    };

    checkAuthAndFetchData();
  }, [searchParams, navigate]);

  const handleLogout = async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch (e) {
      console.warn("Logout ping failed", e);
    }
    localStorage.clear();
    navigate('/');
  };

  if (loading) {
    return (
      <div className="loader-wrapper">
        <div className="loader"></div>
      </div>
    );
  }

  if (error && !me) {
    return (
      <div className="alert error">
        <span>{error}</span>
      </div>
    );
  }

  return (
    <div className="dashboard-wrapper">
      <header className="dashboard-header">
        <div className="user-profile">
          <img 
            src={me?.github_avatar_url || 'https://github.com/ghost.png'} 
            alt="My Avatar" 
            className="avatar" 
          />
          <div>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              Welcome, {me?.github_name || me?.github_login} <Rocket size={20} color="var(--accent-color)" />
            </h2>
            <p style={{ color: 'var(--text-secondary)' }}>Commander of the Fleet</p>
          </div>
        </div>
        <button onClick={handleLogout} className="btn-logout">
          <LogOut size={16} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
          Disconnect
        </button>
      </header>

      <section className="dashboard-content">
        <h3 style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <UsersIcon size={24} /> Known Universe Users
        </h3>
        
        <div className="users-grid">
          {users.map((u) => (
            <div key={u.id} className="glass-panel user-card">
              <div className="user-card-header">
                <img src={u.github_avatar_url || 'https://github.com/ghost.png'} alt={u.github_login} />
                <div className="user-info">
                  <h3>{u.github_name || u.github_login}</h3>
                  <p>@{u.github_login}</p>
                </div>
              </div>
              
              <div style={{ flex: 1 }}>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '12px' }}>
                  {u.github_bio || 'No bio provided.'}
                </p>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                  {u.github_location && (
                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><MapPin size={14} /> {u.github_location}</span>
                  )}
                  {u.github_company && (
                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Building size={14} /> {u.github_company}</span>
                  )}
                </div>
              </div>

              <div className="user-stats">
                <div className="stat-item">
                  <span className="stat-value">{u.github_followers}</span>
                  <span className="stat-label">Followers</span>
                </div>
                <div className="stat-item" style={{marginLeft: 'auto'}}>
                  <span className="stat-value">{u.github_public_repos}</span>
                  <span className="stat-label">Repos</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

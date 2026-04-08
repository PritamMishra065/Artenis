import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';

export default function Login() {
  const [searchParams] = useSearchParams();
  const [errorMessage, setErrorMessage] = useState(null);

  useEffect(() => {
    // Pick up error messages from backend redirects (e.g. user denied access)
    const error = searchParams.get('error');
    const message = searchParams.get('message');
    if (error) {
      setErrorMessage(message || 'An error occurred during authentication.');
      // Clear URL params without reloading the page
      window.history.replaceState({}, document.title, '/');
    }
  }, [searchParams]);

  const handleGitHubLogin = () => {
    // Redirect to the backend OAuth initialization route
    window.location.href = 'http://localhost:5000/api/auth/github/login';
  };

  return (
    <div className="login-wrapper">
      <div className="glass-panel login-card">
        <h1>Connect Gateway</h1>
        <p>Authenticate with your GitHub account to access the deep space universe dashboard.</p>
        
        {errorMessage && (
          <div className="alert error">
            <AlertCircle size={18} />
            <span>{errorMessage}</span>
          </div>
        )}

        <button className="btn-primary" onClick={handleGitHubLogin}>
          <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-github"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.2c3-.3 6-1.5 6-6.5a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 5 3 6.2 6 6.5a4.8 4.8 0 0 0-1 3.2v4"></path></svg>
          <span>Connect with GitHub</span>
        </button>
      </div>
    </div>
  );
}

import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import GetStarted from './pages/GetStarted';

function App() {
  return (
    <>
      <div className="stars-container"></div>
      <div className="page-container">
        <Router>
          <Routes>
            <Route path="/" element={<Login />} />
            <Route path="/get-started" element={<GetStarted />} />
            <Route path="/dashboard" element={<Dashboard />} />
          </Routes>
        </Router>
      </div>
    </>
  );
}

export default App;

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, BACKEND_URL } from '../../context/AuthContext';
import { Search, ArrowRight } from 'lucide-react';

const BrowseProjects = () => {
  const { token } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchProjects = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${BACKEND_URL}/api/projects`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.message || 'Failed to retrieve open projects.');
        }
        setProjects(json.projects);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, [token]);

  const filteredProjects = projects.filter(project => {
    const searchLower = searchTerm.toLowerCase();
    return (
      project.title.toLowerCase().includes(searchLower) ||
      project.description.toLowerCase().includes(searchLower) ||
      project.category.toLowerCase().includes(searchLower) ||
      (project.requiredSkills && project.requiredSkills.some(skill => skill.toLowerCase().includes(searchLower)))
    );
  });

  return (
    <div className="container">
      <div className="page-header" style={{ marginBottom: '1.5rem' }}>
        <h1 className="page-title">Find Work & Open Projects</h1>
        <p className="page-subtitle">Submit competitive proposals to client posted projects.</p>
      </div>

      {/* Search Input */}
      <div className="card" style={{ padding: '1rem', marginBottom: '2rem' }}>
        <div style={{ position: 'relative' }}>
          <Search size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          <input 
            type="text" 
            className="form-control" 
            style={{ paddingLeft: '2.5rem' }}
            placeholder="Search open client projects by title, category, description, or skills..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {error && (
        <div style={{
          backgroundColor: 'var(--color-danger-light)',
          color: 'var(--color-danger)',
          border: '1px solid var(--color-danger)',
          padding: '1rem',
          borderRadius: 'var(--border-radius-md)',
          marginBottom: '1.5rem'
        }}>
          {error}
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem' }}>
          <p>Scanning open projects...</p>
        </div>
      ) : filteredProjects.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '4rem 2rem',
          backgroundColor: 'var(--bg-primary)',
          border: '1px dashed var(--border-color)',
          borderRadius: 'var(--border-radius-lg)'
        }}>
          <h3>No Open Projects Discovered</h3>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
            There are currently no active projects matching your query. Check back later!
          </p>
        </div>
      ) : (
        <div className="grid grid-2" style={{ gap: '1.5rem' }}>
          {filteredProjects.map((project) => (
            <div key={project._id} className="card" style={{ display: 'flex', flexDirection: 'column', padding: '1.75rem', height: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <span className="badge badge-active">{project.category}</span>
                <span style={{ fontWeight: 700, color: 'var(--primary-color)', fontSize: '1.15rem' }}>
                  ₹{Number(project.budget).toLocaleString()}
                </span>
              </div>

              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--secondary-color)' }}>
                {project.title}
              </h3>

              <p style={{ 
                color: 'var(--text-secondary)', 
                fontSize: '0.925rem', 
                lineHeight: 1.5, 
                marginBottom: '1.25rem',
                display: '-webkit-box',
                WebkitLineClamp: 3,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                minHeight: '4.5em'
              }}>
                {project.description}
              </p>

              {/* Skills required */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '1.5rem' }}>
                {project.requiredSkills && project.requiredSkills.map((skill, idx) => (
                  <span key={idx} className="badge" style={{ fontSize: '0.7rem', padding: '0.25rem 0.5rem', background: 'var(--bg-secondary)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)', borderRadius: '4px' }}>
                    {skill}
                  </span>
                ))}
              </div>

              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center', 
                borderTop: '1px solid var(--border-color)', 
                paddingTop: '1rem', 
                marginTop: 'auto',
                fontSize: '0.85rem',
                color: 'var(--text-secondary)'
              }}>
                <div>
                  <span>Deadline: <strong>{new Date(project.deadline).toLocaleDateString()}</strong></span>
                </div>
                <Link to={`/projects/${project._id}`} className="btn btn-primary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                  View Project <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default BrowseProjects;

import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth, BACKEND_URL } from '../../context/AuthContext';
import { Calendar, Briefcase, ArrowLeft } from 'lucide-react';

const ProjectDetails = () => {
  const { id } = useParams();
  const { token, user } = useAuth();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchProjectDetails = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${BACKEND_URL}/api/projects/${id}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.message || 'Failed to retrieve project details.');
        }
        setProject(json.project);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProjectDetails();
  }, [id, token]);

  if (loading) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '4rem' }}>
        <p>Loading project details...</p>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="container">
        <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', marginBottom: '1.5rem', fontWeight: 500 }}>
          <ArrowLeft size={16} /> Back to Listings
        </Link>
        <div style={{
          backgroundColor: 'var(--color-danger-light)',
          color: 'var(--color-danger)',
          border: '1px solid var(--color-danger)',
          padding: '1.5rem',
          borderRadius: 'var(--border-radius-md)'
        }}>
          <h3 style={{ fontWeight: 700, marginBottom: '0.5rem' }}>Failed to Load Project</h3>
          <p>{error || 'Project listing could not be found.'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: '850px' }}>
      <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', marginBottom: '1.5rem', fontWeight: 500 }}>
        <ArrowLeft size={16} /> Back to Listings
      </Link>

      <div className="card" style={{ padding: '2.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
          <div>
            <span className="badge badge-active" style={{ marginBottom: '0.75rem' }}>{project.category}</span>
            <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--secondary-color)', lineHeight: 1.2 }}>
              {project.title}
            </h1>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'block', fontWeight: 600 }}>Stated Budget</span>
            <span style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--primary-color)' }}>
              ₹{Number(project.budget).toLocaleString()}
            </span>
          </div>
        </div>

        {/* Highlight details box */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '1rem',
          backgroundColor: 'var(--bg-secondary)',
          borderRadius: 'var(--border-radius-md)',
          padding: '1.25rem',
          border: '1px solid var(--border-color)',
          marginBottom: '2rem'
        }} className="grid-responsive-layout">
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block' }}>Submission Deadline</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.25rem', fontWeight: 600 }}>
              <Calendar size={16} color="var(--primary-color)" />
              <span>{new Date(project.deadline).toLocaleDateString()}</span>
            </div>
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block' }}>Status</span>
            <div style={{ marginTop: '0.25rem' }}>
              <span className={`badge ${project.status === 'open' ? 'badge-completed' : 'badge-danger'}`} style={{ textTransform: 'uppercase', padding: '0.3rem 0.75rem' }}>
                {project.status === 'open' ? 'Open for Offers' : 'Closed'}
              </span>
            </div>
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block' }}>Client Organizer</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.25rem', fontWeight: 600 }}>
              <Briefcase size={16} color="var(--text-secondary)" />
              <span>{project.client?.name || 'Client'}</span>
            </div>
          </div>
        </div>

        {/* Core Scope Description */}
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.75rem' }}>Core Project Scope</h3>
          <p style={{ whiteSpace: 'pre-line', color: 'var(--text-secondary)', fontSize: '1rem', lineHeight: 1.6 }}>
            {project.description}
          </p>
        </div>

        {/* Features specifications list */}
        {project.requirements && project.requirements.length > 0 && (
          <div style={{ marginBottom: '2rem' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.75rem' }}>Technical Features & Specifications</h3>
            <ul style={{ paddingLeft: '1.25rem', color: 'var(--text-secondary)' }}>
              {project.requirements.map((req, idx) => (
                <li key={idx} style={{ marginBottom: '0.4rem', fontSize: '0.95rem' }}>
                  {req}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Required skills badges */}
        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.75rem' }}>Recommended Technologies & Skills</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {project.requiredSkills && project.requiredSkills.map((skill, idx) => (
              <span key={idx} className="badge badge-active" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
                {skill}
              </span>
            ))}
            {(!project.requiredSkills || project.requiredSkills.length === 0) && (
              <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>No skills listed.</span>
            )}
          </div>
        </div>

        {/* Actions panel based on user role and project ownership */}
        {user && (
          <div style={{
            marginTop: '2.5rem',
            borderTop: '1px solid var(--border-color)',
            paddingTop: '1.5rem',
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '1rem'
          }}>
            {user.role === 'freelancer' && project.status === 'open' && (
              <Link to={`/projects/${project._id}/offer`} className="btn btn-primary">
                Submit Offer
              </Link>
            )}
            {(project.client === user._id || (project.client && project.client._id === user._id)) && (
              <Link to={`/client/projects/${project._id}/offers`} className="btn btn-primary">
                View Offers
              </Link>
            )}
          </div>
        )}

      </div>

      <style>{`
        @media (max-width: 600px) {
          .grid-responsive-layout {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};

export default ProjectDetails;

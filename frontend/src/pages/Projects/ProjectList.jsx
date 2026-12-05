import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, BACKEND_URL } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import { Eye, Edit, Trash2, Calendar, PlusCircle } from 'lucide-react';

const ProjectList = () => {
  const { token } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Delete Confirm State
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${BACKEND_URL}/api/projects/my`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to retrieve projects.');
      }
      setProjects(json.projects);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const handleDelete = async (id) => {
    setError(null);
    try {
      const res = await fetch(`${BACKEND_URL}/api/projects/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to delete project.');
      }

      setProjects(projects.filter(p => p._id !== id));
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err.message);
      setConfirmDeleteId(null);
    }
  };

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <main className="dashboard-content">
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 className="page-title">My Posted Projects</h1>
            <p className="page-subtitle">Manage project terms, track bidding states, and review details.</p>
          </div>
          <Link to="/client/projects/new" className="btn btn-primary btn-sm">
            <PlusCircle size={16} /> Post Project
          </Link>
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
            <p>Loading projects...</p>
          </div>
        ) : projects.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '4rem 2rem',
            backgroundColor: 'var(--bg-primary)',
            border: '1px dashed var(--border-color)',
            borderRadius: 'var(--border-radius-lg)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '1rem'
          }}>
            <h3>No Projects Posted Yet</h3>
            <p style={{ color: 'var(--text-secondary)', maxWidth: '400px' }}>
              Publish your project goals and AI-assisted descriptions to receive offers from top freelancers.
            </p>
            <Link to="/client/projects/new" className="btn btn-primary">Post Your First Project</Link>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Budget</th>
                  <th>Deadline</th>
                  <th>Status</th>
                  <th>Created Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => (
                  <tr key={project._id}>
                    <td style={{ fontWeight: 600 }}>{project.title}</td>
                    <td>{project.category}</td>
                    <td style={{ fontWeight: 600, color: 'var(--primary-color)' }}>
                      ₹{Number(project.budget).toLocaleString()}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.9rem' }}>
                        <Calendar size={14} color="var(--text-secondary)" />
                        <span>{new Date(project.deadline).toLocaleDateString()}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${project.status === 'open' ? 'badge-completed' : 'badge-danger'}`}>
                        {project.status}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                      {new Date(project.createdAt).toLocaleDateString()}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <Link 
                          to={`/projects/${project._id}`} 
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '0.4rem', display: 'flex', alignItems: 'center' }}
                          title="View Details"
                        >
                          <Eye size={16} />
                        </Link>
                        <Link 
                          to={`/client/projects/${project._id}/edit`} 
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '0.4rem', display: 'flex', alignItems: 'center' }}
                          title="Edit terms"
                        >
                          <Edit size={16} />
                        </Link>
                        <button 
                          onClick={() => !project.hasActiveContract && setConfirmDeleteId(project._id)} 
                          className="btn btn-danger btn-sm"
                          style={{
                            padding: '0.4rem',
                            display: 'flex',
                            alignItems: 'center',
                            opacity: project.hasActiveContract ? 0.45 : 1,
                            cursor: project.hasActiveContract ? 'not-allowed' : 'pointer'
                          }}
                          title={project.hasActiveContract ? 'Cannot delete project linked to an agreement or order' : 'Delete Project'}
                          disabled={Boolean(project.hasActiveContract)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Custom Confirmation Modal */}
        {confirmDeleteId && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            backgroundColor: 'rgba(15, 23, 42, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}>
            <div className="card" style={{ width: '100%', maxWidth: '400px', padding: '1.5rem', background: '#fff' }}>
              <h3 style={{ marginBottom: '0.5rem', fontWeight: 700 }}>Confirm Project Deletion</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
                Are you sure you want to delete this project listing? This action is permanent and cannot be undone.
              </p>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button className="btn btn-secondary" onClick={() => setConfirmDeleteId(null)}>Cancel</button>
                <button className="btn btn-danger" onClick={() => handleDelete(confirmDeleteId)}>Delete</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default ProjectList;

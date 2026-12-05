import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth, BACKEND_URL } from '../../context/AuthContext';
import { Plus, Trash2, ArrowLeft } from 'lucide-react';

const EditProject = () => {
  const { id } = useParams();
  const { token, user } = useAuth();
  const navigate = useNavigate();

  // Form states
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Web Development');
  const [description, setDescription] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [skills, setSkills] = useState([]);
  const [reqInput, setReqInput] = useState('');
  const [requirements, setRequirements] = useState([]);
  const [budget, setBudget] = useState('');
  const [deadline, setDeadline] = useState('');
  const [status, setStatus] = useState('open');

  // UI Status
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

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

        const project = json.project;
        
        // Ownership safety check (also checked by backend)
        const ownerId = project.client._id || project.client;
        if (ownerId.toString() !== user?._id.toString()) {
          throw new Error('Access denied: You do not own this project listing.');
        }

        setTitle(project.title);
        setCategory(project.category);
        setDescription(project.description);
        setSkills(project.requiredSkills || []);
        setRequirements(project.requirements || []);
        setBudget(project.budget);
        setStatus(project.status);

        // Format date to YYYY-MM-DD
        if (project.deadline) {
          const dateStr = new Date(project.deadline).toISOString().split('T')[0];
          setDeadline(dateStr);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProjectDetails();
  }, [id, token, user]);

  const handleAddSkill = () => {
    if (skillsText.trim() && !skills.includes(skillsText.trim())) {
      setSkills([...skills, skillsText.trim()]);
      setSkillsText('');
    }
  };

  const handleRemoveSkill = (skillToRemove) => {
    setSkills(skills.filter(s => s !== skillToRemove));
  };

  const handleAddRequirement = () => {
    if (reqInput.trim() && !requirements.includes(reqInput.trim())) {
      setRequirements([...requirements, reqInput.trim()]);
      setReqInput('');
    }
  };

  const handleRemoveRequirement = (reqToRemove) => {
    setRequirements(requirements.filter(r => r !== reqToRemove));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!title || !description || !category || !budget || !deadline) {
      setError('Please fill in all required fields.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/projects/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title,
          description,
          category,
          requiredSkills: skills,
          requirements,
          budget: Number(budget),
          deadline,
          status
        })
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to update project.');
      }

      setSuccess(true);
      setTimeout(() => {
        navigate('/client/projects');
      }, 1500);

    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '4rem' }}>
        <p>Loading project settings...</p>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: '750px' }}>
      <Link to="/client/projects" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', marginBottom: '1.5rem', fontWeight: 500 }}>
        <ArrowLeft size={16} /> Back to Projects list
      </Link>

      <div className="card" style={{ padding: '2rem' }}>
        <h1 className="page-title" style={{ fontSize: '1.5rem', marginBottom: '1.5rem' }}>Edit Project Listings</h1>

        {success && (
          <div style={{
            backgroundColor: 'var(--color-success-light)',
            color: 'var(--color-success)',
            border: '1px solid var(--color-success)',
            padding: '1rem',
            borderRadius: 'var(--border-radius-md)',
            marginBottom: '1.5rem',
            fontWeight: 600
          }}>
            Success! Project updated. Redirecting to workspace...
          </div>
        )}

        {error && (
          <div style={{
            backgroundColor: 'var(--color-danger-light)',
            color: 'var(--color-danger)',
            border: '1px solid var(--color-danger)',
            padding: '1rem',
            borderRadius: 'var(--border-radius-md)',
            marginBottom: '1.5rem',
            fontWeight: 500
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Project Title</label>
            <input 
              type="text" 
              className="form-control" 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label">Project Category</label>
              <select 
                className="form-control" 
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="Web Development">Web Development</option>
                <option value="Mobile Applications">Mobile Applications</option>
                <option value="UI/UX Design">UI/UX Design</option>
                <option value="Content Writing">Content Writing</option>
                <option value="Graphic Design">Graphic Design</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Budget (INR - ₹)</label>
              <input 
                type="number" 
                className="form-control" 
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label">Project Status</label>
              <select 
                className="form-control" 
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="open">Open (Display to freelancers)</option>
                <option value="closed">Closed (Archive project)</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Submission Deadline</label>
              <input 
                type="date" 
                className="form-control" 
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Project Description</label>
            <textarea 
              className="form-control" 
              rows="6"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          {/* Skills Badges */}
          <div className="form-group">
            <label className="form-label">Required Skills</label>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <input 
                type="text" 
                className="form-control" 
                placeholder="Add skill..."
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddSkill())}
              />
              <button type="button" className="btn btn-secondary" onClick={handleAddSkill}>
                <Plus size={18} />
              </button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {skills.map((skill, idx) => (
                <span key={idx} className="badge badge-active" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', padding: '0.4rem 0.75rem' }}>
                  {skill}
                  <Trash2 size={12} style={{ cursor: 'pointer' }} onClick={() => handleRemoveSkill(skill)} />
                </span>
              ))}
            </div>
          </div>

          {/* Requirements List */}
          <div className="form-group" style={{ marginBottom: '2rem' }}>
            <label className="form-label">Technical specifications</label>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <input 
                type="text" 
                className="form-control" 
                placeholder="Add feature requirement..."
                value={reqInput}
                onChange={(e) => setReqInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddRequirement())}
              />
              <button type="button" className="btn btn-secondary" onClick={handleAddRequirement}>
                <Plus size={18} />
              </button>
            </div>
            <ul style={{ paddingLeft: '1.25rem', color: 'var(--text-secondary)' }}>
              {requirements.map((req, idx) => (
                <li key={idx} style={{ marginBottom: '0.25rem', fontSize: '0.95rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>{req}</span>
                    <Trash2 size={14} style={{ cursor: 'pointer', color: 'var(--color-danger)' }} onClick={() => handleRemoveRequirement(req)} />
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <Link to="/client/projects" className="btn btn-secondary" style={{ flexGrow: 1 }}>Cancel</Link>
            <button type="submit" className="btn btn-primary" style={{ flexGrow: 2 }} disabled={saving}>
              {saving ? 'Saving changes...' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditProject;

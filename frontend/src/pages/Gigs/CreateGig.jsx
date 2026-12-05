import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth, BACKEND_URL } from '../../context/AuthContext';
import { Plus, Trash2, ArrowLeft } from 'lucide-react';

const CreateGig = () => {
  const { token } = useAuth();
  const navigate = useNavigate();

  // Form states
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Web Development');
  const [description, setDescription] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [skills, setSkills] = useState([]);
  const [price, setPrice] = useState('');
  const [deliveryTime, setDeliveryTime] = useState('');

  // UI Status
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleAddSkill = () => {
    if (skillsText.trim() && !skills.includes(skillsText.trim())) {
      setSkills([...skills, skillsText.trim()]);
      setSkillsText('');
    }
  };

  const handleRemoveSkill = (skillToRemove) => {
    setSkills(skills.filter(s => s !== skillToRemove));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!title || !description || !category || !price || !deliveryTime) {
      setError('Please fill in all required fields.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/gigs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title,
          description,
          category,
          skills,
          price: Number(price),
          deliveryTime: Number(deliveryTime)
        })
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to create gig.');
      }

      setSuccess(true);
      setTimeout(() => {
        navigate('/freelancer/gigs');
      }, 1500);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: '650px' }}>
      <Link to="/freelancer/gigs" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', marginBottom: '1.5rem', fontWeight: 500 }}>
        <ArrowLeft size={16} /> Back to My Gigs
      </Link>

      <div className="card" style={{ padding: '2rem' }}>
        <h1 className="page-title" style={{ fontSize: '1.5rem', marginBottom: '1.5rem' }}>Create a Service Gig</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
          Publish a listing describing the specialized freelance services you provide to clients.
        </p>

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
            Success! Gig published in marketplace. Redirecting...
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
            <label className="form-label">Service Title (What you offer)</label>
            <input 
              type="text" 
              className="form-control" 
              placeholder="e.g. I will build a responsive React web landing page"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label">Category</label>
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
              <label className="form-label">Starting Price (INR - ₹)</label>
              <input 
                type="number" 
                className="form-control" 
                placeholder="e.g. 5000"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Delivery Timeframe (Days)</label>
            <input 
              type="number" 
              className="form-control" 
              placeholder="e.g. 5"
              value={deliveryTime}
              onChange={(e) => setDeliveryTime(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Detailed Description of Services</label>
            <textarea 
              className="form-control" 
              rows="6"
              placeholder="Outline what features are included, the revision counts, and details on your technical workflow..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          {/* Skills Badges */}
          <div className="form-group" style={{ marginBottom: '2rem' }}>
            <label className="form-label">Key Technologies & Skills</label>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <input 
                type="text" 
                className="form-control" 
                placeholder="Add skill tag..."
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
              {skills.length === 0 && <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No skill tags added.</span>}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <Link to="/freelancer/gigs" className="btn btn-secondary" style={{ flexGrow: 1 }}>Cancel</Link>
            <button type="submit" className="btn btn-primary" style={{ flexGrow: 2 }} disabled={loading}>
              {loading ? 'Creating Gig...' : 'Create Gig'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateGig;

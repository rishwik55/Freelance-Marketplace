import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth, BACKEND_URL } from '../../context/AuthContext';
import { Plus, Trash2, ArrowLeft } from 'lucide-react';

const EditGig = () => {
  const { id } = useParams();
  const { token, user } = useAuth();
  const navigate = useNavigate();

  // Form states
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Web Development');
  const [description, setDescription] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [skills, setSkills] = useState([]);
  const [price, setPrice] = useState('');
  const [deliveryTime, setDeliveryTime] = useState('');
  const [status, setStatus] = useState('active');

  // UI Status
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const fetchGigDetails = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${BACKEND_URL}/api/gigs/${id}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.message || 'Failed to retrieve gig details.');
        }

        const gig = json.gig;
        
        // Ownership verification
        const ownerId = gig.freelancer._id || gig.freelancer;
        if (ownerId.toString() !== user?._id.toString()) {
          throw new Error('Access denied: You do not own this gig listing.');
        }

        setTitle(gig.title);
        setCategory(gig.category);
        setDescription(gig.description);
        setSkills(gig.skills || []);
        setPrice(gig.price);
        setDeliveryTime(gig.deliveryTime);
        setStatus(gig.status);

      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchGigDetails();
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!title || !description || !category || !price || !deliveryTime) {
      setError('Please fill in all required fields.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/gigs/${id}`, {
        method: 'PUT',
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
          deliveryTime: Number(deliveryTime),
          status
        })
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to update gig.');
      }

      setSuccess(true);
      setTimeout(() => {
        navigate('/freelancer/gigs');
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
        <p>Loading gig settings...</p>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: '650px' }}>
      <Link to="/freelancer/gigs" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', marginBottom: '1.5rem', fontWeight: 500 }}>
        <ArrowLeft size={16} /> Back to Gigs List
      </Link>

      <div className="card" style={{ padding: '2rem' }}>
        <h1 className="page-title" style={{ fontSize: '1.5rem', marginBottom: '1.5rem' }}>Edit Service Gig</h1>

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
            Success! Gig updated successfully. Redirecting...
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
            <label className="form-label">Service Title</label>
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
              <label className="form-label">Price (INR - ₹)</label>
              <input 
                type="number" 
                className="form-control" 
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label">Status</label>
              <select 
                className="form-control" 
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="active">Active (Visible in search)</option>
                <option value="inactive">Inactive (Hidden)</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Delivery Timeframe (Days)</label>
              <input 
                type="number" 
                className="form-control" 
                value={deliveryTime}
                onChange={(e) => setDeliveryTime(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Detailed Description</label>
            <textarea 
              className="form-control" 
              rows="6"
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
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <Link to="/freelancer/gigs" className="btn btn-secondary" style={{ flexGrow: 1 }}>Cancel</Link>
            <button type="submit" className="btn btn-primary" style={{ flexGrow: 2 }} disabled={saving}>
              {saving ? 'Saving changes...' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditGig;

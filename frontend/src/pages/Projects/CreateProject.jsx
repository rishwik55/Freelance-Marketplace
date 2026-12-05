import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, BACKEND_URL } from '../../context/AuthContext';
import { Sparkles, Plus, Trash2 } from 'lucide-react';

const CreateProject = () => {
  const { token } = useAuth();
  const navigate = useNavigate();

  // Project Form States
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Web Development');
  const [description, setDescription] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [skills, setSkills] = useState([]);
  const [reqInput, setReqInput] = useState('');
  const [requirements, setRequirements] = useState([]);
  const [budget, setBudget] = useState('');
  const [deadline, setDeadline] = useState('');

  // AI Inputs States
  const [aiIdea, setAiIdea] = useState('');
  const [aiFeatures, setAiFeatures] = useState('');
  const [aiBudget, setAiBudget] = useState('');
  const [aiDeadline, setAiDeadline] = useState('');

  // UI Status
  const [loading, setLoading] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [error, setError] = useState(null);
  const [aiError, setAiError] = useState(null);
  const [success, setSuccess] = useState(false);

  // Skill Chip Add
  const handleAddSkill = () => {
    if (skillsText.trim() && !skills.includes(skillsText.trim())) {
      setSkills([...skills, skillsText.trim()]);
      setSkillsText('');
    }
  };

  const handleRemoveSkill = (skillToRemove) => {
    setSkills(skills.filter(s => s !== skillToRemove));
  };

  // Requirement Feature Add
  const handleAddRequirement = () => {
    if (reqInput.trim() && !requirements.includes(reqInput.trim())) {
      setRequirements([...requirements, reqInput.trim()]);
      setReqInput('');
    }
  };

  const handleRemoveRequirement = (reqToRemove) => {
    setRequirements(requirements.filter(r => r !== reqToRemove));
  };

  // AI Generator Call
  const handleGenerateAI = async () => {
    setAiError(null);
    if (!aiIdea || !aiFeatures || !aiBudget || !aiDeadline) {
      setAiError('Please fill out all basic idea prompts in the AI Helper block.');
      return;
    }

    setAiGenerating(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/ai/generate-job-description`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          category,
          idea: aiIdea,
          features: aiFeatures,
          budget: aiBudget,
          deadline: aiDeadline
        })
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'AI Generation failed.');
      }

      const generated = json.data;
      
      // Populate standard form fields with returned AI details
      setTitle(generated.title);
      setDescription(generated.description);
      setSkills(generated.recommendedSkills);
      setBudget(aiBudget);
      
      // Calculate a future date string based on AI deadline days input if numeric
      const numericDays = parseInt(aiDeadline);
      if (!isNaN(numericDays)) {
        const d = new Date();
        d.setDate(d.getDate() + numericDays);
        setDeadline(d.toISOString().split('T')[0]);
      }

      // Populate features into standard requirements list
      const featuresArr = aiFeatures.split(/,|\n/).map(f => f.trim()).filter(Boolean);
      setRequirements(featuresArr);

    } catch (err) {
      setAiError(err.message);
    } finally {
      setAiGenerating(false);
    }
  };

  // Submit Project Form
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!title || !description || !category || !budget || !deadline) {
      setError('Please fill in all required fields.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/projects`, {
        method: 'POST',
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
          deadline
        })
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to create project.');
      }

      setSuccess(true);
      setTimeout(() => {
        navigate('/client/projects');
      }, 1500);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <h1 className="page-title">Post a New Project</h1>
        <p className="page-subtitle">Publish project terms to match with skilled freelancers.</p>
      </div>

      {success && (
        <div style={{
          backgroundColor: 'var(--color-success-light)',
          color: 'var(--color-success)',
          border: '1px solid var(--color-success)',
          padding: '1rem',
          borderRadius: 'var(--border-radius-md)',
          marginBottom: '2rem',
          fontWeight: 600
        }}>
          Success! Project published. Redirecting to workspace...
        </div>
      )}

      {error && (
        <div style={{
          backgroundColor: 'var(--color-danger-light)',
          color: 'var(--color-danger)',
          border: '1px solid var(--color-danger)',
          padding: '1rem',
          borderRadius: 'var(--border-radius-md)',
          marginBottom: '2rem',
          fontWeight: 500
        }}>
          {error}
        </div>
      )}

      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 380px',
        gap: '2rem',
      }} className="grid-responsive-layout">
        
        {/* Left Column: Active Project Form */}
        <div className="card" style={{ padding: '2rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
            Project Specifications
          </h2>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Project Title</label>
              <input 
                type="text" 
                className="form-control" 
                placeholder="e.g. Develop Web App Portal in React/Node"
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
                  placeholder="e.g. 15000"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Project Description</label>
              <textarea 
                className="form-control" 
                rows="7"
                placeholder="Provide a detailed scope of work here. Describe the goals, specifications, and expectations..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>

            {/* Skills Badges Entry */}
            <div className="form-group">
              <label className="form-label">Required Skills (Optional)</label>
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="e.g. React.js (Press Add)"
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
                {skills.length === 0 && <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No skills added.</span>}
              </div>
            </div>

            {/* Requirements / Features */}
            <div className="form-group">
              <label className="form-label">Agreed Features / Technical Requirements (Optional)</label>
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="e.g. Login page validation (Press Add)"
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
                {requirements.length === 0 && <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No specifications added.</span>}
              </ul>
            </div>

            <div className="form-group" style={{ marginBottom: '2rem' }}>
              <label className="form-label">Submission Deadline</label>
              <input 
                type="date" 
                className="form-control" 
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
              {loading ? 'Publishing Project...' : 'Post Project'}
            </button>
          </form>
        </div>

        {/* Right Column: AI Job Description Generator Widget */}
        <div className="card" style={{ alignSelf: 'flex-start', background: '#fafbfe', border: '1px dashed var(--border-focus)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Sparkles size={20} color="var(--primary-color)" />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--secondary-color)' }}>AI Job Generator</h3>
          </div>

          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
            Enter your core project requirements below, click Generate, and we will formulate a professional title, description, and list of recommended skills automatically.
          </p>

          {aiError && (
            <div style={{
              backgroundColor: 'var(--color-danger-light)',
              color: 'var(--color-danger)',
              border: '1px solid var(--color-danger)',
              padding: '0.5rem',
              borderRadius: 'var(--border-radius-sm)',
              fontSize: '0.8rem',
              marginBottom: '1rem'
            }}>
              {aiError}
            </div>
          )}

          <div className="form-group">
            <label className="form-label" style={{ fontSize: '0.8rem' }}>Project Core Idea</label>
            <textarea 
              className="form-control" 
              rows="3" 
              style={{ fontSize: '0.85rem', padding: '0.5rem' }}
              placeholder="e.g. clothing online store with admin panel"
              value={aiIdea}
              onChange={(e) => setAiIdea(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label" style={{ fontSize: '0.8rem' }}>List Key Features</label>
            <input 
              type="text" 
              className="form-control" 
              style={{ fontSize: '0.85rem' }}
              placeholder="e.g. Login, Catalog, Cart, Checkout"
              value={aiFeatures}
              onChange={(e) => setAiFeatures(e.target.value)}
            />
          </div>

          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label" style={{ fontSize: '0.8rem' }}>Budget (INR - ₹)</label>
              <input 
                type="number" 
                className="form-control" 
                style={{ fontSize: '0.85rem' }}
                placeholder="₹30000"
                value={aiBudget}
                onChange={(e) => setAiBudget(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label" style={{ fontSize: '0.8rem' }}>Timeframe (Days)</label>
              <input 
                type="text" 
                className="form-control" 
                style={{ fontSize: '0.85rem' }}
                placeholder="30"
                value={aiDeadline}
                onChange={(e) => setAiDeadline(e.target.value)}
              />
            </div>
          </div>

          <button 
            type="button" 
            className="btn btn-primary" 
            style={{ width: '100%', marginTop: '0.5rem', background: '#312e81', borderColor: '#312e81' }} 
            onClick={handleGenerateAI}
            disabled={aiGenerating}
          >
            {aiGenerating ? 'Generating Specs...' : 'Generate with AI'}
          </button>
        </div>

      </div>

      <style>{`
        @media (max-width: 900px) {
          .grid-responsive-layout {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};

export default CreateProject;

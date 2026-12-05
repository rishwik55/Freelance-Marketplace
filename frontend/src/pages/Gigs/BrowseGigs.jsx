import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, BACKEND_URL } from '../../context/AuthContext';
import { Search, SlidersHorizontal, Star, X } from 'lucide-react';

// Debounce hook
function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debouncedValue;
}

const BrowseGigs = () => {
  const { token } = useAuth();

  // Live input state (what the user is typing right now)
  const [searchInput, setSearchInput] = useState('');
  const [categoryInput, setCategoryInput] = useState('');
  const [minPriceInput, setMinPriceInput] = useState('');
  const [maxPriceInput, setMaxPriceInput] = useState('');
  const [maxDeliveryDaysInput, setMaxDeliveryDaysInput] = useState('');
  const [skillsInput, setSkillsInput] = useState('');
  const [sortInput, setSortInput] = useState('');

  // Debounced values — these drive the actual API call
  const debouncedSearch = useDebounce(searchInput, 400);
  const debouncedMinPrice = useDebounce(minPriceInput, 400);
  const debouncedMaxPrice = useDebounce(maxPriceInput, 400);
  const debouncedMaxDelivery = useDebounce(maxDeliveryDaysInput, 400);
  const debouncedSkills = useDebounce(skillsInput, 400);

  // Pagination state
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalGigs, setTotalGigs] = useState(0);

  // Content state
  const [gigs, setGigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filter panel visibility
  const [showFilters, setShowFilters] = useState(false);

  // Reset page when any filter changes
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, categoryInput, debouncedMinPrice, debouncedMaxPrice, debouncedMaxDelivery, debouncedSkills, sortInput]);

  // Fetch gigs whenever debounced values or page change
  useEffect(() => {
    const controller = new AbortController();

    const fetchGigs = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (debouncedSearch) params.append('search', debouncedSearch);
        if (categoryInput) params.append('category', categoryInput);
        if (debouncedMinPrice) params.append('minPrice', debouncedMinPrice);
        if (debouncedMaxPrice) params.append('maxPrice', debouncedMaxPrice);
        if (debouncedMaxDelivery) params.append('maxDeliveryDays', debouncedMaxDelivery);
        if (debouncedSkills) params.append('skills', debouncedSkills);
        if (sortInput) params.append('sort', sortInput);
        params.append('page', page);
        params.append('limit', 6);

        const res = await fetch(`${BACKEND_URL}/api/gigs?${params.toString()}`, {
          headers: { 'Authorization': `Bearer ${token}` },
          signal: controller.signal
        });

        const json = await res.json();
        if (!res.ok) throw new Error(json.message || 'Failed to retrieve gig listings.');

        setGigs(json.gigs);
        setTotalPages(json.totalPages || 1);
        setTotalGigs(json.totalGigs || 0);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message);
        }
      } finally {
        // Only clear loading if this request wasn't aborted
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchGigs();
    return () => controller.abort();
  }, [debouncedSearch, categoryInput, debouncedMinPrice, debouncedMaxPrice, debouncedMaxDelivery, debouncedSkills, sortInput, page, token]);

  const hasActiveFilters = searchInput || categoryInput || minPriceInput || maxPriceInput || maxDeliveryDaysInput || skillsInput || sortInput;

  const handleResetFilters = () => {
    setSearchInput('');
    setCategoryInput('');
    setMinPriceInput('');
    setMaxPriceInput('');
    setMaxDeliveryDaysInput('');
    setSkillsInput('');
    setSortInput('');
    setPage(1);
  };

  return (
    <div className="container">
      <div className="page-header" style={{ marginBottom: '1.5rem' }}>
        <h1 className="page-title">Browse Freelance Services</h1>
        <p className="page-subtitle">Discover packages posted by verified freelancers.</p>
      </div>

      {/* Search + Filter bar */}
      <div className="card" style={{ padding: '1.25rem', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', width: '100%' }}>
          <div style={{ position: 'relative', flexGrow: 1 }}>
            <Search size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              className="form-control"
              style={{ paddingLeft: '2.5rem' }}
              placeholder="e.g. Design Logo, React Developer..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
            onClick={() => setShowFilters(!showFilters)}
          >
            <SlidersHorizontal size={16} />
            <span>Filters</span>
          </button>
          {hasActiveFilters && (
            <button
              type="button"
              className="btn btn-secondary"
              style={{ color: 'var(--color-danger)', borderColor: 'var(--color-danger-light)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
              onClick={handleResetFilters}
            >
              <X size={15} /> Reset
            </button>
          )}
        </div>

        {/* Collapsible filters */}
        {showFilters && (
          <div style={{
            marginTop: '1.25rem',
            paddingTop: '1.25rem',
            borderTop: '1px solid var(--border-color)',
            display: 'grid',
            gridTemplateColumns: 'repeat(5, 1fr)',
            gap: '1rem'
          }} className="filter-grid">

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '0.8rem' }}>Category</label>
              <select className="form-control" style={{ fontSize: '0.85rem' }} value={categoryInput} onChange={(e) => setCategoryInput(e.target.value)}>
                <option value="">All Categories</option>
                <option value="Web Development">Web Development</option>
                <option value="Mobile Applications">Mobile Applications</option>
                <option value="UI/UX Design">UI/UX Design</option>
                <option value="Content Writing">Content Writing</option>
                <option value="Graphic Design">Graphic Design</option>
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '0.8rem' }}>Min Price (₹)</label>
              <input type="number" className="form-control" style={{ fontSize: '0.85rem' }} placeholder="Min" value={minPriceInput} onChange={(e) => setMinPriceInput(e.target.value)} />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '0.8rem' }}>Max Price (₹)</label>
              <input type="number" className="form-control" style={{ fontSize: '0.85rem' }} placeholder="Max" value={maxPriceInput} onChange={(e) => setMaxPriceInput(e.target.value)} />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '0.8rem' }}>Max Delivery Days</label>
              <input type="number" className="form-control" style={{ fontSize: '0.85rem' }} placeholder="e.g. 7" value={maxDeliveryDaysInput} onChange={(e) => setMaxDeliveryDaysInput(e.target.value)} />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '0.8rem' }}>Skill Tag</label>
              <input type="text" className="form-control" style={{ fontSize: '0.85rem' }} placeholder="e.g. React" value={skillsInput} onChange={(e) => setSkillsInput(e.target.value)} />
            </div>
          </div>
        )}
      </div>

      {/* Sort + results counter */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          {loading
            ? <em>Searching gigs...</em>
            : <>Showing <strong>{gigs.length}</strong> of <strong>{totalGigs}</strong> service packages</>
          }
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Sort By:</span>
          <select
            className="form-control"
            style={{ width: '180px', padding: '0.4rem 0.75rem', fontSize: '0.85rem' }}
            value={sortInput}
            onChange={(e) => setSortInput(e.target.value)}
          >
            <option value="">Newest Listings</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div style={{
          backgroundColor: 'var(--color-danger-light)',
          color: 'var(--color-danger)',
          border: '1px solid var(--color-danger)',
          padding: '1rem',
          borderRadius: 'var(--border-radius-md)',
          marginBottom: '2rem'
        }}>
          {error}
        </div>
      )}

      {/* Loading state — subtle, does not clear results */}
      {loading && (
        <div style={{ textAlign: 'center', padding: '2.5rem 0', color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
          <span>Searching gigs...</span>
        </div>
      )}

      {/* Results grid — only shown when NOT loading */}
      {!loading && !error && (
        <>
          {gigs.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '5rem 2rem',
              backgroundColor: 'var(--bg-primary)',
              border: '1px dashed var(--border-color)',
              borderRadius: 'var(--border-radius-lg)'
            }}>
              <h3>No Gigs Discovered</h3>
              <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                No listings match your search criteria. Try modifying your filter rules or search term.
              </p>
              {hasActiveFilters && (
                <button className="btn btn-secondary" style={{ marginTop: '1.25rem' }} onClick={handleResetFilters}>
                  Clear All Filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-3">
                {gigs.map((gig) => (
                  <div key={gig._id} className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: '1.5rem' }}>
                    <span className="badge badge-active" style={{ alignSelf: 'flex-start', marginBottom: '0.75rem', fontSize: '0.7rem' }}>
                      {gig.category}
                    </span>

                    <h3 className="card-title" style={{ fontSize: '1.05rem', lineHeight: 1.3, marginBottom: '0.25rem', minHeight: '44px' }}>
                      {gig.title}
                    </h3>

                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '1rem' }}>
                      By <strong>{gig.freelancer?.name || 'Freelancer'}</strong>
                    </span>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', marginBottom: '1.25rem', minHeight: '26px' }}>
                      {gig.skills.slice(0, 3).map((skill, idx) => (
                        <span key={idx} className="badge" style={{ fontSize: '0.65rem', padding: '0.25rem 0.5rem', background: 'var(--bg-secondary)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)', borderRadius: '4px' }}>
                          {skill}
                        </span>
                      ))}
                      {gig.skills.length > 3 && (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', alignSelf: 'center' }}>
                          +{gig.skills.length - 3} more
                        </span>
                      )}
                    </div>

                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      borderTop: '1px solid var(--border-color)',
                      paddingTop: '1rem',
                      marginTop: 'auto'
                    }}>
                      <div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block' }}>Delivery in {gig.deliveryTime}d</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', marginTop: '0.1rem', fontSize: '0.8rem' }}>
                          <Star size={12} color="#f59e0b" fill="#f59e0b" />
                          <span>{gig.rating.toFixed(1)}</span>
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary-color)' }}>
                          ₹{Number(gig.price).toLocaleString()}
                        </span>
                        <Link to={`/gigs/${gig._id}`} className="btn btn-secondary btn-sm" style={{ display: 'block', padding: '0.3rem 0.75rem', marginTop: '0.25rem', fontSize: '0.8rem' }}>
                          View Service
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '3rem' }}>
                  <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>
                    Previous
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <button key={p} className={`btn btn-sm ${p === page ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setPage(p)}>
                      {p}
                    </button>
                  ))}
                  <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(page + 1)}>
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}

      <style>{`
        @media (max-width: 900px) {
          .filter-grid {
            grid-template-columns: 1fr 1fr !important;
          }
        }
        @media (max-width: 550px) {
          .filter-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};

export default BrowseGigs;

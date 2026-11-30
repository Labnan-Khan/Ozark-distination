import './Home.css';
import '../../components/ui/ui.css';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api, queryString } from '../../api/client.js';
import { PropertyCard } from '../../components/PropertyCard/PropertyCard.jsx';
import { SearchPanel } from '../../components/SearchPanel/SearchPanel.jsx';

const emptyFilters = {
  q: '', city: '', categoryId: '', minPrice: '', maxPrice: '',
  period: '', checkIn: '', checkOut: '', bedroomsMin: '', sort: 'newest'
};

export function Home() {
  const location = useLocation();
  const navigate = useNavigate();
  const [filters, setFilters] = useState(() => ({
    ...emptyFilters,
    q: new URLSearchParams(location.search).get('q') || ''
  }));
  const [categories, setCategories] = useState([]);
  const [result, setResult] = useState({ properties: [], meta: null });
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/categories').then(({ data }) => setCategories(data?.categories || data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    const q = new URLSearchParams(location.search).get('q') || '';
    setFilters((current) => (current.q === q ? current : { ...current, q }));
    setPage(1);
  }, [location.search]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const majorToMinor = (value) => (value ? String(Math.round(Number(value) * 100)) : '');
    const query = queryString({
      ...filters,
      minPrice: majorToMinor(filters.minPrice),
      maxPrice: majorToMinor(filters.maxPrice),
      page,
      limit: 20
    });
    api.get(`/search/properties${query}`)
      .then(({ data }) => { if (active) setResult(data || {}); })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [filters, page]);

  const updateField = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  };

  const chooseCategory = (categoryId) => {
    setFilters((current) => ({ ...current, categoryId }));
    setPage(1);
  };

  const submit = (event) => {
    event.preventDefault();
    setPage(1);
    const params = new URLSearchParams(location.search);
    const q = filters.q.trim();
    if (q) params.set('q', q);
    else params.delete('q');
    navigate({ pathname: '/', search: params.toString() ? `?${params}` : '' }, { replace: true });
  };

  return (
    <section className="home">
      <div className="hero">
        <span className="eyebrow">Curated stays across Pakistan</span>
        <h1>Find your next place to stay</h1>
        <p>Discover approved homes, apartments, and workspaces with real availability.</p>
      </div>

      <SearchPanel
        filters={filters}
        onChange={updateField}
        onSubmit={submit}
      />

      <div className="category-chips" aria-label="Browse by category">
        <button
          type="button"
          className={`chip ${filters.categoryId === '' ? 'active' : ''}`}
          onClick={() => chooseCategory('')}
        >
          All stays
        </button>
        {categories.map((category) => {
          const categoryId = category.id || category._id;
          return (
            <button
              key={categoryId}
              type="button"
              className={`chip ${filters.categoryId === categoryId ? 'active' : ''}`}
              onClick={() => chooseCategory(categoryId)}
            >
              {category.name}
            </button>
          );
        })}
      </div>

      {error && <div className="error">Search failed: {error}</div>}

      <div className="section-heading">
        <div>
          <h2>Available properties</h2>
          <p className="muted small">Places approved by our team and ready to book.</p>
        </div>
        {result.meta && <span className="result-count">{result.meta.total} stays</span>}
      </div>

      {loading ? (
        <div className="center">Loading properties…</div>
      ) : result.properties?.length ? (
        <div className="grid">
          {result.properties.map((property) => <PropertyCard key={property.id || property._id} property={property} />)}
        </div>
      ) : (
        <div className="empty">No properties match these filters yet.</div>
      )}

      {result.meta?.totalPages > 1 && (
        <div className="pagination">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
          <span>Page {page} of {result.meta.totalPages}</span>
          <button disabled={!result.meta.hasNext} onClick={() => setPage((p) => p + 1)}>Next</button>
        </div>
      )}
    </section>
  );
}

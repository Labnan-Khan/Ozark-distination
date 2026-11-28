import './SearchBar.css';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { RiSearchLine } from 'react-icons/ri';

export function SearchBar({ className = '', onDone }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [term, setTerm] = useState(() => new URLSearchParams(location.search).get('q') || '');

  useEffect(() => {
    setTerm(new URLSearchParams(location.search).get('q') || '');
  }, [location.search]);

  const submit = (event) => {
    event.preventDefault();
    const value = term.trim();
    const params = new URLSearchParams(location.pathname === '/' ? location.search : '');

    if (value) params.set('q', value);
    else params.delete('q');

    navigate({ pathname: '/', search: params.toString() ? `?${params.toString()}` : '' });
    onDone?.();
  };

  return (
    <form className={`nav-search ${className}`.trim()} role="search" onSubmit={submit}>
      <input
        className="nav-search-input"
        type="text"
        aria-label="Search stays by title or keyword"
        placeholder="Search stays, houses, offices..."
        value={term}
        onChange={(event) => setTerm(event.target.value)}
      />
      <button className="nav-search-button" type="submit" aria-label="Search">
        <RiSearchLine aria-hidden="true" />
      </button>
    </form>
  );
}

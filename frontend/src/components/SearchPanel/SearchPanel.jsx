import './SearchPanel.css';
import { useEffect, useMemo, useState } from 'react';
import {
  RiArrowDownSLine,
  RiCalendarLine,
  RiCheckLine,
  RiCloseLine,
  RiFilterLine,
  RiHotelBedLine,
  RiMapPin2Line,
  RiMoneyDollarCircleLine,
  RiSearchLine,
  RiSortDesc
} from 'react-icons/ri';
import { api } from '../../api/client.js';

const FILTER_KEYS = ['city', 'period', 'maxPrice', 'bedroomsMin', 'sort'];
const DEFAULT_FILTERS = {
  city: '',
  period: '',
  maxPrice: '',
  bedroomsMin: '',
  sort: 'newest'
};

const PERIOD_OPTIONS = [
  { value: '', label: 'Any Period' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' }
];

// The V1 API validates sort values as newest / price_asc / price_desc.
const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' }
];

const money = (value) => new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0
}).format(Number(value));

function pickFilters(source) {
  return FILTER_KEYS.reduce((result, key) => ({ ...result, [key]: source[key] ?? DEFAULT_FILTERS[key] }), {});
}

function FilterField({ id, label, Icon, display, open, role = 'listbox', onToggle, children, className = '' }) {
  return (
    <div
      className={`filter-field ${open ? 'is-open' : ''} ${className}`.trim()}
      data-filter-menu={id}
    >
      <button
        type="button"
        className="filter-trigger"
        aria-haspopup={role}
        aria-expanded={open}
        aria-controls={`${id}-menu`}
        onClick={onToggle}
      >
        <span className="filter-icon" aria-hidden="true"><Icon /></span>
        <span className="filter-copy">
          <span className="filter-label">{label}</span>
          <span className={`filter-value ${display === 'Any' || display.startsWith('Any ') ? 'is-placeholder' : ''}`}>
            {display}
          </span>
        </span>
        <RiArrowDownSLine className="filter-chevron" aria-hidden="true" />
      </button>

      <div
        id={`${id}-menu`}
        className={`filter-menu ${open ? 'is-open' : ''}`}
        role={role}
        aria-label={`${label} options`}
      >
        {children}
      </div>
    </div>
  );
}

function FilterOption({ selected, onSelect, children }) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      className={`filter-option ${selected ? 'is-selected' : ''}`}
      onClick={onSelect}
    >
      <span>{children}</span>
      {selected && <RiCheckLine className="filter-check" aria-hidden="true" />}
    </button>
  );
}

export function SearchPanel({ filters, onChange, onSubmit }) {
  const [options, setOptions] = useState({ cities: [], bedrooms: [], prices: [] });
  const [openMenu, setOpenMenu] = useState(null);
  const [citySearch, setCitySearch] = useState('');
  const [priceInput, setPriceInput] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [draft, setDraft] = useState(() => pickFilters(filters));

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    api.get('/search/properties?limit=100', { signal: controller.signal })
      .then(({ data }) => {
        if (!active) return;
        const items = data?.properties || data?.items || [];
        const cities = [...new Set(items
          .map((item) => item.address?.city || item.city)
          .filter(Boolean))].sort((a, b) => a.localeCompare(b));
        const bedrooms = [...new Set(items
          .flatMap((item) => item.attributes || [])
          .filter((attribute) => attribute.key === 'bedrooms' && attribute.numberValue != null)
          .map((attribute) => Number(attribute.numberValue)))].sort((a, b) => a - b);
        const prices = [...new Set(items
          .flatMap((item) => item.pricing?.rates || [])
          .map((rate) => Number(rate.amountMinor || 0) / 100)
          .filter((amount) => Number.isFinite(amount) && amount > 0))]
          .sort((a, b) => a - b)
          .slice(0, 12);

        setOptions({ cities, bedrooms, prices });
      })
      .catch(() => {});

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    if (mobileOpen) setDraft(pickFilters(filters));
  }, [mobileOpen]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth > 900) {
        setMobileOpen(false);
        setOpenMenu(null);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!openMenu && !mobileOpen) return undefined;

    const onPointerDown = (event) => {
      if (!openMenu) return;
      const target = event.target instanceof Element ? event.target : null;
      if (!target?.closest(`[data-filter-menu="${openMenu}"]`)) setOpenMenu(null);
    };

    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      if (openMenu) setOpenMenu(null);
      else setMobileOpen(false);
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenu, mobileOpen]);

  const toggleMenu = (id) => setOpenMenu((current) => (current === id ? null : id));

  const cityOptions = useMemo(() => (
    [...new Set([...options.cities, filters.city, draft.city].filter(Boolean))]
      .sort((a, b) => a.localeCompare(b))
  ), [options.cities, filters.city, draft.city]);

  const bedroomOptions = useMemo(() => (
    [...new Set([...options.bedrooms, Number(filters.bedroomsMin), Number(draft.bedroomsMin)]
      .filter((value) => Number.isInteger(value) && value >= 0))].sort((a, b) => a - b)
  ), [options.bedrooms, filters.bedroomsMin, draft.bedroomsMin]);

  const activeCount = FILTER_KEYS.filter((key) => (
    key === 'sort' ? filters.sort !== DEFAULT_FILTERS.sort : filters[key] !== ''
  )).length;

  const labelFor = (list, value, fallback) => list.find((option) => option.value === value)?.label || fallback;

  const applyDesktop = (key, value) => {
    onChange(key, value);
    setOpenMenu(null);
  };

  const applyDraft = (key, value) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const applyMobile = () => {
    FILTER_KEYS.forEach((key) => {
      if (draft[key] !== filters[key]) onChange(key, draft[key]);
    });
    setMobileOpen(false);
    setOpenMenu(null);
  };

  const clearMobile = () => {
    setDraft({ ...DEFAULT_FILTERS });
    setCitySearch('');
    setPriceInput('');
  };

  const renderFields = (source, apply, prefix) => {
    const id = (name) => `${prefix}-${name}`;
    const visibleCities = cityOptions.filter((city) => (
      !citySearch || city.toLowerCase().includes(citySearch.toLowerCase())
    ));
    const customCity = citySearch.trim() && !visibleCities.some((city) => city.toLowerCase() === citySearch.trim().toLowerCase())
      ? citySearch.trim()
      : null;
    const choosePrice = (value) => {
      apply('maxPrice', value);
      setPriceInput(value ? String(value) : '');
      setOpenMenu(null);
    };

    return (
      <>
        <FilterField
          id={id('city')}
          // label="City"
          Icon={RiMapPin2Line}
          display={source.city || 'Any City'}
          open={openMenu === id('city')}
          role="dialog"
          onToggle={() => toggleMenu(id('city'))}
        >
          <div className="filter-search">
            {/* <RiSearchLine aria-hidden="true" /> */}
            <input
              type="search"
              value={citySearch}
              placeholder="Search cities"
              aria-label="Search cities"
              onChange={(event) => setCitySearch(event.target.value)}
            />
          </div>
          <div className="filter-options">
            <FilterOption selected={!source.city} onSelect={() => { apply('city', ''); setOpenMenu(null); }}>
              Any City
            </FilterOption>
            {visibleCities.map((city) => (
              <FilterOption
                key={city}
                selected={source.city === city}
                onSelect={() => { apply('city', city); setCitySearch(''); setOpenMenu(null); }}
              >
                {city}
              </FilterOption>
            ))}
            {customCity && (
              <FilterOption
                selected={source.city === customCity}
                onSelect={() => { apply('city', customCity); setCitySearch(''); setOpenMenu(null); }}
              >
                Use “{customCity}”
              </FilterOption>
            )}
            {!visibleCities.length && !customCity && <p className="filter-empty">No cities found</p>}
          </div>
        </FilterField>

        <FilterField
          id={id('period')}
          // label="Period"
          Icon={RiCalendarLine}
          display={labelFor(PERIOD_OPTIONS, source.period, 'Any Period')}
          open={openMenu === id('period')}
          onToggle={() => toggleMenu(id('period'))}
        >
          <div className="filter-options">
            {PERIOD_OPTIONS.map((option) => (
              <FilterOption
                key={option.value || 'any'}
                selected={source.period === option.value}
                onSelect={() => { apply('period', option.value); setOpenMenu(null); }}
              >
                {option.label}
              </FilterOption>
            ))}
          </div>
        </FilterField>

        <FilterField
          id={id('price')}
          // label="Max Price"
          Icon={RiMoneyDollarCircleLine}
          display={source.maxPrice ? `Up to ${money(source.maxPrice)}` : 'Any Price'}
          open={openMenu === id('price')}
          role="dialog"
          onToggle={() => toggleMenu(id('price'))}
        >
          <div className="filter-price-custom">
            <label htmlFor={`${id('price')}-custom`}>Custom amount</label>
            <div className="filter-price-input">
              <input
                id={`${id('price')}-custom`}
                type="number"
                min="0"
                value={priceInput}
                placeholder="Enter amount"
                onChange={(event) => setPriceInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter') return;
                  event.preventDefault();
                  choosePrice(priceInput.trim());
                }}
              />
              <button
                type="button"
                onClick={() => choosePrice(priceInput.trim())}
              >
                Apply
              </button>
            </div>
          </div>
          <div className="filter-options">
            <FilterOption selected={!source.maxPrice} onSelect={() => choosePrice('')}>
              Any Price
            </FilterOption>
            {options.prices.map((amount) => (
              <FilterOption
                key={amount}
                selected={Number(source.maxPrice) === amount}
                onSelect={() => choosePrice(String(amount))}
              >
                Up to {money(amount)}
              </FilterOption>
            ))}
          </div>
        </FilterField>

        <FilterField
          id={id('bedrooms')}
          // label="Bedrooms"
          Icon={RiHotelBedLine}
          display={source.bedroomsMin ? `${source.bedroomsMin}+ bedrooms` : 'Any Bedrooms'}
          open={openMenu === id('bedrooms')}
          onToggle={() => toggleMenu(id('bedrooms'))}
        >
          <div className="filter-options">
            <FilterOption selected={!source.bedroomsMin} onSelect={() => { apply('bedroomsMin', ''); setOpenMenu(null); }}>
              Any
            </FilterOption>
            {bedroomOptions.map((count) => (
              <FilterOption
                key={count}
                selected={Number(source.bedroomsMin) === count}
                onSelect={() => { apply('bedroomsMin', String(count)); setOpenMenu(null); }}
              >
                {count}+ {count === 1 ? 'bedroom' : 'bedrooms'}
              </FilterOption>
            ))}
          </div>
        </FilterField>

        <FilterField
          id={id('sort')}
          // label="Sort By"
          Icon={RiSortDesc}
          display={labelFor(SORT_OPTIONS, source.sort, 'Newest First')}
          open={openMenu === id('sort')}
          onToggle={() => toggleMenu(id('sort'))}
        >
          <div className="filter-options">
            {SORT_OPTIONS.map((option) => (
              <FilterOption
                key={option.value}
                selected={source.sort === option.value}
                onSelect={() => { apply('sort', option.value); setOpenMenu(null); }}
              >
                {option.label}
              </FilterOption>
            ))}
          </div>
        </FilterField>
      </>
    );
  };

  return (
    <>
      <form className="search-panel" onSubmit={onSubmit}>
        {renderFields(filters, applyDesktop, 'desktop')}
      </form>

      <div className="search-mobile-bar">
        <button type="button" onClick={() => setMobileOpen(true)}>
          <RiFilterLine aria-hidden="true" />
          <span>Filters</span>
          {activeCount > 0 && <span className="filter-count">{activeCount}</span>}
        </button>
      </div>

      <div
        className={`search-drawer-backdrop ${mobileOpen ? 'is-open' : ''}`}
        onClick={() => { setMobileOpen(false); setOpenMenu(null); }}
        aria-hidden="true"
      />

      <div
        className={`search-drawer ${mobileOpen ? 'is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Property filters"
        aria-hidden={!mobileOpen}
      >
        <div className="search-drawer-head">
          <div>
            <span className="search-drawer-eyebrow">Refine stays</span>
            <h2>Filters</h2>
          </div>
          <button
            type="button"
            className="search-drawer-close"
            aria-label="Close filters"
            onClick={() => { setMobileOpen(false); setOpenMenu(null); }}
          >
            <RiCloseLine aria-hidden="true" />
          </button>
        </div>

        <div className="search-drawer-content">
          {renderFields(draft, applyDraft, 'mobile')}
        </div>

        <div className="search-drawer-footer">
          <button type="button" className="filter-clear" onClick={clearMobile}>Clear Filters</button>
          <button type="button" className="filter-apply" onClick={applyMobile}>Apply Filters</button>
        </div>
      </div>
    </>
  );
}

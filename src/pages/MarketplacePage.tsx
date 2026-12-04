import { useDeferredValue, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Bookmark, Grid2X2, List, Plus, Search } from 'lucide-react';
import { useReLoop } from '../context/ReLoopContext';
import { SafeImage } from '../components/SafeImage';
import { formatInrFromPaise } from '../lib/lifecycle';
import { listingImageTransitionName } from '../lib/motion';

const PAGE_SIZE = 9;
const conditions = ['new', 'like_new', 'good', 'fair', 'for_parts', 'scrap'];

export function MarketplacePage() {
  const { listings, savedListingIds, toggleSavedListing, t, lang, firebaseUser } = useReLoop();
  const hindi = lang === 'hi';
  const [params, setParams] = useSearchParams();
  const search = params.get('q') ?? '';
  const category = params.get('category') ?? '';
  const locality = params.get('locality') ?? '';
  const condition = params.get('condition') ?? '';
  const material = params.get('material') ?? '';
  const sort = params.get('sort') ?? '';
  const listView = params.get('view') === 'list';
  const deferredSearch = useDeferredValue(search);
  const catalog = useMemo(() => listings.filter((item) => item.status === 'active'), [listings]);
  const materials = useMemo(() => [...new Set(catalog.map((item) => item.materialCategory))].sort(), [catalog]);
  const localities = useMemo(() => [...new Set(catalog.map((item) => item.generalLocality))].sort(), [catalog]);
  const filtered = useMemo(() => {
    const needle = deferredSearch.trim().toLocaleLowerCase();
    const visible = catalog.filter((item) =>
      (!category || item.serviceCategory === category) &&
      (!locality || item.generalLocality === locality) &&
      (!condition || item.condition === condition) &&
      (!material || item.materialCategory === material) &&
      (!needle || [item.title, item.description, item.materialCategory].some((part) => part.toLocaleLowerCase().includes(needle)))
    );
    return visible.sort((a, b) => {
      if (sort === 'price-asc') return a.indicativePricePaise - b.indicativePricePaise;
      if (sort === 'price-desc') return b.indicativePricePaise - a.indicativePricePaise;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [catalog, category, locality, condition, material, sort, deferredSearch]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(params.get('page')) || 1)));

  function update(key: string, value: string) {
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (value) next.set(key, value);
      else next.delete(key);
      if (key !== 'page' && key !== 'view') next.delete('page');
      return next;
    }, { replace: key === 'q', preventScrollReset: true });
  }

  return (
    <div className="market-page page-container">
      <header className="market-heading">
        <div>
          <p className="region-label">{t.brand.region}</p>
          <h1>{t.nav.explore}</h1>
        </div>
        <Link to="/listings/create" className="action-primary"><Plus size={18} aria-hidden="true" />{hindi ? 'वस्तु सूचीबद्ध करें' : 'List an item'}</Link>
      </header>
      <section className="market-filter organic-glass" aria-label={hindi ? 'फ़िल्टर' : 'Listing filters'}>
        <label className="market-search">
          <Search size={19} aria-hidden="true" />
          <span className="sr-only">{hindi ? 'वस्तुएँ खोजें' : 'Search listings'}</span>
          <input type="search" placeholder={hindi ? 'वस्तु या सामग्री खोजें' : 'Search items or materials'} value={search} onChange={(event) => update('q', event.target.value)} />
        </label>
        <div className="market-selects">
          <label className="sr-only" htmlFor="market-category">{hindi ? 'श्रेणी' : 'Category'}</label>
          <select id="market-category" value={category} onChange={(event) => update('category', event.target.value)}>
            <option value="">{hindi ? 'सभी श्रेणियाँ' : 'All categories'}</option>
            {Object.entries(t.categories).map(([key, copy]) => <option value={key} key={key}>{copy.title}</option>)}
          </select>
          <label className="sr-only" htmlFor="market-material">{hindi ? 'सामग्री' : 'Material'}</label>
          <select id="market-material" value={material} onChange={(event) => update('material', event.target.value)}>
            <option value="">{hindi ? 'सभी सामग्रियाँ' : 'All materials'}</option>
            {materials.map((value) => <option key={value}>{value}</option>)}
          </select>
          <label className="sr-only" htmlFor="market-condition">{hindi ? 'स्थिति' : 'Condition'}</label>
          <select id="market-condition" value={condition} onChange={(event) => update('condition', event.target.value)}>
            <option value="">{hindi ? 'सभी स्थितियाँ' : 'Any condition'}</option>
            {conditions.map((value) => <option key={value} value={value}>{value.replaceAll('_', ' ')}</option>)}
          </select>
          <label className="sr-only" htmlFor="market-locality">{hindi ? 'क्षेत्र' : 'Locality'}</label>
          <select id="market-locality" value={locality} onChange={(event) => update('locality', event.target.value)}>
            <option value="">{hindi ? 'सभी क्षेत्र' : 'All localities'}</option>
            {localities.map((value) => <option key={value}>{value}</option>)}
          </select>
          <label className="sr-only" htmlFor="market-sort">{hindi ? 'क्रम' : 'Sort listings'}</label>
          <select id="market-sort" value={sort} onChange={(event) => update('sort', event.target.value)}>
            <option value="">{hindi ? 'नवीनतम' : 'Newest first'}</option>
            <option value="price-asc">{hindi ? 'मूल्य: कम से अधिक' : 'Price: low to high'}</option>
            <option value="price-desc">{hindi ? 'मूल्य: अधिक से कम' : 'Price: high to low'}</option>
          </select>
        </div>
      </section>
      <div className="market-results">
        <p aria-live="polite">{filtered.length} {hindi ? 'वस्तुएँ' : filtered.length === 1 ? 'item' : 'items'}</p>
        <div className="flex gap-1">
          <button type="button" className="market-icon" aria-label={hindi ? 'ग्रिड' : 'Grid view'} aria-pressed={!listView} onClick={() => update('view', '')}><Grid2X2 size={19} /></button>
          <button type="button" className="market-icon" aria-label={hindi ? 'सूची' : 'List view'} aria-pressed={listView} onClick={() => update('view', 'list')}><List size={19} /></button>
        </div>
      </div>
      {filtered.length ? (
        <ul className={listView ? 'market-list' : 'market-grid'}>
          {filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((item) => {
            const isSaved = savedListingIds.includes(item.id);
            return (
              <li key={item.id} className="market-item">
                <Link to={`/listings/${item.id}`} viewTransition tabIndex={-1} aria-hidden="true" className="market-photo" style={{ viewTransitionName: listingImageTransitionName(item.id) }}>
                  <SafeImage src={item.imageUrls[0]} alt="" />
                </Link>
                <div className="market-item-copy">
                  <p>{item.generalLocality} · {item.condition.replaceAll('_', ' ')}{__RELOOP_FIXTURES__ && item.isDemoData ? (hindi ? ' · नमूना' : ' · Demo') : ''}</p>
                  <h2><Link to={`/listings/${item.id}`} viewTransition>{item.title}</Link></h2>
                  <div><strong>{item.indicativePricePaise > 0 ? formatInrFromPaise(item.indicativePricePaise) : hindi ? 'मुफ़्त / अदला-बदली' : 'Free / exchange'}</strong><span>{item.availability}</span></div>
                </div>
                {!__RELOOP_FIXTURES__ && !firebaseUser ? (
                  <Link className="market-icon item-save" to="/login" state={{ returnTo: '/marketplace' + (params.size ? '?' + params : '') }} aria-label={hindi ? 'सहेजने के लिए साइन इन करें' : 'Sign in to save'}><Bookmark size={19} aria-hidden="true" /></Link>
                ) : <button type="button" className="market-icon item-save" aria-pressed={isSaved} aria-label={`${hindi ? 'सहेजें' : 'Save'} ${item.title}`} onClick={() => toggleSavedListing(item.id)}><Bookmark size={19} fill={isSaved ? 'currentColor' : 'none'} aria-hidden="true" /></button>}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="market-empty">
          <h2>{hindi ? 'कोई वस्तु नहीं मिली' : catalog.length ? 'No matching listings' : 'No listings available in your area yet'}</h2>
          <button type="button" className="text-link" onClick={() => setParams(listView ? { view: 'list' } : {}, { preventScrollReset: true })}>
            {hindi ? 'फ़िल्टर हटाएँ' : 'Clear filters'}<ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      )}
      {pages > 1 && (
        <nav className="flex flex-wrap items-center justify-center gap-3 py-6" aria-label={hindi ? 'पृष्ठ' : 'Result pages'}>
          <button className="action-secondary" type="button" disabled={page === 1} onClick={() => update('page', String(page - 1))}>{t.common.back}</button>
          <span>{page} / {pages}</span>
          <button className="action-secondary" type="button" disabled={page === pages} onClick={() => update('page', String(page + 1))}>{t.common.next}</button>
        </nav>
      )}
    </div>
  );
}

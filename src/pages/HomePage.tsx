import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Cpu, Gift, MapPin, Recycle, RefreshCw, Scale, Search, Wrench } from 'lucide-react';
import { useReLoop } from '../context/ReLoopContext';
import { SafeImage } from '../components/SafeImage';
import { calculateIndicativePricePaise, formatInrFromPaise } from '../lib/lifecycle';

const services = [
  ['recycle', Recycle],
  ['e-waste', Cpu],
  ['donate', Gift],
  ['repair', Wrench],
  ['exchange', RefreshCw],
  ['sell-scrap', Scale],
] as const;

export function HomePage() {
  const { t, lang, listings, partners, demoMode } = useReLoop();
  const navigate = useNavigate();
  const hindi = lang === 'hi';
  const scrapPartner = partners.find((partner) => partner.categories.includes('sell-scrap') && partner.available);
  const rates = scrapPartner?.indicativePricing.filter((rate) => rate.unit === 'kg') ?? [];
  const [material, setMaterial] = useState('');
  const [weight, setWeight] = useState('10');
  const [reference, setReference] = useState('');
  const rate = rates.find((entry) => entry.material === material) ?? rates[0];
  const weightKg = Number(weight);
  const canEstimate = Boolean(rate && weightKg > 0 && weightKg <= 1000);
  const featured = listings.filter((listing) => listing.status === 'active').slice(0, 3);

  function trackCollection(event: FormEvent) {
    event.preventDefault();
    const code = reference.trim();
    navigate(code ? `/track?${new URLSearchParams({ ref: code })}` : '/track');
  }

  return (
    <div className="home-page page-container">
      <section className="home-hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="region-label"><MapPin size={15} aria-hidden="true" /> {t.brand.region}</p>
          <h1 id="hero-title">{t.hero.headline}</h1>
          <p className="hero-description">{t.hero.subheadline}</p>
          <div className="hero-actions">
            <Link className="action-primary" to="/pickup">
              {t.hero.primaryCta}<ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link className="action-secondary" to="/sell-scrap">{t.nav.sellScrap}</Link>
          </div>
        </div>
        <figure className="hero-image">
          <img
            src="/photos/reuse-1200.webp"
            srcSet="/photos/reuse-640.webp 640w, /photos/reuse-860.webp 860w, /photos/reuse-1200.webp 1200w"
            sizes="(min-width: 1280px) 620px, (min-width: 768px) 46vw, 92vw"
            width="1200"
            height="800"
            fetchPriority="high"
            alt={hindi ? 'दूसरी ज़िंदगी के लिए तैयार रेडियो, किताबें और कपड़ा' : 'A vintage radio, used books and folded cloth arranged in sunlight'}
          />
        </figure>
      </section>

      <section className="service-band" aria-label={t.nav.services}>
        {services.map(([category, Icon]) => (
          <Link to={`/${category}`} key={category}>
            <Icon size={21} strokeWidth={1.65} aria-hidden="true" />
            <span>{t.categories[category].title}</span>
          </Link>
        ))}
      </section>

      <section className="home-discover" aria-labelledby="browse-title">
        <div>
          <div className="section-title">
            <h2 id="browse-title">{hindi ? 'आस-पास की वस्तुएँ' : 'Find something worth keeping'}</h2>
            <Link className="text-link" to="/marketplace">{t.nav.explore}<ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          {featured.length ? (
            <ul className="featured-list">
              {featured.map((item) => (
                <li key={item.id}>
                  <Link to={`/listings/${item.id}`}>
                    <SafeImage src={item.imageUrls[0]} alt="" aspectClassName="aspect-square" />
                    <div>
                      <p>{item.title}</p>
                      <span>{item.generalLocality}{__RELOOP_FIXTURES__ && item.isDemoData && (hindi ? ' · नमूना' : ' · Demo')}</span>
                    </div>
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-charcoal-muted">{hindi ? 'अभी कोई वस्तु उपलब्ध नहीं है।' : 'No listings are available yet.'}</p>}
        </div>
        <aside className="home-estimate">
          <Scale size={24} strokeWidth={1.5} aria-hidden="true" />
          <h2>{hindi ? 'कबाड़ का अनुमानित मूल्य' : 'Estimate your scrap value'}</h2>
          {rate ? (
            <>
              <p>{__RELOOP_FIXTURES__ && demoMode ? (hindi ? 'ये केवल उदाहरण दरें हैं।' : 'Illustrative rates. Final prices depend on verified weight and grade.') : (hindi ? 'अंतिम मूल्य सत्यापित वज़न पर निर्भर है।' : 'Final prices depend on verified weight and grade.')}</p>
              <div className="estimate-fields">
                <label>{hindi ? 'सामग्री' : 'Material'}
                  <select value={rate.material} onChange={(e) => setMaterial(e.target.value)}>
                    {rates.map((entry) => <option key={entry.material}>{entry.material}</option>)}
                  </select>
                </label>
                <label>{hindi ? 'वज़न (कि.ग्रा.)' : 'Weight (kg)'}
                  <input type="number" inputMode="decimal" min="0.1" max="1000" step="0.1" value={weight} onChange={(e) => setWeight(e.target.value)} />
                </label>
              </div>
              <div className="estimate-total">
                <output aria-live="polite">{canEstimate ? formatInrFromPaise(calculateIndicativePricePaise(weightKg, rate.ratePaise)) : '—'}</output>
                {canEstimate && (
                  <Link className="text-link" to={`/pickup?${new URLSearchParams({
                    category: 'sell-scrap', material: rate.material, weight, partnerId: scrapPartner!.id,
                  })}`}>{t.nav.pickup}<ArrowRight size={16} aria-hidden="true" /></Link>
                )}
              </div>
            </>
          ) : <p>{hindi ? 'अभी दरें उपलब्ध नहीं हैं।' : 'No partner rates are available yet.'}</p>}
        </aside>
      </section>

      <section className="home-tools" aria-label={hindi ? 'पिकअप और भागीदार' : 'Collections and partners'}>
        <form className="home-tracking" onSubmit={trackCollection}>
          <h2><label htmlFor="tracking-reference">{hindi ? 'अपना पिकअप ट्रैक करें' : 'Track your collection'}</label></h2>
          <div>
            <input id="tracking-reference" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="RLP-JBP-1001" maxLength={64} autoComplete="off" />
            <button type="submit" className="action-primary"><Search size={16} aria-hidden="true" />{hindi ? 'खोजें' : 'Track'}</button>
          </div>
        </form>
        <div className="home-directory">
          <Link className="text-link" to="/partners">{hindi ? 'स्थानीय भागीदार खोजें' : 'Discover collection partners'}<ArrowRight size={17} aria-hidden="true" /></Link>
          <Link className="text-link" to="/impact">{hindi ? 'अपना पर्यावरणीय प्रभाव देखें' : 'View your environmental impact'}<ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
      </section>
    </div>
  );
}

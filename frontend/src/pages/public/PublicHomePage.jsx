import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../../services/api';
import { useAuth } from '../../hooks/useContexts';
import CinematicIntro from './sections/CinematicIntro';
import SiteNavbar from './sections/SiteNavbar';
import PropertySearchSection from './sections/PropertySearchSection';
import FeaturedPropertiesSection from './sections/FeaturedPropertiesSection';
import PropertyCategoriesSection from './sections/PropertyCategoriesSection';
import WhyHomevillaSection from './sections/WhyHomevillaSection';
import LocationsSection from './sections/LocationsSection';
import HowItWorksSection from './sections/HowItWorksSection';
import ContactSection from './sections/ContactSection';
import HomeFooter from './sections/HomeFooter';
import './VeraneIntro.css';

const DEFAULT_FILTERS = {
  search: '',
  city: '',
  listingType: '',
  propertyType: '',
  budgetRange: '',
  minPrice: '',
  maxPrice: '',
  bedrooms: '',
  label: '',
};

function buildQueryParams(filters) {
  const params = { limit: 9 };
  if (filters.search?.trim()) params.search = filters.search.trim();
  if (filters.city?.trim()) params.city = filters.city.trim();
  if (filters.listingType) params.listingType = filters.listingType;
  if (filters.propertyType) params.propertyType = filters.propertyType;
  if (filters.bedrooms) params.bedrooms = filters.bedrooms;

  let minP = filters.minPrice;
  let maxP = filters.maxPrice;
  if (filters.budgetRange) {
    const [lo, hi] = filters.budgetRange.split('-');
    if (lo) minP = lo;
    if (hi) maxP = hi;
  }
  if (minP !== '' && minP !== undefined) params.minPrice = minP;
  if (maxP !== '' && maxP !== undefined) params.maxPrice = maxP;

  return params;
}

function buildCatalogUrl(filters) {
  const params = new URLSearchParams();
  if (filters.search?.trim()) params.set('search', filters.search.trim());
  if (filters.city?.trim()) params.set('city', filters.city.trim());
  if (filters.listingType) params.set('listingType', filters.listingType);
  if (filters.propertyType) params.set('propertyType', filters.propertyType);
  if (filters.bedrooms) params.set('bedrooms', filters.bedrooms);
  if (filters.budgetRange) params.set('budgetRange', filters.budgetRange);
  else {
    if (filters.minPrice) params.set('minPrice', filters.minPrice);
    if (filters.maxPrice) params.set('maxPrice', filters.maxPrice);
  }
  const qs = params.toString();
  return qs ? `/properties?${qs}` : '/properties';
}

function buildFilterSummary(filters) {
  if (filters.label) return filters.label;
  const parts = [];
  if (filters.listingType === 'SALE') parts.push('Buy');
  if (filters.listingType === 'RENT') parts.push('Rent');
  if (filters.propertyType) parts.push(filters.propertyType.replace('_', ' '));
  if (filters.bedrooms) parts.push(`${filters.bedrooms} BHK`);
  if (filters.city) parts.push(filters.city);
  else if (filters.search?.trim()) parts.push(`"${filters.search.trim()}"`);
  if (filters.budgetRange) parts.push('Budget Filtered');
  return parts.join(' • ');
}

export default function PublicHomePage() {
  const { isAuthenticated, user } = useAuth();
  const workspaceHref = isAuthenticated ? (user?.role === 'FIELD_AGENT' ? '/field' : '/admin') : '/login';

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(DEFAULT_FILTERS);
  const [properties, setProperties] = useState([]);
  const [allPublished, setAllPublished] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchProperties = useCallback(async (nextFilters) => {
    setLoading(true);
    try {
      const { data } = await api.get('/public/properties', { params: buildQueryParams(nextFilters) });
      setProperties(data.data || []);
    } catch {
      setProperties([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    api
      .get('/public/properties', { params: { limit: 12 } })
      .then((res) => {
        if (cancelled) return;
        const list = res.data.data || [];
        setProperties(list);
        setAllPublished(list);
      })
      .catch(() => {
        if (!cancelled) setProperties([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const scrollToSection = useCallback((sectionId) => {
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleChangeFilters = useCallback((patch) => {
    setFilters((prev) => ({ ...prev, ...patch, label: '' }));
  }, []);

  const handleSubmitSearch = useCallback(
    (e) => {
      e.preventDefault();
      const next = { ...filters, label: '' };
      setAppliedFilters(next);
      fetchProperties(next);
      scrollToSection('featured-properties');
    },
    [filters, fetchProperties, scrollToSection]
  );

  const handleFilterAndScroll = useCallback(
    (patch) => {
      const next = { ...DEFAULT_FILTERS, ...patch };
      setFilters(next);
      setAppliedFilters(next);
      fetchProperties(next);
      scrollToSection('featured-properties');
    },
    [fetchProperties, scrollToSection]
  );

  const handleResetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setAppliedFilters(DEFAULT_FILTERS);
    fetchProperties(DEFAULT_FILTERS);
  }, [fetchProperties]);

  const catalogHref = useMemo(() => buildCatalogUrl(filters), [filters]);
  const activeFilterLabel = useMemo(() => buildFilterSummary(appliedFilters), [appliedFilters]);

  return (
    <div id="top" className="min-h-screen bg-[var(--hv-bg)] text-[var(--hv-text)]">
      {/* Introductory Scroll-Driven Architectural Showcase */}
      <CinematicIntro
        featuredProperties={allPublished}
        onScrollToSection={scrollToSection}
        onFilterAndScroll={handleFilterAndScroll}
      />

      {/* Full Website Sections Released Naturally Below Intro */}
      <div id="site-content" className="relative z-10 bg-[var(--hv-bg)] text-[var(--hv-text)]">
        <SiteNavbar
          onScrollToSection={scrollToSection}
          onFilterAndScroll={handleFilterAndScroll}
        />

        <main>
          <PropertySearchSection
            filters={filters}
            onChangeFilters={handleChangeFilters}
            onSubmitSearch={handleSubmitSearch}
            onResetFilters={handleResetFilters}
            catalogHref={catalogHref}
          />

          <FeaturedPropertiesSection
            properties={properties}
            loading={loading}
            activeFilterLabel={activeFilterLabel}
            catalogHref={catalogHref}
            onResetFilters={handleResetFilters}
          />

          <PropertyCategoriesSection onSelectCategory={handleFilterAndScroll} />

          <WhyHomevillaSection />

          <LocationsSection onSelectLocation={handleFilterAndScroll} />

          <HowItWorksSection />

          <ContactSection properties={allPublished} />
        </main>

        <HomeFooter
          workspaceHref={workspaceHref}
          isAuthenticated={isAuthenticated}
          onFilterAndScroll={handleFilterAndScroll}
          onScrollToSection={scrollToSection}
        />
      </div>
    </div>
  );
}

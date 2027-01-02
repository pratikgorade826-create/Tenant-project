import { useId, useState } from 'react';
import CompanyLogo from '../components/branding/CompanyLogo';
import { useBranding } from '../context/BrandingContext';
import './LandingPage.css';

const DEFAULT_PRIMARY_COLOR = '#2563eb';
const THEME_PRESETS = {
  blue: '#2563eb',
  green: '#15803d',
  purple: '#7c3aed',
  orange: '#c2410c',
};

const NAV_LINKS = [
  { href: '#features', label: 'Features' },
  { href: '#benefits', label: 'Benefits' },
  { href: '#how-it-works', label: 'How It Works' },
  { href: '#testimonials', label: 'Testimonials' },
];

const FEATURES = [
  {
    id: 'isolation',
    title: 'Multi-Tenant Isolation',
    description:
      'Dedicated tenant context and subdomain routing keep every organization’s workspaces, users, and records neatly separated.',
    icon: 'shield',
  },
  {
    id: 'branding',
    title: 'Dynamic White-Label Branding',
    description:
      'Switch tenant logos, palettes, and --primary-color CSS tokens dynamically without shipping separate frontend builds.',
    icon: 'palette',
  },
  {
    id: 'rbac',
    title: 'Role-Based Access Control',
    description:
      'Control destructive actions and administrative views cleanly with role checks and built-in confirmation dialogs.',
    icon: 'lock',
  },
  {
    id: 'audit',
    title: 'Audit Activity Visibility',
    description:
      'Filter, search, and export tenant audit logs across create, update, delete, login, and logout events.',
    icon: 'activity',
  },
  {
    id: 'workspaces',
    title: 'Modular Workspaces & Records',
    description:
      'Organize projects with status badges, priority tags, inline-validated forms, and instant skeleton loading states.',
    icon: 'layers',
  },
  {
    id: 'responsive',
    title: 'Mobile-First Accessibility',
    description:
      'Designed across desktop, tablet, and 320px+ mobile viewports with keyboard navigation and WCAG AA color contrast.',
    icon: 'devices',
  },
];

const BENEFITS = [
  'Launch new enterprise customer portals in minutes using reusable UI primitives.',
  'Eliminate hardcoded styles with automatic hover, focus ring, and tint derivation.',
  'Keep engineering teams productive with modular React components and semantic HTML.',
  'Deliver consistent states everywhere: loading skeletons, empty prompts, and toast alerts.',
];

const BENEFIT_STATS = [
  { label: 'Tenant Isolation', value: '100%' },
  { label: 'Theme Presets & Custom Hex', value: '4+' },
  { label: 'Target Breakpoint Support', value: '320px+' },
  { label: 'Contrast Standard', value: 'WCAG AA' },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Configure Tenant Identity',
    description:
      'Assign each organization a company subdomain, name, logo, and primary theme color.',
  },
  {
    step: '02',
    title: 'Set Roles & Workspaces',
    description:
      'Organize projects into dedicated workspaces and assign admin or member permissions per user.',
  },
  {
    step: '03',
    title: 'Monitor & Scale Confidently',
    description:
      'Track record activity, filter audit logs in real time, and adapt branding seamlessly as tenants grow.',
  },
];

const TESTIMONIALS = [
  {
    id: 't-1',
    quote:
      'Rolling out branded portals for 40+ enterprise customers used to take weeks. With TenantOS theming, onboarding happens the same day.',
    name: 'Ananya Verma',
    role: 'VP of Engineering',
    company: 'Northstar Cloud',
    initials: 'AV',
  },
  {
    id: 't-2',
    quote:
      'Having RBAC controls, inline form validation, and clean audit logs built into one cohesive UI saved our frontend team months.',
    name: 'Marcus Sterling',
    role: 'Product Lead',
    company: 'FinLedger Systems',
    initials: 'MS',
  },
  {
    id: 't-3',
    quote:
      'Our mobile field teams and desktop admins both get a fast, accessible experience without any layout quirks or clutter.',
    name: 'Claire Bennett',
    role: 'Director of Operations',
    company: 'GridPulse Logistics',
    initials: 'CB',
  },
];

function resolveThemeColor(color) {
  if (typeof color === 'string' && color.trim()) {
    const normalized = color.trim();
    return THEME_PRESETS[normalized.toLowerCase()] || normalized;
  }
  return '';
}

function FeatureIcon({ name }) {
  switch (name) {
    case 'shield':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case 'palette':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
          <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
          <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
          <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
          <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2Z" />
        </svg>
      );
    case 'lock':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          <rect width="18" height="11" x="3" y="11" rx="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      );
    case 'activity':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
        </svg>
      );
    case 'layers':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          <path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" />
          <path d="m22 12-8.6 3.91a2 2 0 0 1-1.66 0L2 12" />
          <path d="m22 17-8.6 3.91a2 2 0 0 1-1.66 0L2 17" />
        </svg>
      );
    case 'devices':
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          <rect width="14" height="20" x="5" y="2" rx="2" />
          <path d="M12 18h.01" />
        </svg>
      );
  }
}

function CheckIcon() {
  return (
    <svg
      className="landing-benefits__check-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

/**
 * Public multi-tenant SaaS home page featuring Navbar, Hero, Features, Benefits,
 * How It Works, Testimonials, and Footer.
 */
export function LandingPage({
  brandName = 'TenantOS',
  logoUrl = '',
  primaryColor,
  onGetStarted,
  onLearnMore,
  onCreateTenant,
  onRequestDemo,
  className = '',
}) {
  const branding = useBranding();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const heroTitleId = useId();
  const featuresTitleId = useId();
  const benefitsTitleId = useId();
  const stepsTitleId = useId();
  const testimonialsTitleId = useId();
  const ctaTitleId = useId();
  const mobileMenuId = useId();

  const resolvedBrandName =
    (typeof brandName === 'string' && brandName.trim()) ||
    branding?.companyName ||
    'TenantOS';
  const resolvedLogoUrl =
    (typeof logoUrl === 'string' && logoUrl.trim()) ||
    branding?.logoUrl ||
    '';
  const resolvedPrimaryColor =
    resolveThemeColor(primaryColor) ||
    resolveThemeColor(branding?.primaryColor) ||
    DEFAULT_PRIMARY_COLOR;

  const handleGetStarted = () => {
    setMobileMenuOpen(false);
    if (typeof onGetStarted === 'function') {
      onGetStarted();
    }
  };

  const handleLearnMore = () => {
    if (typeof onLearnMore === 'function') {
      onLearnMore();
      return;
    }
    const target = document.getElementById('features');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleCreateTenant = () => {
    if (typeof onCreateTenant === 'function') {
      onCreateTenant();
      return;
    }
    if (typeof onGetStarted === 'function') {
      onGetStarted();
    }
  };

  const handleRequestDemo = () => {
    if (typeof onRequestDemo === 'function') {
      onRequestDemo();
      return;
    }
    const target = document.getElementById('how-it-works');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div
      className={`landing-page ${className}`.trim()}
      style={{ '--primary-color': resolvedPrimaryColor }}
    >
      <header className="landing-nav">
        <nav className="landing-nav__inner" aria-label="Primary navigation">
          <a href="#top" className="landing-nav__brand">
            <CompanyLogo
              logoUrl={resolvedLogoUrl}
              companyName={resolvedBrandName}
              size="small"
            />
            <span className="landing-nav__brand-name">{resolvedBrandName}</span>
          </a>

          <button
            type="button"
            className="landing-nav__toggle"
            aria-expanded={mobileMenuOpen}
            aria-controls={mobileMenuId}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {mobileMenuOpen ? (
                <>
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </>
              ) : (
                <>
                  <path d="M3 6h18" />
                  <path d="M3 12h18" />
                  <path d="M3 18h18" />
                </>
              )}
            </svg>
          </button>

          <div
            id={mobileMenuId}
            className={`landing-nav__menu ${
              mobileMenuOpen ? 'landing-nav__menu--open' : ''
            }`.trim()}
          >
            <ul className="landing-nav__links">
              {NAV_LINKS.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="landing-nav__link"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>

            <button
              type="button"
              className="landing-btn landing-btn--primary landing-nav__cta"
              onClick={handleGetStarted}
            >
              Get Started
            </button>
          </div>
        </nav>
      </header>

      <main id="top" className="landing-main">
        <section className="landing-hero" aria-labelledby={heroTitleId}>
          <div className="landing-container landing-hero__grid">
            <div className="landing-hero__content">
              <span className="landing-eyebrow">
                Multi-Tenant Enterprise Platform
              </span>
              <h1 id={heroTitleId} className="landing-hero__title">
                {resolvedBrandName}: Modular Workspaces Built for Every Tenant
              </h1>
              <p className="landing-hero__description">
                Empower B2B teams with isolated workspaces, white-label tenant
                theming, role-based access control, and real-time audit trails—all
                inside one fast, responsive interface.
              </p>

              <div className="landing-hero__actions">
                <button
                  type="button"
                  className="landing-btn landing-btn--primary"
                  onClick={handleGetStarted}
                >
                  Get Started
                </button>
                <button
                  type="button"
                  className="landing-btn landing-btn--secondary"
                  onClick={handleLearnMore}
                >
                  Learn More
                </button>
              </div>
            </div>

            <div className="landing-hero__visual" aria-hidden="true">
              <div className="landing-mockup">
                <div className="landing-mockup__bar">
                  <div className="landing-mockup__dots">
                    <span />
                    <span />
                    <span />
                  </div>
                  <span className="landing-mockup__pill">
                    acme.tenantos.app
                  </span>
                </div>

                <div className="landing-mockup__body">
                  <div className="landing-mockup__stats">
                    <div className="landing-mockup__stat">
                      <span>Workspaces</span>
                      <strong>24</strong>
                    </div>
                    <div className="landing-mockup__stat">
                      <span>Active Users</span>
                      <strong>148</strong>
                    </div>
                    <div className="landing-mockup__stat">
                      <span>Uptime SLA</span>
                      <strong>99.9%</strong>
                    </div>
                  </div>

                  <div className="landing-mockup__rows">
                    <div className="landing-mockup__row">
                      <span className="landing-mockup__dot landing-mockup__dot--primary" />
                      <span>Enterprise SSO Portal</span>
                      <em>Active</em>
                    </div>
                    <div className="landing-mockup__row">
                      <span className="landing-mockup__dot landing-mockup__dot--green" />
                      <span>SOC 2 Audit Export</span>
                      <em>Ready</em>
                    </div>
                    <div className="landing-mockup__row">
                      <span className="landing-mockup__dot landing-mockup__dot--amber" />
                      <span>Q1 Onboarding Queue</span>
                      <em>Pending</em>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="features"
          className="landing-section"
          aria-labelledby={featuresTitleId}
        >
          <div className="landing-container">
            <header className="landing-section__header">
              <span className="landing-eyebrow">Platform Capabilities</span>
              <h2 id={featuresTitleId} className="landing-section__title">
                Everything Needed to Run Multi-Tenant SaaS
              </h2>
              <p className="landing-section__subtitle">
                Production-ready modules engineered for clarity, tenant isolation,
                and effortless branding customization.
              </p>
            </header>

            <ul className="landing-features__grid">
              {FEATURES.map((feature) => (
                <li key={feature.id} className="landing-features__item">
                  <article className="landing-feature-card">
                    <span className="landing-feature-card__icon" aria-hidden="true">
                      <FeatureIcon name={feature.icon} />
                    </span>
                    <h3 className="landing-feature-card__title">
                      {feature.title}
                    </h3>
                    <p className="landing-feature-card__desc">
                      {feature.description}
                    </p>
                  </article>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          id="benefits"
          className="landing-section landing-section--muted"
          aria-labelledby={benefitsTitleId}
        >
          <div className="landing-container landing-benefits__grid">
            <div className="landing-benefits__copy">
              <span className="landing-eyebrow">Why Teams Choose Us</span>
              <h2 id={benefitsTitleId} className="landing-section__title">
                Scale Enterprise Customers Without UI Rewrites
              </h2>
              <p className="landing-section__subtitle">
                Deliver a cohesive experience tailored to each tenant while keeping
                your frontend codebase modular and maintainable.
              </p>

              <ul className="landing-benefits__list">
                {BENEFITS.map((benefit) => (
                  <li key={benefit} className="landing-benefits__list-item">
                    <span className="landing-benefits__check" aria-hidden="true">
                      <CheckIcon />
                    </span>
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="landing-benefits__stats">
              {BENEFIT_STATS.map((stat) => (
                <div key={stat.label} className="landing-benefit-stat">
                  <strong>{stat.value}</strong>
                  <span>{stat.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          id="how-it-works"
          className="landing-section"
          aria-labelledby={stepsTitleId}
        >
          <div className="landing-container">
            <header className="landing-section__header">
              <span className="landing-eyebrow">Simple Workflow</span>
              <h2 id={stepsTitleId} className="landing-section__title">
                How It Works
              </h2>
              <p className="landing-section__subtitle">
                Launch customized tenant portals in three straightforward steps.
              </p>
            </header>

            <ol className="landing-steps__grid">
              {HOW_IT_WORKS_STEPS.map((item) => (
                <li key={item.step} className="landing-steps__item">
                  <article className="landing-step-card">
                    <span className="landing-step-card__badge">{item.step}</span>
                    <h3 className="landing-step-card__title">{item.title}</h3>
                    <p className="landing-step-card__desc">{item.description}</p>
                  </article>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section
          id="testimonials"
          className="landing-section landing-section--muted"
          aria-labelledby={testimonialsTitleId}
        >
          <div className="landing-container">
            <header className="landing-section__header">
              <span className="landing-eyebrow">Customer Stories</span>
              <h2 id={testimonialsTitleId} className="landing-section__title">
                Trusted by Growing B2B Teams
              </h2>
              <p className="landing-section__subtitle">
                See how engineering and operations leaders standardize customer
                portals with {resolvedBrandName}.
              </p>
            </header>

            <ul className="landing-testimonials__grid">
              {TESTIMONIALS.map((item) => (
                <li key={item.id} className="landing-testimonials__item">
                  <figure className="landing-testimonial-card">
                    <blockquote className="landing-testimonial-card__quote">
                      “{item.quote}”
                    </blockquote>
                    <figcaption className="landing-testimonial-card__author">
                      <span
                        className="landing-testimonial-card__avatar"
                        aria-hidden="true"
                      >
                        {item.initials}
                      </span>
                      <div className="landing-testimonial-card__meta">
                        <strong>{item.name}</strong>
                        <span>
                          {item.role}, {item.company}
                        </span>
                      </div>
                    </figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          className="landing-section landing-cta-section"
          aria-labelledby={ctaTitleId}
        >
          <div className="landing-container">
            <div className="landing-cta-card">
              <div className="landing-cta-card__content">
                <span className="landing-eyebrow">Tenant Onboarding</span>
                <h2 id={ctaTitleId} className="landing-cta-card__title">
                  Ready to Get Started?
                </h2>
                <p className="landing-cta-card__description">
                  Create your organization&apos;s dedicated tenant workspace in
                  minutes with isolated data, custom branding, and built-in role
                  permissions.
                </p>
              </div>

              <div className="landing-cta-card__actions">
                <button
                  type="button"
                  className="landing-btn landing-btn--primary"
                  onClick={handleCreateTenant}
                >
                  Create Tenant
                </button>
                <button
                  type="button"
                  className="landing-btn landing-btn--secondary"
                  onClick={handleRequestDemo}
                >
                  Request Demo
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-container landing-footer__inner">
          <div className="landing-footer__brand">
            <CompanyLogo
              logoUrl={resolvedLogoUrl}
              companyName={resolvedBrandName}
              size="small"
            />
            <div>
              <strong className="landing-footer__name">
                {resolvedBrandName}
              </strong>
              <p className="landing-footer__tagline">
                Multi-tenant workspaces, RBAC, and branded SaaS dashboards.
              </p>
            </div>
          </div>

          <nav className="landing-footer__links" aria-label="Footer navigation">
            {NAV_LINKS.map((item) => (
              <a key={item.href} href={item.href} className="landing-footer__link">
                {item.label}
              </a>
            ))}
          </nav>

          <p className="landing-footer__copy">
            &copy; {new Date().getFullYear()} {resolvedBrandName}. All rights
            reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;

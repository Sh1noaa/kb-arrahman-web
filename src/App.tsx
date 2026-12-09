import React, { useCallback, useEffect, useState } from 'react';
import {
  fetchPublicAchievements,
  fetchPublicDocumentation,
  getAdminMe,
} from './api';
import { DocumentationSection } from './components/DocumentationSection';
import { HeroSection } from './components/HeroSection';
import { LandingFooter } from './components/LandingFooter';
import { LandingHeader } from './components/LandingHeader';
import { PrestasiSection } from './components/PrestasiSection';
import { ProfilSection } from './components/ProfilSection';
import { SpmbSection } from './components/SpmbSection';
import { VisiMisiSection } from './components/VisiMisiSection';
import { WhatsAppWidget } from './components/WhatsAppWidget';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AdminLogin } from './components/admin/AdminLogin';
import type { AchievementItem, AdminUser, DocumentationItem } from './types';

const ADMIN_ROUTE = (import.meta.env.VITE_ADMIN_PATH || '/kelola-ibu-69827495').replace(/\/+$/, '');

function isAdminPath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '');
  return clean === ADMIN_ROUTE || clean.startsWith(`${ADMIN_ROUTE}/`);
}

const OBSERVED_IDS = ['beranda', 'profil', 'visi-misi', 'prestasi', 'dokumentasi', 'spmb'];

export function App() {
  const [routeIsAdmin, setRouteIsAdmin] = useState<boolean>(() =>
    isAdminPath(window.location.pathname)
  );
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [docs, setDocs] = useState<DocumentationItem[]>([]);
  const [docsLoading, setDocsLoading] = useState(true);
  const [docsError, setDocsError] = useState('');

  const [achievements, setAchievements] = useState<AchievementItem[]>([]);
  const [achLoading, setAchLoading] = useState(true);
  const [achError, setAchError] = useState('');

  const [activeSection, setActiveSection] = useState('beranda');

  const navigate = useCallback((toAdmin: boolean) => {
    const target = toAdmin ? ADMIN_ROUTE : '/';
    if (window.location.pathname !== target) {
      window.history.pushState({}, '', target);
    }
    setRouteIsAdmin(toAdmin);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onPop = () => {
      setRouteIsAdmin(isAdminPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    document.title = routeIsAdmin
      ? 'Panel Admin | KB Ar-Rahman Purwakarta'
      : 'KB Ar-Rahman | Kelompok Bermain Ceria & Islami di Purwakarta';
  }, [routeIsAdmin]);

  useEffect(() => {
    let alive = true;
    getAdminMe()
      .then((user) => {
        if (alive) setAdminUser(user);
      })
      .catch(() => {
        if (alive) setAdminUser(null);
      })
      .finally(() => {
        if (alive) setAuthChecked(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  const loadDocs = useCallback(async () => {
    setDocsLoading(true);
    setDocsError('');
    try {
      const items = await fetchPublicDocumentation();
      setDocs(items);
    } catch (err) {
      setDocsError(err instanceof Error ? err.message : 'Gagal memuat dokumentasi.');
    } finally {
      setDocsLoading(false);
    }
  }, []);

  const loadAchievements = useCallback(async () => {
    setAchLoading(true);
    setAchError('');
    try {
      const items = await fetchPublicAchievements();
      setAchievements(items);
    } catch (err) {
      setAchError(err instanceof Error ? err.message : 'Gagal memuat prestasi.');
    } finally {
      setAchLoading(false);
    }
  }, []);

  const refreshPublic = useCallback(() => {
    void loadDocs();
    void loadAchievements();
  }, [loadDocs, loadAchievements]);

  useEffect(() => {
    refreshPublic();
  }, [refreshPublic]);

  useEffect(() => {
    if (routeIsAdmin) return;
    const updateActive = () => {
      const nearBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 80;
      if (nearBottom) {
        setActiveSection(OBSERVED_IDS[OBSERVED_IDS.length - 1]);
        return;
      }
      let current = OBSERVED_IDS[0];
      for (const id of OBSERVED_IDS) {
        const el = document.getElementById(id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= 170) {
          current = id;
        }
      }
      setActiveSection(current);
    };
    updateActive();
    window.addEventListener('scroll', updateActive, { passive: true });
    window.addEventListener('resize', updateActive, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateActive);
      window.removeEventListener('resize', updateActive);
    };
  }, [routeIsAdmin]);

  useEffect(() => {
    if (routeIsAdmin) return;
    const nodes = Array.from(
      document.querySelectorAll<HTMLElement>('.reveal-item:not(.is-visible)')
    );
    if (nodes.length === 0) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || typeof IntersectionObserver === 'undefined') {
      for (const node of nodes) node.classList.add('is-visible');
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.02, rootMargin: '0px 0px -8px 0px' }
    );

    const revealInView = () => {
      const vh = window.innerHeight;
      const atBottom = vh + window.scrollY >= document.documentElement.scrollHeight - 40;
      for (const node of nodes) {
        if (node.classList.contains('is-visible')) continue;
        const rect = node.getBoundingClientRect();
        if (atBottom || (rect.top < vh * 0.96 && rect.bottom > 0)) {
          node.classList.add('is-visible');
          observer.unobserve(node);
        }
      }
    };

    for (const node of nodes) {
      observer.observe(node);
    }
    revealInView();
    window.addEventListener('scroll', revealInView, { passive: true });
    window.addEventListener('resize', revealInView, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', revealInView);
      window.removeEventListener('resize', revealInView);
    };
  }, [routeIsAdmin, achLoading, docsLoading]);

  if (routeIsAdmin) {
    if (!authChecked) {
      return (
        <main className="admin-login-page">
          <div className="admin-login-card" role="status" aria-busy="true">
            <div className="skeleton" style={{ height: 48 }} />
            <div className="skeleton" style={{ height: 120 }} />
          </div>
        </main>
      );
    }

    if (!adminUser) {
      return (
        <AdminLogin
          onLoggedIn={(user) => setAdminUser(user)}
          onBackPublic={() => navigate(false)}
        />
      );
    }

    return (
      <AdminDashboard
        admin={adminUser}
        onAdminUpdated={(u) => setAdminUser(u)}
        onLoggedOut={() => setAdminUser(null)}
        onBackPublic={() => {
          refreshPublic();
          navigate(false);
        }}
        onPublicDataChanged={refreshPublic}
      />
    );
  }

  return (
    <>
      <a href="#konten-utama" className="skip-link">
        Lewati ke konten utama
      </a>

      <LandingHeader activeSection={activeSection} />

      <HeroSection />

      <main id="konten-utama">
        <ProfilSection />
        <VisiMisiSection />
        <PrestasiSection
          items={achievements}
          loading={achLoading}
          error={achError}
          onRetry={() => void loadAchievements()}
        />
        <DocumentationSection
          items={docs}
          loading={docsLoading}
          error={docsError}
          onRetry={() => void loadDocs()}
        />
        <SpmbSection />
      </main>

      <LandingFooter />
      <WhatsAppWidget />
    </>
  );
}

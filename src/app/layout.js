'use client';

import { AppProvider, useApp } from '@/context/AppContext';
import '@/app/globals.css';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Users, CheckSquare, Target, Settings, Plus, LogOut, UserCheck, BarChart3, PackageCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';

function LayoutShell({ children }) {
  const { user, isLoading, logout } = useApp();
  const pathname = usePathname();
  const router = useRouter();

  // Show nothing while auth state is being determined
  if (isLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', backgroundColor: 'var(--bg-primary)' }}>
        <div style={{ textAlign: 'center' }}>
          <div className="brand-logo-wrap" style={{ width: 52, height: 52, borderRadius: 14, margin: '0 auto 12px', padding: 6 }}>
            <img src="/logo.png" alt="Gigabyte CRM" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>Loading…</p>
        </div>
      </div>
    );
  }

  // Login page renders without shell
  if (pathname === '/login') {
    return <>{children}</>;
  }

  // If not logged in and not on login, show nothing (redirect handled by AppContext)
  if (!user) return null;

  const isInHouseOfficer = user.role_id === 'in_house_officer';

  return (
    <div className="app-container">
      {/* Desktop Sidebar Navigation */}
      <aside className="sidebar">
        <div style={{ marginBottom: 28, display: 'flex', alignItems: 'center', gap: 11, padding: '2px 4px' }}>
          <div className="brand-logo-wrap" style={{ width: 38, height: 38, borderRadius: 10, padding: 5 }}>
            <img src="/logo.png" alt="Gigabyte CRM" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </div>
          <div>
            <span style={{ fontWeight: 800, fontSize: 16, letterSpacing: '-0.02em', display: 'block', lineHeight: 1.15 }}>GIGABYTE</span>
            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--accent-color-deep)', letterSpacing: '0.08em' }}>CRM SUITE</span>
          </div>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: 5, flex: 1 }}>
          {!isInHouseOfficer && (
            <>
              <Link href="/" className={`sidebar-nav-link ${pathname === '/' ? 'active' : ''}`}>
                <Home size={18} /> Home
              </Link>
              <Link href="/leads" className={`sidebar-nav-link ${pathname.startsWith('/leads') ? 'active' : ''}`}>
                <Users size={18} /> Leads
              </Link>
              <Link href="/opportunities" className={`sidebar-nav-link ${pathname.startsWith('/opportunities') ? 'active' : ''}`}>
                <Target size={18} /> Opportunities
              </Link>
              <Link href="/followups" className={`sidebar-nav-link ${pathname.startsWith('/followups') ? 'active' : ''}`}>
                <CheckSquare size={18} /> Follow-ups
              </Link>
              <Link href="/reports" className={`sidebar-nav-link ${pathname.startsWith('/reports') ? 'active' : ''}`}>
                <BarChart3 size={18} /> Reports
              </Link>
            </>
          )}
          <Link href="/in-house" className={`sidebar-nav-link ${pathname.startsWith('/in-house') ? 'active' : ''}`}>
            <PackageCheck size={18} /> In-House
          </Link>
          <Link href="/setup" className={`sidebar-nav-link ${pathname === '/setup' ? 'active' : ''}`}>
            <Settings size={18} /> Setup
          </Link>
        </nav>

        {/* User info + logout — no role switcher */}
        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 32, height: 32, borderRadius: '50%', backgroundColor: 'var(--accent-color-light)', border: '1px solid var(--accent-color)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <UserCheck size={16} style={{ color: 'var(--accent-color)' }} />
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700 }}>{user.first_name} {user.last_name}</div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{user.role_name}</div>
            </div>
          </div>
          <button onClick={logout} className="btn btn-secondary" style={{ height: 36, fontSize: 12, justifyContent: 'center', gap: 6 }}>
            <LogOut size={14} /> Log Out
          </button>
        </div>
      </aside>

      {/* Main Screen Content */}
      <main className="main-content">
        {/* Mobile header bar */}
        <div className="mobile-header-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, borderBottom: '1px solid var(--border-color)', paddingBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <div className="brand-logo-wrap" style={{ width: 32, height: 32, borderRadius: 9, padding: 4 }}>
              <img src="/logo.png" alt="Gigabyte CRM" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </div>
            <span style={{ fontWeight: 800, fontSize: 16, letterSpacing: '-0.02em' }}>Gigabyte CRM</span>
          </div>
          {/* Only user name shown — no role switch button */}
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}>
            <UserCheck size={13} style={{ color: 'var(--accent-color)' }} />
            {user.first_name}
          </div>
        </div>

        {children}
      </main>

      {/* Mobile Floating Action Button (CRM only) */}
      {!isInHouseOfficer && (
        <button onClick={() => router.push('/leads/new')} className="fab" aria-label="Add Walk-In Lead">
          <Plus size={24} />
        </button>
      )}

      {/* Mobile Bottom Tab Navigation */}
      <nav className="bottom-nav">
        {!isInHouseOfficer && (
          <>
            <Link href="/" className={`nav-item ${pathname === '/' ? 'active' : ''}`}>
              <Home size={20} className="nav-icon" />
              <span>Home</span>
            </Link>
            <Link href="/leads" className={`nav-item ${pathname.startsWith('/leads') ? 'active' : ''}`}>
              <Users size={20} className="nav-icon" />
              <span>Leads</span>
            </Link>
            <Link href="/opportunities" className={`nav-item ${pathname.startsWith('/opportunities') ? 'active' : ''}`}>
              <Target size={20} className="nav-icon" />
              <span>Pipeline</span>
            </Link>
            <Link href="/followups" className={`nav-item ${pathname.startsWith('/followups') ? 'active' : ''}`}>
              <CheckSquare size={20} className="nav-icon" />
              <span>Follow-ups</span>
            </Link>
            <Link href="/reports" className={`nav-item ${pathname.startsWith('/reports') ? 'active' : ''}`}>
              <BarChart3 size={20} className="nav-icon" />
              <span>Reports</span>
            </Link>
          </>
        )}
        <Link href="/in-house" className={`nav-item ${pathname.startsWith('/in-house') ? 'active' : ''}`}>
          <PackageCheck size={20} className="nav-icon" />
          <span>In-House</span>
        </Link>
        <Link href="/setup" className={`nav-item ${pathname === '/setup' ? 'active' : ''}`}>
          <Settings size={20} className="nav-icon" />
          <span>Setup</span>
        </Link>
      </nav>

      <style jsx global>{`
        .mobile-header-bar {
          display: flex;
        }
        @media (min-width: 768px) {
          .mobile-header-bar {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <AppProvider>
          <LayoutShell>{children}</LayoutShell>
        </AppProvider>
      </body>
    </html>
  );
}

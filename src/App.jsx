import { Language, useLanguage, useLanguageSetting, translateContent } from './Language';
import React, { useState, useEffect } from 'react';

import FALLBACK_DATA from '../site.json';
import '@fontsource/cormorant-garamond/latin-400.css';
import '@fontsource/cormorant-garamond/latin-400-italic.css';
import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource-variable/plus-jakarta-sans';
import Consultation from './Consultation';
import Packages from './Packages';
import About from './About';
import Services from './Services';
import { Gallery, Reviews } from './Highlights';
import { Cover } from './Showcase';
import './styles.css';
import './showcase.css';
import './sections.css';

function isAdminRoute() {
  return window.location.pathname === '/admin' || window.location.hash === '#admin';
}

function navigateRoute(path) {
  window.history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export default function App() {
  const [data, setData] = useState(FALLBACK_DATA);
  const [isAdmin, setIsAdmin] = useState(isAdminRoute);
  const locale = useLanguageSetting(isAdmin);
  const { t, language } = locale;
  const displayData = React.useMemo(() => isAdmin ? data : translateContent(data, language), [data, language, isAdmin]);
  const [authToken, setAuthToken] = useState(() => localStorage.getItem('valika_admin_token') || '');
  const [loginError, setLoginError] = useState('');
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [leads, setLeads] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [leadForm, setLeadForm] = useState({ name: '', date: '', guests: '' });

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const loadData = async () => {
    try {
      const res = await fetch('/api/data');
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (e) {}
  };

  const loadLeads = async () => {
    try {
      const res = await fetch('/api/leads', {headers: { Authorization: 'Bearer ' + localStorage.getItem('valika_admin_token') }});
      if (res.ok) {
        const json = await res.json();
        setLeads(json);
      }
    } catch (e) {}
  };

  const loadEmployees = async () => {
    try {
      const res = await fetch('/api/employees');
      if (res.ok) {
        const json = await res.json();
        setEmployees(json);
      }
    } catch (e) {}
  };

  const checkAuth = async (token) => {
    if (!token) return false;
    try {
      const res = await fetch('/api/auth/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) {
        localStorage.removeItem('valika_admin_token');
        setAuthToken('');
        return false;
      }
      return true;
    } catch (e) {
      return false;
    }
  };

  useEffect(() => {
    loadData();
    const handleLocationChange = async () => {
      const admin = isAdminRoute();
      setIsAdmin(admin);
      if (admin) {
        const valid = await checkAuth(authToken);
        if (valid) {
          loadLeads();
          loadEmployees();
        }
      }
    };
    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    if (isAdminRoute()) {
      checkAuth(authToken).then(valid => {
        if (valid) {
          loadLeads();
          loadEmployees();
        }
      });
    }
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, [authToken]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm)
      });
      const json = await res.json();
      if (res.ok && json.token) {
        localStorage.setItem('valika_admin_token', json.token);
        setAuthToken(json.token);
        setLoginForm({ username: '', password: '' });
        loadLeads();
        loadEmployees();
        showToast('Login berhasil!');
      } else {
        setLoginError(json.error || 'Username atau password salah');
      }
    } catch (err) {
      setLoginError('Koneksi ke server gagal');
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/logout', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
    } catch (e) {}
    localStorage.removeItem('valika_admin_token');
    setAuthToken('');
    navigateRoute('/');
    setIsAdmin(false);
    showToast('Logout berhasil');
  };

  const handleLeadSubmit = async () => {
    try {
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(leadForm),
      });
      if (!response.ok) throw new Error();
    } catch {
      showToast(t('Permintaan belum tersimpan. Silakan coba lagi.'));
      return;
    }
    if (data.phone) {
      const choice = leadForm.packageName ? (language === 'en' ? ' My preferred package is ' : ' Paket pilihan saya ') + leadForm.packageName + '.' : '';
      window.open(waLink(language === 'en' ? `Hello Valika, I’m ${leadForm.name}. I’d like to discuss my wedding on ${leadForm.date}.${choice}` : `Halo Valika, saya ${leadForm.name} ingin konsultasi pernikahan tanggal ${leadForm.date}.${choice}`), '_blank');
    }
    showToast(t('Permintaan konsultasi tersimpan.'));
    setLeadForm({ name: '', date: '', guests: '' });
  };

  const handleSaveData = async (nextData) => {
    const payload = nextData || data;
    try {
      const res = await fetch('/api/data', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        showToast('Berhasil disimpan ke SQLite!');
        if (nextData) setData(nextData);
      } else {
        showToast('Gagal menyimpan ke database');
      }
    } catch (err) {
      showToast('Error koneksi database');
    }
  };

  const handleResetAdmin = async () => {
    if (!window.confirm('Reset data website ke konfigurasi awal SQLite?')) return;
    try {
      const res = await fetch('/api/data/reset', { method: 'POST' });
      if (res.ok) {
        const json = await res.json();
        setData(json.data);
        showToast('Data direset ke default SQLite!');
      }
    } catch (e) {
      showToast('Gagal mereset data');
    }
  };

  const handleDeleteLead = async (id) => {
    if (!window.confirm('Hapus riwayat konsultasi ini?')) return;
    try {
      const res = await fetch(`/api/leads/${id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast('Data konsultasi dihapus');
        loadLeads();
      }
    } catch (e) {
      showToast('Gagal menghapus lead');
    }
  };

  const handleToggleLeadStatus = async (lead) => {
    const nextStatus = lead.status === 'Dihubungi' ? 'Baru' : 'Dihubungi';
    try {
      const res = await fetch(`/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus })
      });
      if (res.ok) {
        showToast(`Status: ${nextStatus}`);
        loadLeads();
      }
    } catch (e) {
      showToast('Gagal mengubah status');
    }
  };

  const handleSaveEmployee = async (empData, id = null) => {
    try {
      const url = id ? `/api/employees/${id}` : '/api/employees';
      const method = id ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(empData)
      });
      if (res.ok) {
        showToast(id ? 'Data karyawan diperbarui!' : 'Karyawan baru ditambahkan!');
        loadEmployees();
      } else {
        showToast('Gagal menyimpan karyawan');
      }
    } catch (e) {
      showToast('Error koneksi server');
    }
  };

  const handleDeleteEmployee = async (id, name) => {
    if (!window.confirm(`Hapus karyawan "${name}"?`)) return;
    try {
      const res = await fetch(`/api/employees/${id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast('Karyawan dihapus');
        loadEmployees();
      }
    } catch (e) {
      showToast('Gagal menghapus');
    }
  };

  const handleToggleEmployeeStatus = async (emp) => {
    const nextStatus = emp.status === 'Aktif' ? 'Non-aktif' : 'Aktif';
    try {
      const res = await fetch(`/api/employees/${emp.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...emp, status: nextStatus })
      });
      if (res.ok) {
        showToast(`Status: ${nextStatus}`);
        loadEmployees();
      }
    } catch (e) {
      showToast('Gagal mengubah status');
    }
  };

  const waLink = (msg = t('Halo Valika Wedding, saya ingin konsultasi pernikahan')) =>
    data.phone ? `https://wa.me/${data.phone}?text=${encodeURIComponent(msg)}` : '#konsultasi';

  return (
    <div className="min-h-screen bg-brand-cream text-brand-charcoal font-sans antialiased">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-brand-charcoal text-white text-sm px-5 py-3 rounded-xl shadow-2xl flex items-center gap-2 border border-brand-gold/40 animate-fade">
          <span className="text-brand-gold font-bold">✓</span>
          <span>{toast}</span>
        </div>
      )}

      {isAdmin ? (
        authToken ? (
          <AdminDashboard
            data={data}
            setData={setData}
            leads={leads}
            employees={employees}
            onSave={handleSaveData}
            onReset={handleResetAdmin}
            onDeleteLead={handleDeleteLead}
            onToggleLeadStatus={handleToggleLeadStatus}
            onSaveEmployee={handleSaveEmployee}
            onDeleteEmployee={handleDeleteEmployee}
            onToggleEmployeeStatus={handleToggleEmployeeStatus}
            onBack={() => {
              navigateRoute('/');
              setIsAdmin(false);
            }}
            onLogout={handleLogout}
            showToast={showToast}
          />
        ) : (
          <AdminLoginView
            loginForm={loginForm}
            setLoginForm={setLoginForm}
            onLogin={handleLogin}
            error={loginError}
            onCancel={() => {
              navigateRoute('/');
              setIsAdmin(false);
            }}
          />
        )
      ) : (
        <Language.Provider value={locale}>
        <LandingView
          data={displayData}
          waLink={waLink}
          mobileMenuOpen={mobileMenuOpen}
          setMobileMenuOpen={setMobileMenuOpen}
          leadForm={leadForm}
          setLeadForm={setLeadForm}
          handleLeadSubmit={handleLeadSubmit}
        />
        </Language.Provider>
      )}
    </div>
  );
}

function LandingView({ data, waLink, mobileMenuOpen, setMobileMenuOpen, leadForm, setLeadForm, handleLeadSubmit }) {
  const { t } = useLanguage();
  return (
    <div className="valika-page" id="beranda">
      <Cover data={data} waLink={waLink} mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} />
      <About about={data.about} />
      <Services items={data.services} />

      <Gallery items={data.portfolio} />
      <Reviews items={data.testimonials} />

      <Packages packages={data.packages} phone={data.phone} waLink={waLink}
        onSelect={packageName => setLeadForm(prev => ({ ...prev, packageName }))} />

      <Consultation data={data} form={leadForm} setForm={setLeadForm} onSubmit={handleLeadSubmit} />

      {/* Footer */}
      <footer className="site-footer">
        <div className="footer-main">
          <div className="footer-brand">
            <a href="#beranda" aria-label={t('Valika Wedding Organizer, kembali ke beranda')}>
              <img src="/valika-white.png" alt="Valika Wedding Organizer" width="218" height="55" />
            </a>
            <p>{data.about.title}</p>
            <span>{t('Mataram, Lombok · Sejak 2019')}</span>
          </div>
          <nav aria-label={t('Navigasi footer')}>
            <h2>{t('Jelajahi')}</h2>
            <a href="#tentang">{t('Tentang Valika')}</a>
            <a href="#layanan">{t('Layanan')}</a>
            {!!data.portfolio?.length && <a href="#portofolio">{t('Portofolio')}</a>}
            {!!data.testimonials?.length && <a href="#testimoni">{t('Testimoni')}</a>}
            {!!data.packages.length && <a href="#paket">{t('Paket')}</a>}
          </nav>
          <div className="footer-contact">
            <h2>{t('Hubungi kami')}</h2>
            <p>{t('Sudah punya')} <em>{t('tanggal pilihan?')}</em></p>
            <a href={waLink()}>
              {data.phone ? t('Konsultasi via WhatsApp') : t('Mulai konsultasi')}
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" aria-hidden="true">
                <path d="M3 15 15 3M3 3h12v12" />
              </svg>
            </a>
          </div>
        </div>
        <div className="footer-base">
          <small>© {new Date().getFullYear()} Valika Wedding Organizer</small>
          <a href="#beranda">{t('Kembali ke atas')}
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" aria-hidden="true">
              <path d="M9 16V2M3 8l6-6 6 6" />
            </svg>
          </a>
        </div>
      </footer>
      <a className="floating-wa" href="https://wa.me/6282341081672"
        target="_blank" rel="noopener noreferrer"
        aria-label={t('Hubungi Valika lewat WhatsApp di +62 823-4108-1672')}>
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path fill="none" stroke="currentColor" strokeWidth="2.3"
            d="M5.2 22.6A12.7 12.7 0 1 1 10 27.1L3.4 29Z" />
          <path fill="currentColor" d="M11.2 9.1c.5 0 .8.1 1 .7l1.4 3.2c.2.5 0 .8-.3 1.2l-1 1.2c-.2.2-.2.5 0 .8a11 11 0 0 0 5.5 4.6c.4.2.6.1.9-.2l1.5-1.9c.3-.4.6-.4 1-.2l3 1.5c.5.2.6.4.5.9-.1 1.7-1.3 3-3.1 3.3-1.4.3-3.4-.3-5.4-1.3-3.3-1.6-5.8-4.4-7.4-7.3-1.2-2.4-.7-4.6.8-6 .4-.4.9-.5 1.6-.5Z"/>
        </svg>
      </a>
    </div>
  );
}

function AdminDashboard({
  data,
  setData,
  leads,
  employees = [],
  onSave,
  onReset,
  onDeleteLead,
  onToggleLeadStatus,
  onSaveEmployee,
  onDeleteEmployee,
  onToggleEmployeeStatus,
  onBack,
  onLogout,
  showToast
}) {
  const [activeTab, setActiveTab] = useState('overview');
  const [leadSearch, setLeadSearch] = useState('');
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [modal, setModal] = useState({ open: false, type: '', index: null, form: {} });

  const tabs = [
    { id: 'overview', label: 'Ringkasan & Leads', badge: leads.filter(l => l.status === 'Baru').length },
    { id: 'employees', label: 'Data Karyawan', count: (employees || []).length },
    { id: 'packages', label: 'Paket Pernikahan', count: (data.packages || []).length },
    { id: 'services', label: 'Layanan', count: (data.services || []).length },
    { id: 'portfolio', label: 'Portofolio', count: (data.portfolio || []).length },
    { id: 'testimonials', label: 'Testimoni', count: (data.testimonials || []).length },
    { id: 'content', label: 'Konten Website' }
  ];

  // Helper for immediate CRUD save
  const mutateAndSave = (updater) => {
    setData(prev => {
      const next = updater(prev);
      onSave(next);
      return next;
    });
  };

  // Modal handlers
  const openCreateModal = (type) => {
    let initialForm = {};
    if (type === 'package') {
      initialForm = { badge: 'Paket Baru', name: '', price: 'Rp 15.000.000', desc: '', featured: false, itemsText: '' };
    } else if (type === 'service') {
      initialForm = { title: '', desc: '', itemsText: '' };
    } else if (type === 'portfolio') {
      initialForm = { title: '', location: '', image: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=80' };
    } else if (type === 'testimonial') {
      initialForm = { name: '', event: '', quote: '' };
    } else if (type === 'employee') {
      initialForm = { name: '', role: '', phone: '', status: 'Aktif' };
    }
    setModal({ open: true, type, index: null, form: initialForm });
  };

  const openEditModal = (type, index, item) => {
    let form = { ...item };
    if (type === 'package' || type === 'service') {
      form.itemsText = (item.items || []).join('\n');
    }
    setModal({ open: true, type, index, form });
  };

  const closeModal = () => {
    setModal({ open: false, type: '', index: null, form: {} });
  };

  const handleModalSubmit = (e) => {
    e.preventDefault();
    const { type, index, form } = modal;

    if (type === 'employee') {
      onSaveEmployee(form, index);
      closeModal();
      return;
    }

    if (type === 'package') {
      const payload = {
        badge: form.badge || '',
        name: form.name || 'Paket',
        price: form.price || 'Rp 0',
        desc: form.desc || '',
        featured: !!form.featured,
        items: (form.itemsText || '').split('\n').map(s => s.trim()).filter(Boolean)
      };
      mutateAndSave(prev => {
        const list = [...(prev.packages || [])];
        if (index === null) list.push(payload);
        else list[index] = payload;
        return { ...prev, packages: list };
      });
      showToast(index === null ? 'Paket berhasil ditambahkan!' : 'Paket berhasil diperbarui!');
    } else if (type === 'service') {
      const payload = {
        title: form.title || 'Layanan',
        desc: form.desc || '',
        items: (form.itemsText || '').split('\n').map(s => s.trim()).filter(Boolean)
      };
      mutateAndSave(prev => {
        const list = [...(prev.services || [])];
        if (index === null) list.push(payload);
        else list[index] = payload;
        return { ...prev, services: list };
      });
      showToast(index === null ? 'Layanan berhasil ditambahkan!' : 'Layanan berhasil diperbarui!');
    } else if (type === 'portfolio') {
      const payload = {
        title: form.title || 'Pasangan',
        location: form.location || '',
        image: form.image || ''
      };
      mutateAndSave(prev => {
        const list = [...(prev.portfolio || [])];
        if (index === null) list.push(payload);
        else list[index] = payload;
        return { ...prev, portfolio: list };
      });
      showToast(index === null ? 'Portofolio berhasil ditambahkan!' : 'Portofolio berhasil diperbarui!');
    } else if (type === 'testimonial') {
      const payload = {
        name: form.name || 'Nama Pasangan',
        event: form.event || '',
        quote: form.quote || ''
      };
      mutateAndSave(prev => {
        const list = [...(prev.testimonials || [])];
        if (index === null) list.push(payload);
        else list[index] = payload;
        return { ...prev, testimonials: list };
      });
      showToast(index === null ? 'Testimoni berhasil ditambahkan!' : 'Testimoni berhasil diperbarui!');
    }
    closeModal();
  };

  const deleteItem = (key, idx, name) => {
    if (!window.confirm(`Hapus "${name || 'item ini'}"?`)) return;
    mutateAndSave(prev => ({
      ...prev,
      [key]: prev[key].filter((_, i) => i !== idx)
    }));
    showToast('Data berhasil dihapus dari SQLite');
  };

  const toggleFeaturedPackage = (idx) => {
    mutateAndSave(prev => {
      const list = [...(prev.packages || [])];
      list[idx] = { ...list[idx], featured: !list[idx].featured };
      return { ...prev, packages: list };
    });
    showToast('Status unggulan paket diubah');
  };

  const filteredLeads = leads.filter(l =>
    (l.name || '').toLowerCase().includes(leadSearch.toLowerCase()) ||
    (l.date || '').toLowerCase().includes(leadSearch.toLowerCase())
  );

  const filteredEmployees = (employees || []).filter(e =>
    (e.name || '').toLowerCase().includes(employeeSearch.toLowerCase()) ||
    (e.role || '').toLowerCase().includes(employeeSearch.toLowerCase())
  );

  return (
    <div className="bg-[#F8F7F4] min-h-screen text-brand-charcoal flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-stone-200 px-6 h-16 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <span className="font-serif text-2xl font-bold tracking-wider">VALIKA</span>
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-brand-gold/15 text-brand-gold-dark font-semibold uppercase tracking-wider">
            Admin Dashboard
          </span>
          <span className="hidden sm:inline-block text-xs bg-emerald-100 text-emerald-800 font-medium px-2 py-0.5 rounded">
            SQLite: valika.db
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="px-3.5 py-1.5 rounded-lg border border-stone-300 text-xs font-medium hover:bg-stone-50 transition"
          >
            Lihat Website
          </button>
          <button
            onClick={() => onSave()}
            className="px-4 py-1.5 rounded-lg bg-brand-gold hover:bg-brand-gold-dark text-white text-xs font-semibold uppercase tracking-wider transition shadow-sm"
          >
            Simpan SQLite
          </button>
          <button
            onClick={onLogout}
            className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-medium transition"
          >
            Logout
          </button>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col md:flex-row gap-6">
        {/* Sidebar Nav */}
        <aside className="w-full md:w-64 shrink-0 bg-white rounded-2xl border border-stone-200 p-3 h-fit shadow-sm">
          <div className="text-[11px] font-bold text-stone-400 uppercase tracking-widest px-3 py-2">
            Menu Dashboard
          </div>
          <nav className="space-y-1">
            {tabs.map(t => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition ${
                    active
                      ? 'bg-brand-gold text-white font-semibold shadow-sm'
                      : 'text-stone-600 hover:bg-stone-100'
                  }`}
                >
                  <span>{t.label}</span>
                  {t.badge > 0 && (
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      active ? 'bg-white text-brand-gold' : 'bg-red-500 text-white'
                    }`}>
                      {t.badge} Baru
                    </span>
                  )}
                  {t.count !== undefined && !t.badge && (
                    <span className={`text-[10px] px-2 py-0.5 rounded-full ${
                      active ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-500'
                    }`}>
                      {t.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
          <div className="mt-6 pt-4 border-t border-stone-100 px-3">
            <button
              onClick={onReset}
              className="text-xs text-red-600 hover:text-red-700 underline font-medium"
            >
              Reset ke Data Default
            </button>
          </div>
        </aside>

        {/* Tab Content Area */}
        <main className="flex-1 min-w-0">
          {/* TAB 1: OVERVIEW & LEADS */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Stat Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
                  <span className="text-xs text-stone-400 font-medium uppercase tracking-wider">Konsultasi Masuk</span>
                  <div className="text-3xl font-serif font-bold text-brand-charcoal mt-1">{leads.length}</div>
                  <span className="text-[11px] text-brand-gold-dark font-medium">
                    {leads.filter(l => l.status === 'Baru').length} belum dihubungi
                  </span>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
                  <span className="text-xs text-stone-400 font-medium uppercase tracking-wider">Tim Karyawan</span>
                  <div className="text-3xl font-serif font-bold text-brand-charcoal mt-1">{(employees || []).length}</div>
                  <span className="text-[11px] text-emerald-700 font-medium">
                    {(employees || []).filter(e => e.status === 'Aktif').length} aktif
                  </span>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
                  <span className="text-xs text-stone-400 font-medium uppercase tracking-wider">Paket Aktif</span>
                  <div className="text-3xl font-serif font-bold text-brand-charcoal mt-1">{(data.packages || []).length}</div>
                  <span className="text-[11px] text-stone-400 font-medium">Tersedia di web</span>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
                  <span className="text-xs text-stone-400 font-medium uppercase tracking-wider">Layanan</span>
                  <div className="text-3xl font-serif font-bold text-brand-charcoal mt-1">{(data.services || []).length}</div>
                  <span className="text-[11px] text-stone-400 font-medium">Kategori jasa</span>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
                  <span className="text-xs text-stone-400 font-medium uppercase tracking-wider">Galeri Foto</span>
                  <div className="text-3xl font-serif font-bold text-brand-charcoal mt-1">{(data.portfolio || []).length}</div>
                  <span className="text-[11px] text-stone-400 font-medium">Portofolio event</span>
                </div>
              </div>

              {/* Leads Table Card */}
              <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                  <div>
                    <h2 className="font-serif text-xl font-bold">Daftar Konsultasi Masuk (Leads)</h2>
                    <p className="text-xs text-brand-muted">Data calon pengantin yang tersimpan di tabel SQLite `leads`.</p>
                  </div>
                  <input
                    type="text"
                    placeholder="Cari nama / tanggal..."
                    value={leadSearch}
                    onChange={e => setLeadSearch(e.target.value)}
                    className="px-3.5 py-2 rounded-xl border border-stone-300 text-xs w-full sm:w-60 focus:outline-none focus:border-brand-gold"
                  />
                </div>

                {filteredLeads.length === 0 ? (
                  <div className="py-12 text-center text-xs text-stone-400 bg-stone-50 rounded-xl">
                    Belum ada data konsultasi yang cocok.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border border-stone-200 rounded-xl overflow-hidden">
                      <thead className="bg-stone-50 font-semibold text-stone-600 border-b border-stone-200">
                        <tr>
                          <th className="p-3.5">ID</th>
                          <th className="p-3.5">Pasangan</th>
                          <th className="p-3.5">Estimasi Tanggal</th>
                          <th className="p-3.5">Tamu</th>
                          <th className="p-3.5">Waktu Masuk</th>
                          <th className="p-3.5">Status</th>
                          <th className="p-3.5 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-200">
                        {filteredLeads.map(lead => {
                          const isBaru = lead.status === 'Baru';
                          const chatWa = `https://wa.me/${(lead.contact || "").replace(/\D/g, "").replace(/^0/, "62")}?text=${encodeURIComponent(`Halo ${lead.name}, terima kasih telah menghubungi Valika Wedding Organizer terkait rencana pernikahan tanggal ${lead.date}.`)}`;
                          return (
                            <tr key={lead.id} className="hover:bg-stone-50/80 transition">
                              <td className="p-3.5 font-mono text-stone-400">#{lead.id}</td>
                              <td className="p-3.5 font-semibold text-stone-800">{lead.name}<div>{lead.contact}</div><div>{lead.packageName}</div></td>
                              <td className="p-3.5">{lead.date}</td>
                              <td className="p-3.5">{lead.guests} tamu</td>
                              <td className="p-3.5 text-stone-400">{lead.created_at}</td>
                              <td className="p-3.5">
                                <button
                                  onClick={() => onToggleLeadStatus(lead)}
                                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition ${
                                    isBaru
                                      ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                                      : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                  }`}
                                  title="Klik untuk ubah status"
                                >
                                  {lead.status || 'Baru'} ⇄
                                </button>
                              </td>
                              <td className="p-3.5 text-right space-x-2">
                                <a
                                  href={chatWa}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2.5 py-1 rounded bg-brand-gold/15 text-brand-gold-dark hover:bg-brand-gold/25 font-medium transition"
                                >
                                  Chat WA
                                </a>
                                <button
                                  onClick={() => onDeleteLead(lead.id)}
                                  className="px-2.5 py-1 rounded text-red-600 hover:bg-red-50 font-medium transition"
                                >
                                  Hapus
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: PACKAGES CRUD */}
          {activeTab === 'packages' && (
            <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-stone-200">
                <div>
                  <h2 className="font-serif text-2xl font-bold">Kelola Paket Pernikahan</h2>
                  <p className="text-xs text-brand-muted">Tambah, edit harga, ubah fasilitas, dan hapus paket.</p>
                </div>
                <button
                  onClick={() => openCreateModal('package')}
                  className="px-4 py-2 rounded-xl bg-brand-gold text-white text-xs font-semibold uppercase tracking-wider hover:bg-brand-gold-dark transition shadow-sm"
                >
                  + Tambah Paket
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {(data.packages || []).map((pkg, idx) => (
                  <div
                    key={idx}
                    className={`rounded-2xl p-6 border flex flex-col justify-between transition ${
                      pkg.featured ? 'border-brand-gold bg-stone-900 text-white shadow-xl' : 'border-stone-200 bg-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          pkg.featured ? 'bg-brand-gold text-white' : 'bg-brand-gold/20 text-brand-gold-dark'
                        }`}>
                          {pkg.badge || 'Paket'}
                        </span>
                        <button
                          onClick={() => toggleFeaturedPackage(idx)}
                          className={`text-[10px] px-2 py-0.5 rounded border transition ${
                            pkg.featured ? 'border-brand-gold text-brand-gold hover:bg-white/10' : 'border-stone-300 text-stone-500 hover:bg-stone-50'
                          }`}
                        >
                          {pkg.featured ? '★ Unggulan' : '☆ Set Unggulan'}
                        </button>
                      </div>

                      <h3 className="font-serif text-xl font-bold">{pkg.name}</h3>
                      <p className={`text-xs mt-1 mb-4 ${pkg.featured ? 'text-stone-300' : 'text-stone-500'}`}>{pkg.desc}</p>
                      <div className={`text-2xl font-serif font-bold mb-4 ${pkg.featured ? 'text-brand-gold' : 'text-brand-charcoal'}`}>
                        {pkg.price}
                      </div>

                      <div className="border-t border-stone-200/40 pt-3">
                        <span className="text-[10px] uppercase font-semibold text-stone-400 block mb-2">Fasilitas ({pkg.items?.length || 0})</span>
                        <ul className="text-xs space-y-1.5 opacity-90">
                          {(pkg.items || []).map((it, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <span className="text-brand-gold font-bold">✓</span>
                              <span>{it}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="flex gap-2 pt-6 mt-6 border-t border-stone-200/40">
                      <button
                        onClick={() => openEditModal('package', idx, pkg)}
                        className="flex-1 py-1.5 rounded-lg border border-brand-gold text-brand-gold text-xs font-semibold hover:bg-brand-gold hover:text-white transition"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => deleteItem('packages', idx, pkg.name)}
                        className="px-3 py-1.5 rounded-lg text-red-600 hover:bg-red-50 text-xs font-semibold transition"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: SERVICES CRUD */}
          {activeTab === 'services' && (
            <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-stone-200">
                <div>
                  <h2 className="font-serif text-2xl font-bold">Kelola Layanan Unggulan</h2>
                  <p className="text-xs text-brand-muted">Layanan utama yang ditawarkan kepada calon pengantin.</p>
                </div>
                <button
                  onClick={() => openCreateModal('service')}
                  className="px-4 py-2 rounded-xl bg-brand-gold text-white text-xs font-semibold uppercase tracking-wider hover:bg-brand-gold-dark transition shadow-sm"
                >
                  + Tambah Layanan
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {(data.services || []).map((svc, idx) => (
                  <div key={idx} className="p-6 rounded-2xl border border-stone-200 bg-stone-50/50 flex flex-col justify-between">
                    <div>
                      <div className="w-10 h-10 rounded-xl bg-brand-gold/15 text-brand-gold-dark flex items-center justify-center mb-4">
                        {idx + 1}
                      </div>
                      <h3 className="font-serif text-xl font-bold mb-2">{svc.title}</h3>
                      <p className="text-xs text-brand-muted mb-4">{svc.desc}</p>
                      <ul className="text-xs space-y-1.5 text-stone-700">
                        {(svc.items || []).map((it, i) => (
                          <li key={i} className="flex items-center gap-1.5">
                            <span className="text-brand-gold">&bull;</span> {it}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex gap-2 pt-6 mt-6 border-t border-stone-200">
                      <button
                        onClick={() => openEditModal('service', idx, svc)}
                        className="flex-1 py-1.5 rounded-lg border border-brand-gold text-brand-gold text-xs font-semibold hover:bg-brand-gold hover:text-white transition"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => deleteItem('services', idx, svc.title)}
                        className="px-3 py-1.5 rounded-lg text-red-600 hover:bg-red-50 text-xs font-semibold transition"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: PORTFOLIO CRUD */}
          {activeTab === 'portfolio' && (
            <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-stone-200">
                <div>
                  <h2 className="font-serif text-2xl font-bold">Kelola Portofolio Galeri</h2>
                  <p className="text-xs text-brand-muted">Foto galeri momen pernikahan yang ditampilkan pada landing page.</p>
                </div>
                <button
                  onClick={() => openCreateModal('portfolio')}
                  className="px-4 py-2 rounded-xl bg-brand-gold text-white text-xs font-semibold uppercase tracking-wider hover:bg-brand-gold-dark transition shadow-sm"
                >
                  + Tambah Foto
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {(data.portfolio || []).map((item, idx) => (
                  <div key={idx} className="rounded-2xl border border-stone-200 overflow-hidden bg-white shadow-sm flex flex-col">
                    <div className="aspect-[4/3] bg-stone-100 overflow-hidden relative">
                      <img src={item.image} alt={item.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <span className="text-[10px] uppercase font-semibold text-brand-gold tracking-wider">{item.location}</span>
                        <h4 className="font-serif text-lg font-bold">{item.title}</h4>
                      </div>
                      <div className="flex gap-2 pt-4 mt-4 border-t border-stone-100">
                        <button
                          onClick={() => openEditModal('portfolio', idx, item)}
                          className="flex-1 py-1.5 rounded-lg border border-brand-gold text-brand-gold text-xs font-semibold hover:bg-brand-gold hover:text-white transition"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteItem('portfolio', idx, item.title)}
                          className="px-3 py-1.5 rounded-lg text-red-600 hover:bg-red-50 text-xs font-semibold transition"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: TESTIMONIALS CRUD */}
          {activeTab === 'testimonials' && (
            <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-stone-200">
                <div>
                  <h2 className="font-serif text-2xl font-bold">Kelola Testimoni Klien</h2>
                  <p className="text-xs text-brand-muted">Ulasan kepuasan dari pasangan yang pernah menggunakan jasa.</p>
                </div>
                <button
                  onClick={() => openCreateModal('testimonial')}
                  className="px-4 py-2 rounded-xl bg-brand-gold text-white text-xs font-semibold uppercase tracking-wider hover:bg-brand-gold-dark transition shadow-sm"
                >
                  + Tambah Testimoni
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {(data.testimonials || []).map((t, idx) => (
                  <div key={idx} className="p-6 rounded-2xl border border-stone-200 bg-white shadow-sm flex flex-col justify-between">
                    <div>
                      <div className="text-brand-gold text-sm mb-3">★★★★★</div>
                      <p className="text-xs text-brand-muted leading-relaxed italic mb-6">"{t.quote}"</p>
                      <div className="border-t border-stone-100 pt-3">
                        <div className="font-semibold text-sm">{t.name}</div>
                        <div className="text-[11px] text-stone-400">{t.event}</div>
                      </div>
                    </div>

                    <div className="flex gap-2 pt-4 mt-6 border-t border-stone-100">
                      <button
                        onClick={() => openEditModal('testimonial', idx, t)}
                        className="flex-1 py-1.5 rounded-lg border border-brand-gold text-brand-gold text-xs font-semibold hover:bg-brand-gold hover:text-white transition"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => deleteItem('testimonials', idx, t.name)}
                        className="px-3 py-1.5 rounded-lg text-red-600 hover:bg-red-50 text-xs font-semibold transition"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: EMPLOYEES CRUD */}
          {activeTab === 'employees' && (
            <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
                <div>
                  <h2 className="font-serif text-2xl font-bold">Data Karyawan & Kru WO</h2>
                  <p className="text-xs text-brand-muted">Manajemen tim operasional, koordinator lapangan, dan kru hari-H.</p>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    placeholder="Cari nama / posisi..."
                    value={employeeSearch}
                    onChange={e => setEmployeeSearch(e.target.value)}
                    className="px-3.5 py-2 rounded-xl border border-stone-300 text-xs w-full sm:w-52 focus:outline-none focus:border-brand-gold"
                  />
                  <button
                    onClick={() => openCreateModal('employee')}
                    className="px-4 py-2 rounded-xl bg-brand-gold text-white text-xs font-semibold uppercase tracking-wider hover:bg-brand-gold-dark transition shadow-sm whitespace-nowrap"
                  >
                    + Tambah Karyawan
                  </button>
                </div>
              </div>

              {filteredEmployees.length === 0 ? (
                <div className="py-12 text-center text-xs text-stone-400 bg-stone-50 rounded-xl">
                  Belum ada data karyawan yang terdaftar.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border border-stone-200 rounded-xl overflow-hidden">
                    <thead className="bg-stone-50 font-semibold text-stone-600 border-b border-stone-200">
                      <tr>
                        <th className="p-3.5">ID</th>
                        <th className="p-3.5">Nama Karyawan</th>
                        <th className="p-3.5">Posisi / Jabatan</th>
                        <th className="p-3.5">Kontak WhatsApp</th>
                        <th className="p-3.5">Status</th>
                        <th className="p-3.5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-200">
                      {filteredEmployees.map(emp => (
                        <tr key={emp.id} className="hover:bg-stone-50/80 transition">
                          <td className="p-3.5 font-mono text-stone-400">#{emp.id}</td>
                          <td className="p-3.5">
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-full bg-brand-gold/20 text-brand-gold-dark font-bold flex items-center justify-center text-[11px]">
                                {emp.name.charAt(0).toUpperCase()}
                              </div>
                              <span className="font-semibold text-stone-800">{emp.name}</span>
                            </div>
                          </td>
                          <td className="p-3.5">
                            <span className="px-2.5 py-1 rounded-md bg-stone-100 text-stone-700 font-medium">
                              {emp.role}
                            </span>
                          </td>
                          <td className="p-3.5 font-mono text-stone-600">
                            {emp.phone ? (
                              <a
                                href={`https://wa.me/${emp.phone}?text=${encodeURIComponent(`Halo ${emp.name}, koordinasi tim Valika WO.`)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-brand-gold-dark hover:underline flex items-center gap-1"
                              >
                                <span>📞 {emp.phone}</span>
                              </a>
                            ) : '-'}
                          </td>
                          <td className="p-3.5">
                            <button
                              onClick={() => onToggleEmployeeStatus(emp)}
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider transition ${
                                emp.status === 'Aktif'
                                  ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                  : 'bg-stone-200 text-stone-600 hover:bg-stone-300'
                              }`}
                              title="Klik untuk ubah status"
                            >
                              {emp.status} ⇄
                            </button>
                          </td>
                          <td className="p-3.5 text-right space-x-2">
                            <button
                              onClick={() => openEditModal('employee', emp.id, emp)}
                              className="px-2.5 py-1 rounded bg-brand-gold/15 text-brand-gold-dark hover:bg-brand-gold/25 font-medium transition"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => onDeleteEmployee(emp.id, emp.name)}
                              className="px-2.5 py-1 rounded text-red-600 hover:bg-red-50 font-medium transition"
                            >
                              Hapus
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 6: GENERAL CONTENT */}
          {activeTab === 'content' && (
            <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 shadow-sm space-y-8">
              <div>
                <h2 className="font-serif text-2xl font-bold">Pengaturan Konten Landing Page</h2>
                <p className="text-xs text-brand-muted">Ubah WhatsApp, judul banner, teks profil tentang kami, dan angka statistik.</p>
              </div>

              {/* WhatsApp */}
              <div className="space-y-3 pb-6 border-b border-stone-200">
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">Nomor WhatsApp Admin</label>
                <input
                  type="text"
                  value={data.phone || ''}
                  onChange={e => setData(prev => ({ ...prev, phone: e.target.value }))}
                  className="w-full sm:w-96 px-4 py-2.5 rounded-xl border border-stone-300 font-mono text-sm focus:outline-none focus:border-brand-gold"
                />
              </div>

              {/* Hero Banner */}
              <div className="space-y-4 pb-6 border-b border-stone-200">
                <h3 className="font-serif text-lg font-bold">Banner Utama (Hero)</h3>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1">Badge Tagline</label>
                    <input
                      type="text"
                      value={data.hero?.badge || ''}
                      onChange={e => setData(prev => ({ ...prev, hero: { ...prev.hero, badge: e.target.value } }))}
                      className="w-full px-4 py-2 rounded-xl border border-stone-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1">Judul Utama</label>
                    <input
                      type="text"
                      value={data.hero?.title || ''}
                      onChange={e => setData(prev => ({ ...prev, hero: { ...prev.hero, title: e.target.value } }))}
                      className="w-full px-4 py-2 rounded-xl border border-stone-300 text-sm font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1">Deskripsi Singkat</label>
                    <textarea
                      rows="3"
                      value={data.hero?.desc || ''}
                      onChange={e => setData(prev => ({ ...prev, hero: { ...prev.hero, desc: e.target.value } }))}
                      className="w-full px-4 py-2 rounded-xl border border-stone-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1">URL Foto Background</label>
                    <input
                      type="url"
                      value={data.hero?.bgImage || ''}
                      onChange={e => setData(prev => ({ ...prev, hero: { ...prev.hero, bgImage: e.target.value } }))}
                      className="w-full px-4 py-2 rounded-xl border border-stone-300 text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Stats */}
              <div className="space-y-4 pb-6 border-b border-stone-200">
                <h3 className="font-serif text-lg font-bold">Angka Statistik</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {(data.stats || []).map((s, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-stone-50 border border-stone-200">
                      <label className="block text-[11px] font-semibold text-stone-400 uppercase mb-1">Metrik {idx + 1}</label>
                      <input
                        type="text"
                        value={s.value}
                        onChange={e => {
                          const next = [...data.stats];
                          next[idx].value = e.target.value;
                          setData(prev => ({ ...prev, stats: next }));
                        }}
                        className="w-full px-3 py-1.5 rounded border border-stone-300 text-sm font-bold text-brand-gold-dark mb-2"
                      />
                      <input
                        type="text"
                        value={s.label}
                        onChange={e => {
                          const next = [...data.stats];
                          next[idx].label = e.target.value;
                          setData(prev => ({ ...prev, stats: next }));
                        }}
                        className="w-full px-3 py-1.5 rounded border border-stone-300 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* About Profile */}
              <div className="space-y-4">
                <h3 className="font-serif text-lg font-bold">Profil Tentang Kami</h3>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1">Judul Bagian</label>
                    <input
                      type="text"
                      value={data.about?.title || ''}
                      onChange={e => setData(prev => ({ ...prev, about: { ...prev.about, title: e.target.value } }))}
                      className="w-full px-4 py-2 rounded-xl border border-stone-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1">Paragraf 1</label>
                    <textarea
                      rows="3"
                      value={data.about?.desc1 || ''}
                      onChange={e => setData(prev => ({ ...prev, about: { ...prev.about, desc1: e.target.value } }))}
                      className="w-full px-4 py-2 rounded-xl border border-stone-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1">Paragraf 2</label>
                    <textarea
                      rows="3"
                      value={data.about?.desc2 || ''}
                      onChange={e => setData(prev => ({ ...prev, about: { ...prev.about, desc2: e.target.value } }))}
                      className="w-full px-4 py-2 rounded-xl border border-stone-300 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4">
                <button
                  type="button"
                  onClick={() => onSave()}
                  className="px-6 py-2.5 rounded-xl bg-brand-gold hover:bg-brand-gold-dark text-white text-xs font-semibold uppercase tracking-wider transition shadow-sm"
                >
                  Simpan Perubahan Konten ke SQLite
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* CRUD MODAL */}
      {modal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-stone-200 max-h-[90vh] overflow-y-auto">
            <h3 className="font-serif text-xl font-bold mb-4">
              {modal.index === null ? 'Tambah ' : 'Edit '}
              {modal.type === 'package' && 'Paket Pernikahan'}
              {modal.type === 'service' && 'Layanan Unggulan'}
              {modal.type === 'portfolio' && 'Portofolio Galeri'}
              {modal.type === 'testimonial' && 'Testimoni Klien'}
              {modal.type === 'employee' && 'Data Karyawan'}
            </h3>

            <form onSubmit={handleModalSubmit} className="space-y-4 text-xs">
              {modal.type === 'employee' && (
                <>
                  <div>
                    <label className="block font-semibold text-stone-600 mb-1">Nama Lengkap Karyawan</label>
                    <input
                      type="text"
                      required
                      value={modal.form.name || ''}
                      onChange={e => setModal({ ...modal, form: { ...modal.form, name: e.target.value } })}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs font-semibold"
                      placeholder="Contoh: Dimas Prasetyo"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-600 mb-1">Posisi / Jabatan</label>
                    <input
                      type="text"
                      required
                      value={modal.form.role || ''}
                      onChange={e => setModal({ ...modal, form: { ...modal.form, role: e.target.value } })}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs"
                      placeholder="Contoh: Event Director, Lead Coordinator (LO), Tim Logistik"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-stone-600 mb-1">Nomor WhatsApp / HP</label>
                      <input
                        type="text"
                        value={modal.form.phone || ''}
                        onChange={e => setModal({ ...modal, form: { ...modal.form, phone: e.target.value } })}
                        className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs font-mono"
                        placeholder="6281298765431"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-stone-600 mb-1">Status Keaktifan</label>
                      <select
                        value={modal.form.status || 'Aktif'}
                        onChange={e => setModal({ ...modal, form: { ...modal.form, status: e.target.value } })}
                        className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs"
                      >
                        <option value="Aktif">Aktif</option>
                        <option value="Non-aktif">Non-aktif</option>
                        <option value="Cuti">Cuti</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              {modal.type === 'package' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-stone-600 mb-1">Badge</label>
                      <input
                        type="text"
                        required
                        value={modal.form.badge || ''}
                        onChange={e => setModal({ ...modal, form: { ...modal.form, badge: e.target.value } })}
                        className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-stone-600 mb-1">Nama Paket</label>
                      <input
                        type="text"
                        required
                        value={modal.form.name || ''}
                        onChange={e => setModal({ ...modal, form: { ...modal.form, name: e.target.value } })}
                        className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs font-semibold"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-600 mb-1">Harga (cth: Rp 20.000.000)</label>
                    <input
                      type="text"
                      required
                      value={modal.form.price || ''}
                      onChange={e => setModal({ ...modal, form: { ...modal.form, price: e.target.value } })}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-600 mb-1">Deskripsi</label>
                    <input
                      type="text"
                      value={modal.form.desc || ''}
                      onChange={e => setModal({ ...modal, form: { ...modal.form, desc: e.target.value } })}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="modal-pkg-feat"
                      checked={!!modal.form.featured}
                      onChange={e => setModal({ ...modal, form: { ...modal.form, featured: e.target.checked } })}
                      className="w-4 h-4 text-brand-gold rounded"
                    />
                    <label htmlFor="modal-pkg-feat" className="font-semibold text-stone-700 cursor-pointer">
                      Tandai sebagai Paket Unggulan / Terpopuler
                    </label>
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-600 mb-1">Fasilitas Termasuk (1 item per baris baru)</label>
                    <textarea
                      rows="4"
                      value={modal.form.itemsText || ''}
                      onChange={e => setModal({ ...modal, form: { ...modal.form, itemsText: e.target.value } })}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs font-mono"
                    />
                  </div>
                </>
              )}

              {modal.type === 'service' && (
                <>
                  <div>
                    <label className="block font-semibold text-stone-600 mb-1">Judul Layanan</label>
                    <input
                      type="text"
                      required
                      value={modal.form.title || ''}
                      onChange={e => setModal({ ...modal, form: { ...modal.form, title: e.target.value } })}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-600 mb-1">Deskripsi</label>
                    <textarea
                      rows="2"
                      value={modal.form.desc || ''}
                      onChange={e => setModal({ ...modal, form: { ...modal.form, desc: e.target.value } })}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-600 mb-1">Poin Fitur (1 per baris baru)</label>
                    <textarea
                      rows="3"
                      value={modal.form.itemsText || ''}
                      onChange={e => setModal({ ...modal, form: { ...modal.form, itemsText: e.target.value } })}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs font-mono"
                    />
                  </div>
                </>
              )}

              {modal.type === 'portfolio' && (
                <>
                  <div>
                    <label className="block font-semibold text-stone-600 mb-1">Nama Pasangan</label>
                    <input
                      type="text"
                      required
                      value={modal.form.title || ''}
                      onChange={e => setModal({ ...modal, form: { ...modal.form, title: e.target.value } })}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-600 mb-1">Lokasi / Venue</label>
                    <input
                      type="text"
                      required
                      value={modal.form.location || ''}
                      onChange={e => setModal({ ...modal, form: { ...modal.form, location: e.target.value } })}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-600 mb-1">URL Foto</label>
                    <input
                      type="url"
                      required
                      value={modal.form.image || ''}
                      onChange={e => setModal({ ...modal, form: { ...modal.form, image: e.target.value } })}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs"
                    />
                  </div>
                </>
              )}

              {modal.type === 'testimonial' && (
                <>
                  <div>
                    <label className="block font-semibold text-stone-600 mb-1">Kutipan / Ulasan</label>
                    <textarea
                      rows="3"
                      required
                      value={modal.form.quote || ''}
                      onChange={e => setModal({ ...modal, form: { ...modal.form, quote: e.target.value } })}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-stone-600 mb-1">Nama Pasangan</label>
                      <input
                        type="text"
                        required
                        value={modal.form.name || ''}
                        onChange={e => setModal({ ...modal, form: { ...modal.form, name: e.target.value } })}
                        className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-stone-600 mb-1">Venue / Waktu</label>
                      <input
                        type="text"
                        required
                        value={modal.form.event || ''}
                        onChange={e => setModal({ ...modal, form: { ...modal.form, event: e.target.value } })}
                        className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="flex justify-end gap-2 pt-4 border-t border-stone-100">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded-lg border border-stone-300 text-stone-600 hover:bg-stone-50 font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-brand-gold hover:bg-brand-gold-dark text-white font-semibold shadow-sm"
                >
                  Simpan ke SQLite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function AdminLoginView({ loginForm, setLoginForm, onLogin, error, onCancel }) {
  return (
    <div className="min-h-screen bg-[#F4F1EA] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-stone-200 shadow-2xl">
        <div className="text-center mb-8">
          <span className="font-serif text-3xl font-bold tracking-widest uppercase text-brand-charcoal">VALIKA</span>
          <p className="text-[11px] text-brand-gold-dark font-semibold uppercase tracking-widest mt-1">
            Wedding Organizer
          </p>
          <h2 className="font-serif text-2xl font-bold mt-4 text-stone-800">Login Admin Dashboard</h2>
          <p className="text-xs text-brand-muted mt-1">Masuk untuk mengelola paket, konsultasi, dan data website.</p>
        </div>

        {error && (
          <div className="mb-5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs text-center font-medium">
            {error}
          </div>
        )}

        <form onSubmit={onLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1">
              Username
            </label>
            <input
              type="text"
              required
              placeholder="Username"
              value={loginForm.username}
              onChange={e => setLoginForm({ ...loginForm, username: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-brand-gold"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1">
              Password
            </label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={loginForm.password}
              onChange={e => setLoginForm({ ...loginForm, password: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-brand-gold"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-brand-gold hover:bg-brand-gold-dark text-white text-xs font-semibold uppercase tracking-widest transition shadow-lg shadow-brand-gold/25"
            >
              Masuk Dashboard
            </button>
          </div>
        </form>

        <div className="mt-6 pt-4 border-t border-stone-100 flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={onCancel}
            className="text-stone-500 hover:text-stone-800 underline font-medium"
          >
            Kembali ke Web
          </button>
        </div>
      </div>
    </div>
  );
}

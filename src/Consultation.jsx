import { useLanguage } from './Language';
import React, { useState } from 'react';
import './consultation.css';

const icons = {
  couple: 'M9 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 20v-2a6 6 0 0 1 12 0v2M15 3a3 3 0 0 1 0 6m2 3a6 6 0 0 1 5 6v2',
  phone: 'M6 3h3l2 5-3 2a16 16 0 0 0 6 6l2-3 5 2v3a3 3 0 0 1-3 3C10 20 4 14 3 6a3 3 0 0 1 3-3Z',
  guests: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM5 21a7 7 0 0 1 14 0',
  package: 'M3 8h18v13H3ZM3 12h18M12 8v13M12 8Q3 7 6 3q3-3 6 5Zm0 0q9-1 6-5-3-3-6 5Z',
};

function Field({ label, icon, children }) {
  return <label>{label}
    <span className="field-wrap">
      {icon && <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[icon]} /></svg>}
      {children}
    </span>
  </label>;
}

export default function Consultation({ data, form, setForm, onSubmit }) {
  const { t, language } = useLanguage();
  const dateText = form.date
    ? new Intl.DateTimeFormat(language === 'id' ? 'id-ID' : 'en-GB', {
        day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
      }).format(new Date(form.date))
    : t('Pilih tanggal');
  const [pending, setPending] = useState(false);
  const bind = name => ({
    name, value: form[name] ?? '',
    onChange: event => {
      const value = event.target.value;
      setForm(prev => ({ ...prev, [name]: value }));
    }
  });
  const selected = data.packages.find(pkg => pkg.name === form.packageName);
  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    try { await onSubmit(); } finally { setPending(false); }
  }

  return <section id="konsultasi" aria-labelledby="consult-title">
    <div className="consult-panel">
      <div className="consult-story">
        <img src="/wedding.jpg" loading="lazy" alt="" />
        <div>
          <p className="eyebrow">{t('Konsultasi pernikahan')}</p>
          <h2 id="consult-title">{t('Ceritakan rencana')} <em>{t('pernikahan Anda')}</em></h2>
          <p>{t('Masih menimbang pilihan paket? Tim Valika bisa membantu menyesuaikannya dengan jumlah tamu dan rangkaian acara Anda.')}</p>
        </div>
      </div>
      <form onSubmit={submit} aria-busy={pending}>
        <h3>{t('Detail pernikahan')}</h3>
        <Field label={t('Nama pasangan')} icon="couple">
          <input {...bind('name')} required pattern=".*\S.*" placeholder="Sarah & Dion" />
        </Field>
        {!data.phone && <Field label={t('Nomor WhatsApp')} icon="phone">
          <input {...bind('contact')} type="tel" autoComplete="tel" required pattern="[+]?[0-9]{9,15}" placeholder="081234567890" title={t('Masukkan 9–15 angka tanpa spasi')} />
        </Field>}
        <div className="consult-pair">
          <Field label={t('Tanggal rencana')}>
            <input {...bind('date')} type="date" required />
            <span className="date-display" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <rect x="3" y="5" width="18" height="16" rx="2"/>
                <path d="M7 3v4m10-4v4M3 10h18M7 14h2m2 0h2m2 0h2M7 17h2m2 0h2"/>
              </svg>
              {dateText}
            </span>
          </Field>
          <Field label={t('Jumlah tamu (opsional)')} icon="guests">
            <input {...bind('guests')} type="number" min="1" placeholder="300" />
          </Field>
        </div>
        <Field label={t('Pilihan paket')} icon="package">
          <select {...bind('packageName')}>
            <option value="">{t('Belum menentukan paket')}</option>
            {data.packages.map(pkg => <option key={pkg.name}>{pkg.name}</option>)}
          </select>
        </Field>
        {selected && <p className="consult-summary" aria-live="polite">
          <span>{[selected.badge, selected.desc].filter(Boolean).join(' · ')}</span>
          <strong>{selected.price}</strong>
        </p>}
        <button type="submit" disabled={pending}>
          {t(pending ? 'Mengirim…' : data.phone ? 'Lanjut ke WhatsApp' : 'Kirim permintaan konsultasi')}
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12h19m-7-7 7 7-7 7"/></svg>
        </button>
      </form>
    </div>
  </section>;
}

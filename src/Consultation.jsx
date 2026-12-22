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
          <p className="eyebrow">Konsultasi pernikahan</p>
          <h2 id="consult-title">Ceritakan rencana <em>pernikahan Anda</em></h2>
          <p>Masih menimbang pilihan paket? Tim Valika bisa membantu menyesuaikannya dengan jumlah tamu dan rangkaian acara Anda.</p>
        </div>
      </div>
      <form onSubmit={submit} aria-busy={pending}>
        <h3>Detail pernikahan</h3>
        <Field label="Nama pasangan" icon="couple">
          <input {...bind('name')} required pattern=".*\S.*" placeholder="Sarah & Dion" />
        </Field>
        {!data.phone && <Field label="Nomor WhatsApp" icon="phone">
          <input {...bind('contact')} type="tel" autoComplete="tel" required pattern="[+]?[0-9]{9,15}" placeholder="081234567890" title="Masukkan 9–15 angka tanpa spasi" />
        </Field>}
        <div className="consult-pair">
          <Field label="Tanggal rencana">
            <input {...bind('date')} type="date" required />
          </Field>
          <Field label="Jumlah tamu (opsional)" icon="guests">
            <input {...bind('guests')} type="number" min="1" placeholder="300" />
          </Field>
        </div>
        <Field label="Pilihan paket" icon="package">
          <select {...bind('packageName')}>
            <option value="">Belum menentukan paket</option>
            {data.packages.map(pkg => <option key={pkg.name}>{pkg.name}</option>)}
          </select>
        </Field>
        {selected && <p className="consult-summary" aria-live="polite">
          <span>{[selected.badge, selected.desc].filter(Boolean).join(' · ')}</span>
          <strong>{selected.price}</strong>
        </p>}
        <button type="submit" disabled={pending}>
          {pending ? 'Mengirim…' : data.phone ? 'Lanjut ke WhatsApp' : 'Kirim permintaan konsultasi'}
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12h19m-7-7 7 7-7 7"/></svg>
        </button>
      </form>
    </div>
  </section>;
}

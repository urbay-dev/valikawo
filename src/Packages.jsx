import { useLanguage } from './Language';
import React from 'react';
import './packages.css';

export default function Packages({ packages, onSelect, phone, waLink }) {
  const { t, language } = useLanguage();
  if (!packages.length) return null;
  const shared = packages[0].items.filter(item => packages.every(pkg => pkg.items.includes(item)));

  return <section id="paket" aria-labelledby="package-title">
    <div className="package-layout">
      <div className="package-photo">
        <img loading="lazy" src="/coast.webp" alt={t('Dekorasi pernikahan di tepi laut saat matahari terbenam')} />
        {shared.length > 0 && <div>
          <p>{t('Untuk semua paket')}</p>
          <ul>{shared.map(item => <li key={item}>{item}</li>)}</ul>
        </div>}
      </div>
      <div className="package-choices">
        <p className="eyebrow">{t('Kota Mataram · Jasa saja')}</p>
        <h2 id="package-title">{language === 'en' ? <>Wedding <em>Packages</em></> : <>{t('Paket')} <em>Wedding Organizer</em></>}</h2>
        <p className="package-note">{t('Harga sudah termasuk pajak. Seluruh acara dalam satu paket berlangsung pada hari yang sama.')}</p>
        {packages.map((pkg, i) => {
          const extras = pkg.items.filter(item => !shared.includes(item));
          return <a key={pkg.name} className="package-option"
            href={waLink(language === 'en' ? `Hello Valika, I’d like to discuss the ${pkg.name} package.` : `Halo Valika, saya ingin membahas paket ${pkg.name}.`)}
            onClick={() => !phone && onSelect(pkg.name)}>
            <span className="package-number">{String(i + 1).padStart(2, '0')}</span>
            <div>
              <h3>{pkg.name}</h3>
              <p>{[pkg.badge, pkg.desc, pkg.featured && t('Unggulan')].filter(Boolean).join(' · ')}</p>
              {extras.length > 0 && <p>{extras.join(' · ')}</p>}
            </div>
            <div className="package-price">
              <strong>{pkg.price}</strong>
              <span>{t('Pilih paket')} <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor"><path d="M3 13 13 3M3 3h10v10"/></svg></span>
            </div>
          </a>;
        })}
      </div>
    </div>
  </section>;
}

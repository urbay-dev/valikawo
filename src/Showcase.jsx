import { useLanguage, LanguagePicker } from './Language';
import React, { useEffect, useRef, useState } from 'react';

function Arrow({ back = false }) {
  return <svg aria-hidden="true" width="23" height="16" viewBox="0 0 23 16" fill="none" stroke="currentColor" className={back ? 'rotate-180' : ''}>
    <path d="M1 8h20m-7-7 7 7-7 7" />
  </svg>;
}

export function Controls({ index, count, change, label }) {
  const { language } = useLanguage();
  if (count < 2) return null;
  return <div className="slide-controls">
    <button aria-label={language === 'en' ? 'Previous ' + label : label + ' sebelumnya'} onClick={() => change((index + count - 1) % count)}><Arrow back /></button>
    <span >{String(index+1).padStart(2,'0')} <i /> {String(count).padStart(2,'0')}</span>
    <button aria-label={language === 'en' ? 'Next ' + label : label + ' berikutnya'} onClick={() => change((index+1) % count)}><Arrow /></button>
  </div>;
}

export function Cover({ data, waLink, mobileMenuOpen: open, setMobileMenuOpen: setOpen }) {
  const { t } = useLanguage();
  const [index, change] = useState(0);
  const [solid, setSolid] = useState(false);
  const top = useRef(null);
  const photos = [...new Set([data.hero.bgImage, '/coast.webp', '/wedding.jpg'])];
  const links = ['Tentang', 'Layanan'];
  if (data.portfolio.length) links.push('Portofolio');
  if (data.testimonials.length) links.push('Testimoni');
  if (data.packages.length) links.push('Paket');
  const [first, ...rest] = data.hero.title.split(', ');
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setSolid(!entry.isIntersecting));
    observer.observe(top.current);
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('arrived');
        reveal.unobserve(entry.target);
      }
    });
    document.querySelectorAll('.valika-page section[id], .about-story').forEach(el => reveal.observe(el));
    return () => { observer.disconnect(); reveal.disconnect(); };
  }, []);
  return <>
    <div ref={top} className="absolute top-0 h-16" />
    <header className={'masthead ' + (solid || open ? 'solid' : '')}>
      <a href="#" onClick={() => setOpen(false)}><img src="/valika-black.png" width="184" height="46" alt="Valika Wedding Organizer" /></a>
      <nav className={open ? 'expanded' : ''}>
        {links.map(link => <a key={link} href={'#'+link.toLowerCase()} onClick={() => setOpen(false)}>{t(link)}</a>)}
      </nav>
      <LanguagePicker closeMenu={() => setOpen(false)} />
      <button className="menu-toggle" aria-expanded={open} aria-label={t(open ? 'Tutup menu' : 'Buka menu')} onClick={() => setOpen(!open)}><i/><i/></button>
    </header>
    <section className="cover">
      <div className="cover-album">
        <div className="cover-frame">
          {photos.map((photo,i) => <img key={photo} src={photo} alt="" fetchPriority={i ? 'low' : 'high'} className={'cover-photo ' + (index === i ? 'current' : '')} />)}
        </div>
        <img className="cover-detail" src="/rings.webp" alt="" />
        <Controls index={index} count={photos.length} change={change} label={t('Foto utama')} />
      </div>
      <div className="cover-copy">
        <p className="cover-kicker">{data.hero.badge}</p>
        <h1>{first}{rest.length > 0 && <>, <em>{rest.join(', ')}</em></>}</h1>
        <p className="intro">{data.hero.desc}</p>
        <div className="cover-links">
          <a href={waLink()} className="primary-link">{t('Mulai konsultasi')} <Arrow /></a>
          <a href="#portofolio" className="text-link" hidden={!data.portfolio.length}>{t('Lihat portofolio')}</a>
        </div>
      </div>
    </section>
    <div className="facts">{data.stats.map(s => <div key={s.label}><strong>{s.value}</strong>{s.label}</div>)}</div>
  </>;
}


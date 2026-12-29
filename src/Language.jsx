import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import english from './english.json';
import './language.css';

export const Language = createContext(null);
export const useLanguage = () => useContext(Language);

export function useLanguageSetting(admin) {
  const [language, setLanguage] = useState(() => {
    try { return localStorage.getItem('valika_language') === 'en' ? 'en' : 'id'; }
    catch { return 'id'; }
  });
  useEffect(() => {
    document.documentElement.lang = admin ? 'id' : language;
    try { localStorage.setItem('valika_language', language); } catch {}
  }, [language, admin]);
  return { language, setLanguage, t: language === 'en' ? translate : text => text };
}

function translate(text) {
  return Object.hasOwn(english, text) ? english[text] : text;
}

// Keep the admin's original content intact, including custom entries.
export function translateContent(data, language) {
  if (language === 'id') {
    if (data.hero.title !== 'Your Moment, Perfectly Taken Care Of.') return data;
    return { ...data, hero: { ...data.hero, title: 'Momen Anda, Kami Jaga Sepenuh Hati.' } };
  }
  return JSON.parse(JSON.stringify(data, (key, value) =>
    typeof value === 'string' && !['phone','image','image1','image2','bgImage','name'].includes(key)
      ? translate(value) : value));
}

function Flag({ code }) {
  return code === 'id' ? (
    <svg aria-hidden="true" viewBox="0 0 30 20">
      <path fill="#fff" d="M0 0h30v20H0z"/><path fill="#df192a" d="M0 0h30v10H0z"/>
    </svg>
  ) : (
    <svg aria-hidden="true" viewBox="0 0 30 20">
      <path fill="#173674" d="M0 0h30v20H0z"/>
      <path stroke="#fff" strokeWidth="5" d="M0 0l30 20M0 20L30 0"/>
      <path stroke="#c8102e" strokeWidth="2" d="M0 0l30 20M0 20L30 0"/>
      <path stroke="#fff" strokeWidth="7" d="M15 0v20M0 10h30"/>
      <path stroke="#c8102e" strokeWidth="4" d="M15 0v20M0 10h30"/>
    </svg>
  );
}

export function LanguagePicker({ closeMenu }) {
  const { language, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const trigger = useRef(null);
  useEffect(() => {
    if (!open) return;
    const outside = e => { if (!root.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  function close() {
    setOpen(false);
    trigger.current.focus({preventScroll:true});
  }
  return <div className="language-picker" ref={root}
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
    onKeyDown={e => { if (e.key === 'Escape') close(); }}>
    <button ref={trigger} type="button" aria-label={t('Pilih bahasa') + ', ' + language.toUpperCase()}
      aria-expanded={open} onClick={() => { closeMenu(); setOpen(!open); }}>
      <Flag code={language}/>{language.toUpperCase()}<i/>
    </button>
    {open && <div className="language-options">
      {['id','en'].map(code => <button type="button" key={code} lang={code}
        aria-pressed={language === code} onClick={() => {setLanguage(code); close();}}>
        <Flag code={code}/>{code === 'id' ? 'Indonesia' : 'English'}
      </button>)}
    </div>}
  </div>;
}

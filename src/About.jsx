import { useLanguage } from './Language';
import React from 'react';
import './about.css';

export default function About({ about }) {
  const { t } = useLanguage();
  const [opening, ...ending] = about.title.split(', ');
  return (
    <section id="tentang" aria-labelledby="about-title">
      <div className="about-portraits">
        <div className="about-main">
          <img loading="lazy" src={about.image1} alt={t('Tim Valika di lokasi resepsi')} />
        </div>
        <span className="about-year">{t('Sejak')} <b>2019</b></span>
        <div className="about-inset">
          <img loading="lazy" src={about.image2} alt={t('Pendamping Valika dengan payung di taman')} />
        </div>
      </div>
      <div className="about-story">
        <p className="eyebrow">{about.badge}</p>
        <h2 id="about-title">{opening}{ending.length > 0 && <>, <em>{ending.join(', ')}</em></>}</h2>
        <p>{about.desc1}</p>
        <p>{about.desc2}</p>
        <div className="about-values">
          <div>
            <svg viewBox="0 0 40 36" aria-hidden="true">
              <circle cx="14" cy="21" r="11"/><circle cx="26" cy="21" r="11"/>
              <path d="M20 2v5m-8-3 3 4m13-4-3 4"/>
            </svg>
            <h3>{about.feature1Title}</h3>
            <p>{about.feature1Desc}</p>
          </div>
          <div>
            <svg viewBox="0 0 40 36" aria-hidden="true">
              <path d="M4 30C17 26 25 16 32 4M10 27Q4 19 9 12q7 7 1 15Zm9-6Q14 11 22 6q3 9-3 15Zm-6 5q8-3 15 3-10 5-15-3Zm11-10q7-3 13 1-8 6-13-1Z"/>
            </svg>
            <h3>{about.feature2Title}</h3>
            <p>{about.feature2Desc}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

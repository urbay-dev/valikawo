import React, { useState } from 'react';

const stages = [
  { name: 'Perencanaan', image: '/rings.webp' },
  { name: 'Persiapan', image: '/table.webp' },
  { name: 'Hari H', image: '/celebration.webp' }
];

export default function Services({ items }) {
  const [stage, setStage] = useState(0);
  const [expanded, setExpanded] = useState(0);
  const start = stage * 4;
  const services = items.slice(start, stage === 2 ? undefined : start + 4);
  return <section id="layanan">
    <div className="service-wrap">
      <div className="service-art">
        <img key={stage} loading="lazy" src={stages[stage].image} alt="" />
        <div><span>0{stage + 1}</span>{stages[stage].name}</div>
      </div>
      <div className="service-copy">
        <p className="eyebrow">Layanan Valika</p>
        <h2>Dari konsultasi hingga <em>hari pernikahan</em></h2>
        <div className="stage-picker" role="group" aria-label="Tahap pernikahan">
          {stages.map(({name},i) => i*4 < items.length && (
            <button key={name} aria-pressed={i === stage} onClick={() => {
              if (i !== stage) { setStage(i); setExpanded(i*4); }
            }}>{name}</button>
          ))}
        </div>
        <div key={stage} className="service-list">
          {services.map(({title,desc,items: details},i) => {
            const n = start+i;
            const open = expanded === n;
            return <div className="service-row" key={n}>
              <h3><button aria-expanded={open} aria-controls={'service-'+n} onClick={() => setExpanded(open ? -1 : n)}>
                <small>{String(n+1).padStart(2,'0')}</small>{title}<i aria-hidden="true" />
              </button></h3>
              <div id={'service-'+n} className="service-detail" aria-hidden={!open}>
                <div>
                  <p>{desc}</p>
                  {!!details?.length && <ul>{details.map(item => <li key={item}>{item}</li>)}</ul>}
                </div>
              </div>
            </div>;
          })}
        </div>
      </div>
    </div>
  </section>;
}

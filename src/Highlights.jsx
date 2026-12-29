import { useLanguage } from './Language';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Controls } from './Showcase';

function usePlayback(count) {
  const section = useRef(null);
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [visible, setVisible] = useState(false);
  const [hidden, setHidden] = useState(document.hidden);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    if (section.current) observer.observe(section.current);
    const onVisibility = () => setHidden(document.hidden);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const onMotion = () => setPaused(motion.matches);
    motion.addEventListener('change', onMotion);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', onMotion);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [count]);
  const [focused, setFocused] = useState(false);
  return { section, reduced: paused, setFocused, playing: !focused && count > 1 && visible && !hidden && !paused };
}

function useMarquee(count, running, duration, reduced) {
  const [offset, shift] = useState(0);
  const track = useRef(null);
  const reverseTrack = useRef(null);
  const animations = useRef([]);
  // Advance one tile at a time so the DOM stays small even for long galleries.
  useLayoutEffect(() => {
    if (count < 2 || reduced) return;
    const frames = [{ transform: 'translateX(0)' }, { transform: 'translateX(calc(-1 * var(--step)))' }];
    const options = { duration, easing: 'linear', fill: 'forwards' };
    const slide = track.current.animate(frames, options);
    const pair = [slide];
    if (reverseTrack.current) {
      pair.push(reverseTrack.current.animate(frames, { ...options, direction: 'reverse' }));
    }
    animations.current = pair;
    pair.forEach(a => a.pause());
    slide.onfinish = () => shift(n => n + 1);
    return () => { slide.onfinish = null; pair.forEach(a => a.cancel()); animations.current = []; };
  }, [offset, count, duration, reduced]);
  useLayoutEffect(() => {
    animations.current.forEach(a => running ? a.play() : a.pause());
  }, [running, offset, count, duration]);
  return { track, reverseTrack, offset, first: count ? offset % count : 0 };
}

export function Gallery({ items }) {
  const { t } = useLanguage();
  const playback = usePlayback(items.length);
  const [index, change] = useState(null);
  const modal = useRef(null);
  const steps = items.length >= 6 && items.length % 2 === 0 ? items.length / 2 : items.length;
  const { track, reverseTrack, offset } = useMarquee(steps, playback.playing && index === null, 11500, playback.reduced);
  if (!items.length) return null;
  const active = items[index];
  return <section id="portofolio" ref={playback.section}>
    <div className="gallery-heading">
      <div><p className="eyebrow">{t('Portofolio')}</p><h2>{t('Momen pernikahan')}</h2></div>
    </div>
    <div className="gallery-window">
      {[track, reverseTrack].slice(0, items.length).map((row, reverse) => (
        <div className="gallery-track" ref={row} key={reverse}>
          {Array.from({length: playback.reduced ? Math.ceil((items.length - reverse) / 2) : items.length === 1 ? 1 : 6}, (_,i) => {
            const position = reverse ? offset + 1 - i : offset + i;
            const source = steps === items.length ? position + reverse * Math.floor(steps / 2) : position * 2 + reverse;
            const n = playback.reduced ? i * 2 + reverse : ((source % items.length) + items.length) % items.length;
            const item = items[n];
            return <button className="gallery-photo" key={position} tabIndex={playback.reduced || i === reverse ? 0 : -1}
              onFocus={e => { if (e.target.matches(':focus-visible')) playback.setFocused(true); }}
              onBlur={() => playback.setFocused(false)}
              onClick={() => { change(n); modal.current.showModal(); }}>
              <img loading="lazy" src={item.image} alt="" />
              <span><small>{item.location}</small>{item.title}</span>
            </button>;
          })}
        </div>
      ))}
    </div>
    <dialog ref={modal} aria-label={t('Galeri pernikahan')} onClose={() => change(null)} onKeyDown={e => {
      if (e.key === 'ArrowRight') change((index+1)%items.length);
      if (e.key === 'ArrowLeft') change((index+items.length-1)%items.length);
    }}>
      <button className="close-photo" aria-label={t('Tutup foto')} onClick={() => modal.current.close()}>×</button>
      {active && <>
        <img key={active.image} src={active.image} alt={active.title}/>
        <p>{active.title}</p>
        <Controls index={index} count={items.length} change={change} label={t('Foto galeri')}/>
      </>}
    </dialog>
  </section>;
}

export function Reviews({ items }) {
  const { t } = useLanguage();
  const playback = usePlayback(items.length);
  const { track, offset, first } = useMarquee(items.length, playback.playing, 15000, playback.reduced);
  if (!items.length) return null;
  return <section id="testimoni" ref={playback.section}>
    <div className="gallery-heading">
      <div><p className="eyebrow">{t('Testimoni')}</p><h2>{t('Cerita pasangan Valika')}</h2></div>
    </div>
    <div className="gallery-window">
      <div className="gallery-track review-track" ref={track}>
        {Array.from({length: playback.reduced ? items.length : items.length === 1 ? 1 : 6}, (_, i) => {
          const review = items[(first + i) % items.length];
          return <figure key={offset+i} aria-hidden={i >= items.length}>
            <span aria-hidden="true">“</span>
            <blockquote>{review.quote}</blockquote>
            <figcaption>{review.name}<small>{review.event}</small></figcaption>
          </figure>;
        })}
      </div>
    </div>
  </section>;
}

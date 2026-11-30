// The preview screen: the report one large slide at a time, as it will be in the PowerPoint file.
import { useCallback, useEffect, useRef, useState } from "react";
import { DESIGNS } from "../../lib/designs";
import Icon from "../Icon";
import { useEscape } from "../parts";
import Slide from "./Slide";

export default function Preview({ title, slides, design, onDesign, at, onAt, action, onClose }) {
  const last = slides.length - 1, i = Math.min(at, last); // another design may have fewer slides
  const go = useCallback((n) => onAt(Math.max(0, Math.min(last, n))), [last, onAt]);
  const strip = useRef(null), touch = useRef(null);
  useEscape(onClose);

  useEffect(() => {
    const key = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const to = { ArrowRight: i + 1, ArrowDown: i + 1, PageDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, PageUp: i - 1, Home: 0, End: last }[e.key];
      if (to !== undefined) { e.preventDefault(); go(to); }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [i, last, go]);

  // the page behind stays still, and the button that opened the screen gets the focus back
  const [from] = useState(() => document.activeElement); // read before the close button takes the focus
  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = before; from?.focus?.({ preventScroll: true }); };
  }, [from]);

  useEffect(() => {
    const list = strip.current, now = list?.children[i];
    if (now) list.scrollTo({ left: now.offsetLeft - (list.clientWidth - now.offsetWidth) / 2, behavior: "smooth" });
  }, [i, design]);

  const swipe = (e) => {
    const moved = e.changedTouches[0].clientX - touch.current;
    if (Math.abs(moved) > 40) go(moved < 0 ? i + 1 : i - 1);
  };

  return (
    <div className="deck" role="dialog" aria-modal="true" aria-label={`Preview of the ${title}`}>
      <header>
        <div className="deck-name"><h2>{title}</h2><small aria-live="polite">Slide {i + 1} of {slides.length} · {slides[i].name}</small></div>
        <div className="deck-designs" role="group" aria-label="Template">
          {DESIGNS.map((d) => <button key={d.key} type="button" aria-pressed={d.key === design} onClick={() => onDesign(d.key)}>{d.name}</button>)}
        </div>
        <div className="deck-do">{action}<button type="button" className="deck-round" aria-label="Close preview" title="Close (Esc)" autoFocus onClick={onClose}><Icon name="close" size={14} /></button></div>
      </header>
      <div className="deck-stage" onTouchStart={(e) => (touch.current = e.touches[0].clientX)} onTouchEnd={swipe}>
        <button type="button" className="deck-round deck-back" aria-label="Previous slide" disabled={i === 0} onClick={() => go(i - 1)}><Icon name="chevron" size={18} /></button>
        <div className="deck-frame"><Slide slide={slides[i]} label={`Slide ${i + 1}: ${slides[i].name}`} /></div>
        <button type="button" className="deck-round deck-next" aria-label="Next slide" disabled={i === last} onClick={() => go(i + 1)}><Icon name="chevron" size={18} /></button>
      </div>
      <ol className="deck-strip" ref={strip}>
        {slides.map((s, n) => <li key={n}><button type="button" aria-current={n === i || undefined} aria-label={`Slide ${n + 1}: ${s.name}`} onClick={() => go(n)}><Slide slide={s} label="" /><span>{n + 1}</span></button></li>)}
      </ol>
    </div>);
}

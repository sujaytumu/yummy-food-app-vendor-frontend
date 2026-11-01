import React, { useEffect, useRef, useState } from 'react';
import { API_URL } from '../data/apiPath';
import { authFetch } from '../data/authFetch';

const POLL_MS = 20000;
const BASE_TITLE = typeof document !== 'undefined' ? document.title : '';

const beep = () => {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    [0, 0.18].forEach((t, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = i ? 1040 : 780;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.16);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.18);
    });
    setTimeout(() => ctx.close().catch(() => {}), 800);
  } catch { /* sound is optional */ }
};

const readMuted = () => { try { return localStorage.getItem('yummyAlertMuted') === '1'; } catch { return false; } };

// Polls for new paid orders while the vendor is logged in, on any tab.
// The first load only records what already exists, so opening the dashboard never alerts for old orders.
const NewOrderAlert = ({ onView }) => {
  const [fresh, setFresh] = useState([]); // orders that arrived since the vendor last looked
  const [muted, setMuted] = useState(readMuted);
  const seen = useRef(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  useEffect(() => {
    let stop = false;
    const check = async () => {
      if (document.hidden && seen.current) return; // don't poll in a background tab (we recheck on focus)
      try {
        const res = await authFetch(`${API_URL}/payment/vendor-orders`);
        if (!res.ok) return;
        const data = await res.json();
        const orders = data.orders || [];
        if (stop) return;
        if (seen.current === null) {
          seen.current = new Set(orders.map((o) => o._id));
          return;
        }
        const added = orders.filter((o) => !seen.current.has(o._id));
        if (added.length) {
          added.forEach((o) => seen.current.add(o._id));
          setFresh((cur) => [...added, ...cur]);
          if (!mutedRef.current) beep();
        }
      } catch { /* network blip: try again next tick */ }
    };
    check();
    const id = setInterval(check, POLL_MS);
    const onVis = () => { if (!document.hidden) check(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { stop = true; clearInterval(id); document.removeEventListener('visibilitychange', onVis); };
  }, []);

  useEffect(() => {
    document.title = fresh.length ? `(${fresh.length}) New order${fresh.length > 1 ? 's' : ''} · ${BASE_TITLE}` : BASE_TITLE;
    return () => { document.title = BASE_TITLE; };
  }, [fresh.length]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    try { localStorage.setItem('yummyAlertMuted', next ? '1' : '0'); } catch { /* ignore */ }
  };

  const total = fresh.reduce((n, o) => n + (o.amount || 0) / 100, 0);

  return (
    <>
      <button type="button" className="alertMute" onClick={toggleMute} aria-pressed={muted} title="Sound for new orders">
        {muted ? 'Sound off' : 'Sound on'}
      </button>
      {fresh.length > 0 && (
        <div className="orderAlert" role="status" aria-live="polite">
          <span className="orderAlertDot" aria-hidden="true" />
          <div>
            <strong>{fresh.length === 1 ? 'New order!' : `${fresh.length} new orders!`}</strong>
            <span> ₹{total.toFixed(0)} · {fresh[0].customer?.name || 'Customer'}</span>
          </div>
          <button type="button" onClick={() => { setFresh([]); onView(); }}>View</button>
          <button type="button" className="orderAlertX" aria-label="Dismiss" onClick={() => setFresh([])}>×</button>
        </div>
      )}
    </>
  );
};

export default NewOrderAlert;

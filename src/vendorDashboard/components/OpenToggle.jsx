import React, { useEffect, useState } from 'react';
import { API_URL } from '../data/apiPath';
import { authFetch } from '../data/authFetch';

// Lets the vendor close the restaurant (customers see "Closed" and can't order) and reopen it.
const OpenToggle = () => {
  const firmId = localStorage.getItem('firmId');
  const [isOpen, setIsOpen] = useState(null); // null = still loading
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!firmId) return;
    fetch(`${API_URL}/firm/${firmId}/open`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setIsOpen(d.isOpen))
      .catch(() => {});
  }, [firmId]);

  if (!firmId || isOpen === null) return null;

  const toggle = async () => {
    const next = !isOpen;
    if (!next && !window.confirm('Close your restaurant? Customers will not be able to place new orders until you open it again.')) return;
    setBusy(true);
    try {
      const res = await authFetch(`${API_URL}/firm/${firmId}/open`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isOpen: next }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not update');
      setIsOpen(data.isOpen);
    } catch (e) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <button type="button" className={`openToggle ${isOpen ? 'isOpen' : 'isClosed'}`} onClick={toggle} disabled={busy} aria-pressed={isOpen}>
      <span className="openDot" aria-hidden="true" />
      {isOpen ? 'Open for orders' : 'Closed'}
      <small>{isOpen ? 'Tap to close' : 'Tap to open'}</small>
    </button>
  );
};

export default OpenToggle;

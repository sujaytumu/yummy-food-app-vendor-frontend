import React, { useEffect, useState } from 'react';
import { API_URL } from '../data/apiPath';
import { authFetch } from '../data/authFetch';

const blank = { code: '', type: 'percent', value: '', minOrder: '', maxDiscount: '', usageLimit: '', expiresAt: '' };

const describe = (p) => (p.type === 'percent' ? `${p.value}% off${p.maxDiscount > 0 ? ` (up to ₹${p.maxDiscount})` : ''}` : `₹${p.value} off`);

const Promos = () => {
  const [promos, setPromos] = useState([]);
  const [form, setForm] = useState(blank);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await authFetch(`${API_URL}/promo/mine`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load promo codes');
      setPromos(data.promos || []);
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const create = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await authFetch(`${API_URL}/promo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create the code');
      setPromos((cur) => [data.promo, ...cur]);
      setForm(blank);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (p) => {
    const res = await authFetch(`${API_URL}/promo/${p._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !p.active }),
    });
    if (res.ok) setPromos((cur) => cur.map((x) => (x._id === p._id ? { ...x, active: !p.active } : x)));
    else setError('Could not update the code');
  };

  const remove = async (p) => {
    if (!window.confirm(`Delete code ${p.code}? Customers will no longer be able to use it.`)) return;
    const res = await authFetch(`${API_URL}/promo/${p._id}`, { method: 'DELETE' });
    if (res.ok) setPromos((cur) => cur.filter((x) => x._id !== p._id));
    else setError('Could not delete the code');
  };

  return (
    <div className="productSection">
      <h3>Promo codes</h3>
      <form className="tableForm promoForm" onSubmit={create}>
        <label>Code
          <input value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') }))} placeholder="WELCOME10" maxLength={16} required />
        </label>
        <label>Type
          <select value={form.type} onChange={set('type')}>
            <option value="percent">Percent off</option>
            <option value="flat">Flat ₹ off</option>
          </select>
        </label>
        <label>{form.type === 'percent' ? 'Percent (1-90)' : 'Amount (₹)'}
          <input type="number" min="1" max={form.type === 'percent' ? 90 : undefined} value={form.value} onChange={set('value')} required />
        </label>
        <label>Minimum order (₹, optional)
          <input type="number" min="0" value={form.minOrder} onChange={set('minOrder')} />
        </label>
        {form.type === 'percent' && (
          <label>Maximum discount (₹, optional)
            <input type="number" min="0" value={form.maxDiscount} onChange={set('maxDiscount')} />
          </label>
        )}
        <label>Total uses allowed (optional)
          <input type="number" min="0" value={form.usageLimit} onChange={set('usageLimit')} />
        </label>
        <label>Valid until (optional)
          <input type="date" value={form.expiresAt} onChange={set('expiresAt')} />
        </label>
        {error && <p className="promoErrText" role="alert">{error}</p>}
        <button type="submit" disabled={busy}>{busy ? 'Saving...' : 'Create code'}</button>
      </form>

      {loading && <p>Loading...</p>}
      {!loading && promos.length === 0 && <p>No promo codes yet. Create one above and tell your customers.</p>}
      {promos.length > 0 && (
        <div style={{ overflowX: 'auto', width: '100%' }}>
          <table className="product-table">
            <thead>
              <tr><th>Code</th><th>Offer</th><th>Rules</th><th>Used</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {promos.map((p) => {
                const expired = p.expiresAt && new Date(p.expiresAt) < new Date();
                const rules = [p.minOrder > 0 && `min ₹${p.minOrder}`, p.expiresAt && `until ${new Date(p.expiresAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}`].filter(Boolean).join(', ') || 'None';
                return (
                  <tr key={p._id}>
                    <td><strong>{p.code}</strong></td>
                    <td>{describe(p)}</td>
                    <td>{rules}</td>
                    <td>{p.usedCount}{p.usageLimit > 0 ? ` / ${p.usageLimit}` : ''}</td>
                    <td>{expired ? 'Expired' : p.active ? 'Active' : 'Paused'}</td>
                    <td className="promoActions">
                      <button type="button" onClick={() => toggle(p)}>{p.active ? 'Pause' : 'Resume'}</button>
                      <button type="button" onClick={() => remove(p)}>Delete</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default Promos;

import { useState } from 'react';
import { useSelector } from 'react-redux';
import { Navigate, useLocation } from 'react-router';
import { readError, startSession } from '../store/http.js';
import { Field } from './ui.jsx';

export default function AuthCard({ title, path, fields, button, footer }) {
  const user = useSelector((s) => s.auth.user);
  const { state } = useLocation();
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={state?.from ?? (user.permissions.includes('dashboard.view') ? '/admin' : '/')} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/auth/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(e.target))) });
      if (res.ok) return startSession((await res.json()).data);
      setError(await readError(res));
    } catch {
      setError({ message: 'No connection to the server' });
    }
    return setBusy(false);
  };
  const problem = (name) => error?.details?.find((d) => d.field === name)?.message;

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <h1 className="text-2xl font-bold mb-5">{title}</h1>
      <form onSubmit={submit} className="card p-6 space-y-4">
        {fields.map((f) => <Field key={f.name} label={f.label} hint={problem(f.name) ? <span className="text-red-700">{problem(f.name)}</span> : f.hint}><input className="input" required={!f.optional} name={f.name} type={f.type ?? 'text'} autoComplete={f.autoComplete} minLength={f.minLength} /></Field>)}
        {error && <p role="alert" className="text-sm rounded-box bg-red-50 text-red-800 p-3">{error.message}</p>}
        <button className="btn-primary w-full" disabled={busy}>{button}</button>
      </form>
      <p className="text-sm text-center mt-4">{footer}</p>
    </div>
  );
}

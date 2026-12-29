import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import RecordForm from '../../components/RecordForm.jsx';
import { useAction } from '../../lib/hooks.js';
import { api } from '../../store/api.js';
import { userUpdated } from '../../store/authSlice.js';
import { endSession } from '../../store/http.js';

export default function Profile() {
  const user = useSelector((s) => s.auth.user);
  const dispatch = useDispatch();
  const [run, busy] = useAction();
  const [formKey, setFormKey] = useState(0);

  const leave = () => { endSession(); dispatch(api.util.resetApiState()); };
  const signOut = async () => { await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {}); leave(); };
  const save = async (args, text) => { const res = await run(args, text); if (res) dispatch(userUpdated(res.data)); };
  const upload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const body = new FormData();
    body.append('file', file);
    save({ path: 'users/me/avatar', method: 'PUT', body }, 'Photo updated');
    e.target.value = '';
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <div className="flex justify-between items-center"><h1 className="text-3xl font-bold">Profile</h1><button className="btn-plain" onClick={signOut}>Sign out</button></div>
      <section className="card p-5">
        <div className="flex items-center gap-4 mb-5">
          {user.avatar ? <img src={user.avatar} alt="" className="size-16 rounded-full object-cover" /> : <span className="size-16 rounded-full bg-primary text-on-primary text-xl font-bold flex items-center justify-center">{user.first_name[0]}{user.last_name[0]}</span>}
          <div><p className="font-bold">{user.email}</p><label className="text-sm font-semibold text-primary cursor-pointer">Change photo<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={upload} /></label></div>
        </div>
        <RecordForm busy={busy} initial={user} fields={[{ name: 'first_name', label: 'First name', required: true }, { name: 'last_name', label: 'Last name', required: true }, { name: 'phone', label: 'Phone', type: 'tel' }]}
          onSubmit={(body) => save({ path: 'users/me', method: 'PATCH', body }, 'Profile saved')} />
      </section>
      <section className="card p-5">
        <h2 className="font-bold mb-1">Change password</h2><p className="text-sm text-muted mb-4">You will sign in again on every device.</p>
        <RecordForm key={formKey} busy={busy} submitText="Change password"
          fields={[{ name: 'current_password', label: 'Current password', type: 'password', required: true, autoComplete: 'current-password' }, { name: 'new_password', label: 'New password', type: 'password', required: true, autoComplete: 'new-password' }]}
          onSubmit={async (body) => { if (await run({ path: 'users/me/password', method: 'PUT', body }, 'Password changed. Please sign in again.')) leave(); else setFormKey((k) => k + 1); }} />
      </section>
    </div>
  );
}

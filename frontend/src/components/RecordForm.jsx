import { useState } from 'react';
import { Field, Select } from './ui.jsx';

/**
 * Form described by data: fields = [{ name, label, type, options, required, hint, ... }].
 * type: text | number | date | textarea | select | checkbox | multi | password | email
 */
export default function RecordForm({ fields, initial = {}, busy, submitText = 'Save', onSubmit, onCancel }) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(fields.map((f) => [f.name, initial[f.name] ?? f.default ?? (f.type === 'checkbox' ? false : f.type === 'multi' ? [] : '')])));
  const set = (name, v) => setValues((old) => ({ ...old, [name]: v }));

  const submit = (e) => {
    e.preventDefault();
    onSubmit(Object.fromEntries(fields.map((f) => [f.name, values[f.name] === '' ? null : values[f.name]]).filter(([name, v]) => !(v === null && fields.find((f) => f.name === name).omitEmpty))));
  };

  return (
    <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4">
      {fields.map((f) => {
        const common = { value: values[f.name], onChange: (e) => set(f.name, e.target.value), required: f.required };
        const span = f.wide || ['textarea', 'multi'].includes(f.type) ? 'sm:col-span-2' : '';
        if (f.type === 'checkbox') {
          return (
            <label key={f.name} className={`flex items-center gap-2 text-sm font-semibold ${span}`}>
              <input type="checkbox" className="size-4 accent-primary" checked={values[f.name]} onChange={(e) => set(f.name, e.target.checked)} />{f.label}
            </label>
          );
        }
        if (f.type === 'multi') {
          return (
            <fieldset key={f.name} className={span}>
              <legend className="text-sm font-semibold mb-1">{f.label}</legend>
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                {f.options.map((o) => (
                  <label key={o.value} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" className="size-4 accent-primary" checked={values[f.name].includes(o.value)}
                      onChange={(e) => set(f.name, e.target.checked ? [...values[f.name], o.value] : values[f.name].filter((v) => v !== o.value))} />{o.label}
                  </label>
                ))}
              </div>
            </fieldset>
          );
        }
        return (
          <Field key={f.name} label={f.label} hint={f.hint} className={span}>
            {f.type === 'select' ? <Select {...common} options={f.options} placeholder={f.placeholder ?? 'Choose'} />
              : f.type === 'textarea' ? <textarea className="input" rows={f.rows ?? 3} maxLength={f.maxLength} {...common} />
                : <input className="input" type={f.type ?? 'text'} min={f.min} max={f.max} step={f.step} maxLength={f.maxLength} autoComplete={f.autoComplete} {...common} />}
          </Field>
        );
      })}
      <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
        {onCancel && <button type="button" className="btn-plain" onClick={onCancel}>Cancel</button>}
        <button className="btn-primary" disabled={busy}>{submitText}</button>
      </div>
    </form>
  );
}

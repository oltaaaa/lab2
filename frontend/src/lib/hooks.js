import { useEffect, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useSearchParams } from 'react-router';
import { useGetQuery, useSendMutation } from '../store/api.js';
import { toast } from '../store/uiSlice.js';

/** Page, search, filters and sorting live in the URL: they survive a refresh and can be shared. */
export function useListState(defaults = {}) {
  const [search, setSearch] = useSearchParams();
  const values = useMemo(() => ({ ...defaults, ...Object.fromEntries(search) }), [search]); // eslint-disable-line
  const set = (changes) =>
    setSearch((prev) => {
      const next = new URLSearchParams(prev);
      if (!('page' in changes)) next.delete('page');
      for (const [k, v] of Object.entries(changes)) (v === '' || v === null || v === undefined ? next.delete(k) : next.set(k, v));
      return next;
    }, { replace: true });
  return [values, set, () => setSearch({}, { replace: true })];
}

export function useDebounced(value, ms = 350) {
  const [out, setOut] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setOut(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return out;
}

/** Runs a write request, shows a toast, and returns true when it worked. */
export function useAction() {
  const [send, state] = useSendMutation();
  const dispatch = useDispatch();
  const run = async (args, success) => {
    const result = await send(args);
    if (result.error) {
      const { message, details } = result.error;
      dispatch(toast(details?.length ? `${message}: ${details.slice(0, 3).map((d) => `${d.row ? `row ${d.row}, ` : ''}${d.field} (${d.message})`).join('; ')}` : message, 'error'));
      return false;
    }
    if (success) dispatch(toast(success));
    return result.data ?? true;
  };
  return [run, state.isLoading];
}

export function useSettings() {
  const { data } = useGetQuery({ path: 'settings/public' });
  return data?.data ?? { company_name: 'DriveEasy', currency: 'EUR', max_booking_days: '60' };
}
export function useMoney() {
  const { currency } = useSettings();
  return useMemo(() => {
    const f = new Intl.NumberFormat('en-IE', { style: 'currency', currency });
    return (v) => f.format(v ?? 0);
  }, [currency]);
}
export function useCms() {
  const { data } = useGetQuery({ path: 'cms' });
  return data?.data;
}
/** All rows of a small catalog as select options. */
export function useOptions(path, label = (r) => r.name) {
  const { data } = useGetQuery({ path, params: { limit: 100 } });
  return (data?.data ?? []).map((r) => ({ value: r.id, label: label(r) }));
}

import { Send } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { dateTime } from '../lib/format.js';
import { useAction } from '../lib/hooks.js';
import { sendTyping } from '../lib/useRealtime.js';
import { useGetQuery } from '../store/api.js';
import { typingStopped } from '../store/uiSlice.js';
import { Empty, Loaded } from './ui.jsx';

/** Live conversation, used by customers (their own thread) and by staff (any thread). */
export default function Chat({ path, customerId, emptyText }) {
  const query = useGetQuery({ path }, { refetchOnMountOrArgChange: true });
  const me = useSelector((s) => s.auth.user);
  const typing = useSelector((s) => s.ui.typing[customerId]);
  const dispatch = useDispatch();
  const [run, busy] = useAction();
  const [text, setText] = useState('');
  const end = useRef(null);
  const lastTyping = useRef(0);
  const messages = query.data?.data;

  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [messages?.length, typing]);
  useEffect(() => {
    if (!typing) return undefined;
    const t = setTimeout(() => dispatch(typingStopped(customerId)), 3000);
    return () => clearTimeout(t);
  }, [typing, customerId, dispatch]);

  const change = (e) => {
    setText(e.target.value);
    if (Date.now() - lastTyping.current > 1500) {
      lastTyping.current = Date.now();
      sendTyping(customerId);
    }
  };
  const submit = async (e) => {
    e.preventDefault();
    if (text.trim() && (await run({ path, body: { body: text } }))) setText('');
  };

  return (
    <div className="card flex flex-col h-[70dvh] min-h-96">
      <div className="flex-1 overflow-y-auto p-4 space-y-3" aria-live="polite">
        <Loaded query={query}>
          {({ data }) => (data.length === 0 ? <Empty title="No messages yet">{emptyText}</Empty> : data.map((m) => {
            const mine = m.sender_id === me.id;
            return (
              <div key={m.id} className={`max-w-[80%] w-fit ${mine ? 'ml-auto' : ''}`}>
                <div className={`rounded-box px-3 py-2 text-sm whitespace-pre-wrap break-words ${mine ? 'bg-primary text-on-primary' : 'bg-canvas border border-line'}`}>{m.body}</div>
                <p className={`text-xs text-muted mt-1 ${mine ? 'text-right' : ''}`}>{mine ? '' : `${m.sender_name}, `}{dateTime(m.created_at)}</p>
              </div>
            );
          }))}
        </Loaded>
        {typing && <p className="text-sm text-muted">{typing.name} is typing…</p>}
        <div ref={end} />
      </div>
      <form onSubmit={submit} className="border-t border-line p-3 flex gap-2">
        <input className="input" aria-label="Message" placeholder="Write a message" maxLength={2000} value={text} onChange={change} />
        <button className="btn-primary" disabled={busy || !text.trim()}><Send size={16} />Send</button>
      </form>
    </div>
  );
}

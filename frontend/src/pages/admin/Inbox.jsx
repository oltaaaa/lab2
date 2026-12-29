import { useSearchParams } from 'react-router';
import Chat from '../../components/Chat.jsx';
import { Empty, Loaded } from '../../components/ui.jsx';
import { dateTime } from '../../lib/format.js';
import { useGetQuery } from '../../store/api.js';

export default function Inbox() {
  const query = useGetQuery({ path: 'messages/threads' });
  const [search, setSearch] = useSearchParams();
  const id = Number(search.get('customer')) || null;
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">Customer chat</h1>
      <Loaded query={query}>
        {({ data }) => (data.length === 0 ? <div className="card"><Empty title="No conversations">Messages from customers appear here immediately.</Empty></div> : (
          <div className="grid lg:grid-cols-[280px_1fr] gap-4 items-start">
            <ul className="card divide-y divide-line overflow-hidden">
              {data.map((t) => (
                <li key={t.customer_id}><button className={`w-full text-left p-3 text-sm ${t.customer_id === id ? 'bg-canvas' : 'hover:bg-canvas'}`} onClick={() => setSearch({ customer: t.customer_id })}>
                  <span className="flex justify-between gap-2"><strong>{t.customer}</strong>{t.unread > 0 && t.customer_id !== id && <span className="rounded-full bg-red-600 text-white text-xs font-bold px-2 self-start">{t.unread}</span>}</span>
                  <span className="block truncate text-muted">{t.last_message}</span><span className="text-xs text-muted">{dateTime(t.created_at)}</span>
                </button></li>
              ))}
            </ul>
            {id ? <Chat key={id} path={`messages/threads/${id}`} customerId={id} /> : <div className="card"><Empty title="Choose a conversation" /></div>}
          </div>
        ))}
      </Loaded>
    </section>
  );
}

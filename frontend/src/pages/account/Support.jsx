import { useSelector } from 'react-redux';
import Chat from '../../components/Chat.jsx';

export default function Support() {
  const user = useSelector((s) => s.auth.user);
  return <div className="max-w-3xl mx-auto px-4 py-8"><h1 className="text-3xl font-bold mb-5">Support</h1><Chat path="messages/mine" customerId={user.id} emptyText="Ask about a booking, a car or a return. Our team answers here." /></div>;
}

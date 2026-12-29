import { Spinner } from '../../components/ui.jsx';
import { useCms } from '../../lib/hooks.js';

export default function About() {
  const about = useCms()?.about;
  if (!about) return <Spinner />;
  return <article className="max-w-2xl mx-auto px-4 py-12"><h1 className="text-3xl font-bold mb-4">{about.title}</h1><p className="whitespace-pre-line leading-relaxed">{about.body}</p></article>;
}

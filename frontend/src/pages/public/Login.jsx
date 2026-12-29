import { Link, useLocation } from 'react-router';
import AuthCard from '../../components/AuthCard.jsx';

const FIELDS = [{ name: 'email', label: 'Email', type: 'email', autoComplete: 'email' }, { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password' }];
export default function Login() {
  const { state } = useLocation();
  return <AuthCard title="Sign in" path="login" button="Sign in" fields={FIELDS} footer={<>New here? <Link className="font-semibold text-primary" to="/register" state={state}>Create an account</Link></>} />;
}

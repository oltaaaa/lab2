import { Link, useLocation } from 'react-router';
import AuthCard from '../../components/AuthCard.jsx';

const FIELDS = [
  { name: 'first_name', label: 'First name', autoComplete: 'given-name' }, { name: 'last_name', label: 'Last name', autoComplete: 'family-name' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' }, { name: 'phone', label: 'Phone (optional)', type: 'tel', autoComplete: 'tel', optional: true },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', minLength: 8, hint: 'At least 8 characters, with a letter and a number' },
];
export default function Register() {
  const { state } = useLocation();
  return <AuthCard title="Create an account" path="register" button="Create account" fields={FIELDS} footer={<>Already registered? <Link className="font-semibold text-primary" to="/login" state={state}>Sign in</Link></>} />;
}

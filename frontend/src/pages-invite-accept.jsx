// ============================================================
//  INVITE ACCEPTANCE PAGE (public)
//  Token-based team member onboarding
// ============================================================

import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useToast } from './components-missing-features.jsx';

export default function InviteAcceptPage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const navigate = useNavigate();
  const [valid, setValid] = useState(null);
  const [invite, setInvite] = useState(null);
  const [error, setError] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (token) validateToken();
  }, [token]);

  async function validateToken() {
    try {
      const res = await fetch(`/api/team/invitations/${token}/validate`);
      const data = await res.json();
      if (data.valid) {
        setValid(true);
        setInvite(data);
      } else {
        setValid(false);
        setError(data.error || 'Invalid invitation');
      }
    } catch (e) {
      setValid(false);
      setError('Failed to validate invitation');
    }
  }

  async function acceptInvite() {
    if (!password || password.length < 12) { toast.error('Password must be at least 12 characters'); return; }
    if (password !== confirm) { toast.error('Passwords do not match'); return; }
    setSubmitting(true);
    try {
      const res = await fetch('/api/team/invitations/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('Account created! You can now log in.');
        setTimeout(() => navigate('/login'), 2000);
      } else {
        toast.error(data.error || 'Failed to accept invitation');
      }
    } catch (e) {
      toast.error('Network error');
    } finally {
      setSubmitting(false);
    }
  }

  if (!token) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <div className="text-4xl mb-4">⚠️</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Invalid Link</h1>
          <p className="text-gray-600">No invitation token provided.</p>
          <a href="/login" className="inline-block mt-4 text-blue-600 hover:text-blue-700">Go to Login</a>
        </div>
      </div>
    );
  }

  if (valid === null) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (valid === false) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <div className="text-4xl mb-4">⚠️</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Invitation Expired</h1>
          <p className="text-gray-600 mb-4">{error}</p>
          <p className="text-sm text-gray-500">Please contact your administrator for a new invitation.</p>
          <a href="/login" className="inline-block mt-4 text-blue-600 hover:text-blue-700">Go to Login</a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full">
        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <span className="text-3xl">👋</span>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2 text-center">You're Invited!</h1>
        <p className="text-gray-600 text-center mb-6">
          <strong>{invite?.name || invite?.email}</strong> has invited you to join their team as a <strong>{invite?.role}</strong>.
        </p>
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input type="email" value={invite?.email || ''} disabled className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password (12+ characters)</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
            <input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg" />
          </div>
        </div>
        <button
          onClick={acceptInvite}
          disabled={submitting}
          className="w-full mt-6 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium"
        >
          {submitting ? 'Creating Account...' : 'Accept & Create Account'}
        </button>
        <a href="/login" className="block text-center mt-4 text-sm text-gray-600 hover:text-gray-800">
          Already have an account? Sign in
        </a>
      </div>
    </div>
  );
}

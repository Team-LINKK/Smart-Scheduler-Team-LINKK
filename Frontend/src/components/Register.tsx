import React, { useState } from 'react';
import { CalendarPlus2, Sparkles } from 'lucide-react';
import { TypewriterEffectSmooth } from '@/components/ui/typewriter-effect';
import { Button } from '@/components/ui/button';

interface RegisterProps {
  onRegister: (user: Record<string, unknown>) => void;
  onBackToLogin: () => void;
}

function Register({ onRegister, onBackToLogin }: RegisterProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const heroWords = [
    { text: 'Build', className: 'text-white' },
    { text: 'Your', className: 'text-indigo-100' },
    { text: 'Own', className: 'text-violet-100' },
    {
      text: 'Time',
      className: 'bg-gradient-to-r from-cyan-300 via-indigo-100 to-fuchsia-200 bg-clip-text text-transparent',
    },
  ];

  const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (trimmedName === '' || trimmedEmail === '' || password === '') {
      setError('All fields are required');
      setIsLoading(false);
      return;
    }

    if (trimmedName.length < 2 || trimmedName.length > 50) {
      setError('Name must be between 2 and 50 characters');
      setIsLoading(false);
      return;
    }

    const emailPattern = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
    if (!emailPattern.test(trimmedEmail)) {
      setError('Please enter a valid email address');
      setIsLoading(false);
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch('http://localhost:8080/users/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          email,
          password,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        localStorage.setItem('smart_calendar_user', JSON.stringify(data));
        onRegister(data);
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Registration failed. Email may already be in use.');
      }
    } catch (err) {
      setError('Error connecting to server. Please try again.');
      console.error('Registration error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950/40">
      <div className="flex min-h-[520px] w-[820px] overflow-hidden rounded-3xl shadow-2xl">
        <div className="relative hidden w-1/2 flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-700 to-violet-700 p-10 text-white md:flex">
          <div className="absolute inset-0 opacity-20">
            <div className="absolute left-8 top-8 h-32 w-32 rounded-full border border-white/30" />
            <div className="absolute bottom-12 right-6 h-24 w-24 rounded-full border border-cyan-200/40" />
            <div className="absolute left-1/3 top-1/2 h-16 w-16 rounded-full border border-fuchsia-200/30" />
            <div className="absolute inset-x-10 bottom-10 h-32 rounded-full bg-fuchsia-300/10 blur-3xl" />
          </div>

          <div className="relative z-10 flex max-w-sm flex-col items-center text-center">
            <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-3xl border border-white/15 bg-white/10 shadow-xl backdrop-blur-xl">
              <CalendarPlus2 className="h-10 w-10 text-cyan-200" />
            </div>
            <div className="mb-4 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.28em] text-cyan-100 backdrop-blur-md">
              Join Smart Calendar
            </div>
            <TypewriterEffectSmooth
              words={heroWords}
              className="my-2 justify-center scale-90"
              cursorClassName="bg-cyan-300"
            />
            <p className="mt-2 text-sm leading-relaxed text-indigo-100/90">
              Create your account and start shaping a schedule that feels clear, collaborative, and easy to trust.
            </p>
            <div className="mt-6 flex items-center gap-2 rounded-2xl border border-white/10 bg-white/8 px-4 py-3 text-sm text-slate-100 backdrop-blur-md">
              {/* <Sparkles className="h-4 w-4 text-cyan-200" /> */}
              <span>Build Your Own Time</span>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleRegister}
          className="flex w-full flex-col justify-center bg-white px-10 py-12 md:w-1/2"
        >
          <h1 className="mb-1 text-2xl font-extrabold text-gray-800">Create Account</h1>
          <p className="mb-8 text-sm text-gray-400">Fill in your details to get started</p>

          <label className="mb-1 text-xs font-semibold tracking-wide text-gray-500">USERNAME</label>
          <input
            type="text"
            placeholder="John Doe"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="mb-5 w-full rounded-lg border border-gray-300 px-4 py-3 text-gray-700 transition placeholder-gray-300 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />

          <label className="mb-1 text-xs font-semibold tracking-wide text-gray-500">EMAIL</label>
          <input
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="mb-5 w-full rounded-lg border border-gray-300 px-4 py-3 text-gray-700 transition placeholder-gray-300 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />

          <label className="mb-1 text-xs font-semibold tracking-wide text-gray-500">PASSWORD</label>
          <input
            type="password"
            placeholder="........"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="mb-6 w-full rounded-lg border border-gray-300 px-4 py-3 text-gray-700 transition placeholder-gray-300 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />

          {error && (
            <div className="mb-5 w-full rounded-r-lg border-l-4 border-red-500 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
              {error}
            </div>
          )}

          <Button
            type="submit"
            variant="solid"
            size="lg"
            disabled={isLoading}
            className="w-full gap-2 font-bold active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <svg className="h-5 w-5 animate-spin text-white" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                </svg>
                Creating Account...
              </>
            ) : (
              'Register'
            )}
          </Button>

          <p className="mt-6 text-center text-sm text-gray-400">
            Already have an account?{' '}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onBackToLogin}
              className="font-semibold text-indigo-600 hover:text-indigo-800"
            >
              Login
            </Button>
          </p>
        </form>
      </div>
    </div>
  );
}

export default Register;

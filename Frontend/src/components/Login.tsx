import React, { useState } from 'react';

interface LoginProps {
  onLogin: (user: Record<string, unknown>) => void;
  onSwitchToRegister: () => void;
}

function Login({ onLogin, onSwitchToRegister }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    if (email.trim() === '' || password.trim() === '') {
      setError('Email and password are required');
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch('http://localhost:8080/users/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email,
          password: password,
        }),
      });

      const data = await response.json();

      if (data.success) {
        localStorage.setItem('smart_calendar_user', JSON.stringify(data.user));
        onLogin(data.user);
      } else {
        setError(data.message || 'Login failed');
      }
    } catch (err) {
      setError('Error connecting to server. Please try again.');
      console.error('Login error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950/40">
      <div className="flex w-[820px] min-h-[520px] rounded-3xl overflow-hidden shadow-2xl">
        {/* Left panel */}
        <div className="hidden md:flex w-1/2 bg-gradient-to-br from-indigo-600 to-purple-700 flex-col items-center justify-center p-10 text-white relative">
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-8 left-8 w-32 h-32 border-2 border-white rounded-full" />
            <div className="absolute bottom-12 right-6 w-24 h-24 border-2 border-white rounded-full" />
            <div className="absolute top-1/2 left-1/3 w-16 h-16 border-2 border-white rounded-full" />
          </div>
          <svg className="w-20 h-20 mb-6 drop-shadow-lg" fill="currentColor" viewBox="0 0 24 24">
            <path d="M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V6a2 2 0 00-2-2zm0 16H5V10h14v10zm0-12H5V6h14v2z" />
          </svg>
          <h2 className="text-3xl font-extrabold tracking-tight mb-3">Smart Calendar</h2>
          <p className="text-indigo-200 text-center text-sm leading-relaxed">
            Organise your schedule, manage meetings, and stay on top of your agenda — all in one place.
          </p>
        </div>

        {/* Right panel – form */}
        <form
          onSubmit={handleLogin}
          className="w-full md:w-1/2 bg-white flex flex-col justify-center px-10 py-12"
        >
          <h1 className="text-2xl font-extrabold text-gray-800 mb-1">Welcome back</h1>
          <p className="text-gray-400 text-sm mb-8">Sign in to continue to your calendar</p>

          <label className="text-xs font-semibold text-gray-500 mb-1 tracking-wide">EMAIL</label>
          <input
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full border border-gray-300 rounded-lg px-4 py-3 mb-5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent placeholder-gray-300 transition"
          />

          <label className="text-xs font-semibold text-gray-500 mb-1 tracking-wide">PASSWORD</label>
          <input
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full border border-gray-300 rounded-lg px-4 py-3 mb-6 text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent placeholder-gray-300 transition"
          />

          {error && (
            <div className="w-full mb-5 px-4 py-3 bg-red-50 border-l-4 border-red-500 rounded-r-lg text-red-600 text-sm font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-indigo-600 text-white font-bold py-3 rounded-lg hover:bg-indigo-700 active:scale-[0.98] transition-all shadow-md disabled:bg-indigo-300 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                </svg>
                Signing in…
              </>
            ) : (
              'Sign In'
            )}
          </button>

          <p className="text-center text-sm text-gray-400 mt-6">
            Don&apos;t have an account?{' '}
            <button
              type="button"
              onClick={onSwitchToRegister}
              className="text-indigo-600 font-semibold hover:text-indigo-800 transition-colors"
            >
              Register
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}

export default Login;
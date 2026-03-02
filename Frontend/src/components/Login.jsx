import React, { useState } from 'react';

function Login({ onLogin, onSwitchToRegister }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e) => {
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
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <form
        onSubmit={handleLogin}
        className="bg-[#fcfaf5] p-10 rounded-3xl shadow-lg border-2 border-gray-800 w-96 flex flex-col items-center"
      >
        <div className="w-24 h-24 rounded-full border-4 border-pink-700 flex items-center justify-center mb-8 overflow-hidden bg-white">
          <svg
            className="w-16 h-16 text-pink-700 mt-4"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
              clipRule="evenodd"
            />
          </svg>
        </div>
        <div className="w-full mb-6">
          <input
            type="email"
            placeholder="EMAIL"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full border-2 border-gray-600 rounded-xl px-4 py-3 text-gray-700 font-bold tracking-wider focus:outline-none focus:border-pink-700 placeholder-gray-500 bg-transparent"
          />
        </div>
        <div className="w-full mb-8">
          <input
            type="password"
            placeholder="PASSWORD"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full border-2 border-gray-600 rounded-xl px-4 py-3 text-gray-700 font-bold tracking-wider focus:outline-none focus:border-pink-700 placeholder-gray-500 bg-transparent"
          />
        </div>
        {error && (
          <div className="w-full mb-6 p-3 bg-red-100 border-2 border-red-400 rounded-lg text-red-700 text-sm font-bold text-center">
            {error}
          </div>
        )}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-gray-800 text-white font-bold py-3 rounded-xl hover:bg-black transition-colors shadow-md disabled:bg-gray-500 disabled:cursor-not-allowed mb-4"
        >
          {isLoading ? 'LOGGING IN...' : 'LOGIN'}
        </button>
        
        <button
          type="button"
          onClick={onSwitchToRegister}
          className="text-pink-700 font-bold hover:text-pink-800 transition-colors"
        >
          Don't have an account? Register
        </button>
      </form>
    </div>
  );
}

export default Login;
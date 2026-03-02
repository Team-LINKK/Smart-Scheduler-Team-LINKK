import React, { useState } from 'react';

function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = (e) => {
    e.preventDefault();
    if (username.trim() === '') return;
    localStorage.setItem('smart_calendar_user', username);
    onLogin(username);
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
            type="text"
            placeholder="USERNAME"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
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
        <button
          type="submit"
          className="w-full bg-gray-800 text-white font-bold py-3 rounded-xl hover:bg-black transition-colors shadow-md"
        >
          LOGIN
        </button>
      </form>
    </div>
  );
}

export default Login;
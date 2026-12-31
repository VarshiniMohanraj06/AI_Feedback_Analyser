
import { useState } from 'react'
import Dashboard from './Dashboard.jsx'

function App() {
  const [isLogin, setIsLogin] = useState(true)
  const [businessName, setBusinessName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [loggedIn, setLoggedIn] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage('')
    setLoading(true)

    try {
      const endpoint = isLogin ? 'login' : 'signup'

      const response = await fetch(
        `http://localhost:5000/api/auth/${endpoint}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(
            isLogin
              ? { email, password }
              : { businessName, email, password }
          ),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Something went wrong')
      }

      if (isLogin) {
        localStorage.setItem('token', data.token)
        localStorage.setItem('businessName', data.businessName)
        setLoggedIn(true)
        setMessage('')
      } else {
        setMessage('Account created successfully! Please login.')
        setIsLogin(true)
        setBusinessName('')
        setPassword('')
      }
    } catch (error) {
      setMessage(error.message || 'Unable to connect to server')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('businessName')
    setLoggedIn(false)
    setEmail('')
    setPassword('')
  }

  if (loggedIn) {
    return <Dashboard onLogout={handleLogout} />
  }

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-5">
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-xl overflow-hidden grid md:grid-cols-2">

        <div className="bg-purple-700 text-white p-10 md:p-14 flex flex-col justify-center">
          <div className="text-4xl mb-6">📊</div>

          <h1 className="text-4xl font-bold leading-tight">
            AI Feedback Analyser
          </h1>

          <p className="mt-5 text-purple-100 text-lg">
            Understand your customers better with AI-powered feedback analysis.
          </p>

          <div className="mt-10 space-y-4 text-purple-100">
            <p>✓ Analyse customer reviews</p>
            <p>✓ Discover customer sentiments</p>
            <p>✓ Identify common complaints</p>
            <p>✓ Improve your business decisions</p>
          </div>
        </div>

        <div className="p-8 md:p-12">
          <h2 className="text-3xl font-bold text-slate-800">
            {isLogin ? 'Welcome Back!' : 'Create Account'}
          </h2>

          <p className="text-slate-500 mt-2 mb-8">
            {isLogin
              ? 'Login to access your business dashboard.'
              : 'Register your business to get started.'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">

            {!isLogin && (
              <div>
                <label className="block text-sm font-medium mb-2">
                  Business Name
                </label>

                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Enter business name"
                  required
                  className="w-full border border-slate-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-2">
                Email Address
              </label>

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
                className="w-full border border-slate-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Password
              </label>

              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                minLength={6}
                className="w-full border border-slate-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            {message && (
              <p className="text-sm text-purple-700 bg-purple-50 p-3 rounded-lg">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-purple-700 text-white py-3 rounded-lg font-semibold hover:bg-purple-800 disabled:opacity-50"
            >
              {loading
                ? 'Please wait...'
                : isLogin
                  ? 'Login'
                  : 'Create Account'}
            </button>

          </form>

          <p className="text-center text-slate-500 mt-7">
            {isLogin
              ? "Don't have an account?"
              : 'Already have an account?'}

            <button
              onClick={() => {
                setIsLogin(!isLogin)
                setMessage('')
              }}
              className="text-purple-700 font-semibold ml-2 hover:underline"
            >
              {isLogin ? 'Sign Up' : 'Login'}
            </button>
          </p>
        </div>

      </div>
    </div>
  )
}

export default App

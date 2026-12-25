import { useState } from 'react'
import { createUserWithEmailAndPassword } from 'firebase/auth'
import { auth } from '../firebase'
import { getErrorMessage } from '../authErrors'
import AuthHero from './AuthHero'
import ThemeToggle from './ThemeToggle'

function Signup({ onSwitch }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const handleSignup = async () => {
    setError('')
    try {
      await createUserWithEmailAndPassword(auth, email, password)
      alert('Account created successfully!')
    } catch (err) {
      setError(getErrorMessage(err.code))
    }
  }

  return (
    <div className="flex min-h-screen">
      <ThemeToggle />
      <AuthHero />

      <div className="w-full md:w-1/2 flex items-center justify-center bg-cream dark:bg-gray-900 p-8">
        <div className="w-full max-w-sm">
          <p className="text-accent text-sm tracking-widest uppercase mb-2 font-sans">
            Get Started
          </p>
          <h2 className="text-3xl font-serif font-bold mb-6 text-navy dark:text-cream">
            Create your account.
          </h2>

          {error && <p className="text-debit mb-4 font-sans">{error}</p>}

          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full p-3 mb-4 border rounded-lg font-sans dark:bg-gray-700 dark:text-white dark:border-gray-600"
          />

          <div className="relative mb-4">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-3 border rounded-lg pr-10 font-sans dark:bg-gray-700 dark:text-white dark:border-gray-600"
            />
            <span
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-3.5 cursor-pointer text-gray-500"
            >
              {showPassword ? "🙈" : "👁️"}
            </span>
          </div>

          <button
            onClick={handleSignup}
            className="w-full bg-accent text-white p-3 rounded-lg hover:opacity-90 font-sans font-medium"
          >
            Sign Up
          </button>

          <p className="text-center mt-6 font-sans text-sm">
            <span onClick={onSwitch} className="text-accent underline cursor-pointer">
              Already have an account? Login
            </span>
          </p>
        </div>
      </div>
    </div>
  )
}

export default Signup
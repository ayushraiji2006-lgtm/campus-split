import { useState } from 'react'
import {
  collection,
  doc,
  getDocs,
  query,
  runTransaction,
  where,
} from 'firebase/firestore'

import { db } from '../firebase'
import ThemeToggle from './ThemeToggle'

function ProfileSetup({ user, onComplete }) {
  const [name, setName] = useState('')
  const [age, setAge] = useState('')
  const [username, setUsername] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSave() {
    setError('')

    const cleanName = name.trim()
    const cleanUsername = username.trim().toLowerCase()
    const numericAge = Number(age)

    if (!cleanName || !cleanUsername || !Number.isInteger(numericAge) || numericAge < 1 || numericAge > 120 || !/^[a-z0-9_]{3,30}$/.test(cleanUsername)) {
      setError('Enter your name, age 1–120, and a username of 3–30 letters, digits or underscores.')
      return
    }

    setLoading(true)

    try {
      const usernameQuery = query(
        collection(db, 'publicProfiles'),
        where('username', '==', cleanUsername)
      )
      const usernameResults = await getDocs(usernameQuery)

      const usernameTaken = usernameResults.docs.some(
        (profileDoc) => profileDoc.id !== user.uid
      )

      if (usernameTaken) {
        setError('Username is already in use.')
        return
      }

      await runTransaction(db, async (transaction) => {
        const reservation = doc(db, 'usernames', cleanUsername)
        const existing = await transaction.get(reservation)
        if (existing.exists() && existing.data().uid !== user.uid) {
          throw new Error('USERNAME_TAKEN')
        }
        if (!existing.exists()) transaction.set(reservation, { uid: user.uid })
        transaction.set(doc(db, 'users', user.uid), {
          name: cleanName, age: numericAge, username: cleanUsername,
          email: user.email ?? '',
        })
        transaction.set(doc(db, 'publicProfiles', user.uid), {
          name: cleanName, username: cleanUsername,
        })
      })

      onComplete()
    } catch (err) {
      console.error('Could not save profile:', err)
      setError(err.message === 'USERNAME_TAKEN' ? 'Username is already in use.' : 'Could not save your profile. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    'w-full rounded-lg border border-gray-300 bg-gray-50 px-4 py-3 font-sans text-navy outline-none focus:border-accent dark:border-gray-600 dark:bg-gray-700 dark:text-white'

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-cream px-4 dark:bg-navy">
      <ThemeToggle />

      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 shadow-2xl dark:border-gray-700 dark:bg-gray-800">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-accent/15 text-3xl">
            👤
          </div>
          <h1 className="font-serif text-3xl font-bold text-navy dark:text-cream">
            Complete your profile
          </h1>
          <p className="mt-2 font-sans text-sm text-gray-500 dark:text-gray-400">
            Your name and username will be visible to your group members.
          </p>
        </div>

        {error && (
          <p
            role="alert"
            className="mb-5 rounded-lg border border-red-300 bg-red-50 px-4 py-3 font-sans text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
          >
            {error}
          </p>
        )}

        <div className="space-y-5">
          <label className="block font-sans text-sm font-medium text-navy dark:text-cream">
            Full name
            <input
              className={`${inputClass} mt-2`}
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={80}
            />
          </label>

          <label className="block font-sans text-sm font-medium text-navy dark:text-cream">
            Age
            <input
              className={`${inputClass} mt-2`}
              type="number"
              min="1"
              max="120"
              value={age}
              onChange={(event) => setAge(event.target.value)}
            />
          </label>

          <label className="block font-sans text-sm font-medium text-navy dark:text-cream">
            Username
            <div className="mt-2 flex overflow-hidden rounded-lg border border-gray-300 bg-gray-50 dark:border-gray-600 dark:bg-gray-700">
              <span className="flex items-center px-4 text-gray-400">@</span>
              <input
                className="w-full bg-transparent py-3 pr-4 font-sans text-navy outline-none dark:text-white"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                maxLength={30}
              />
            </div>
          </label>

          <button
            onClick={handleSave}
            disabled={loading}
            className="w-full rounded-lg bg-accent py-3 font-sans font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            {loading ? 'Saving…' : 'Save profile'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ProfileSetup
import { useState } from 'react'
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
} from 'firebase/auth'
import { doc, setDoc, updateDoc } from 'firebase/firestore'

import { db } from '../firebase'
import { useAuth } from '../context/AuthContext'

const sections = [
  { id: 'personal', icon: '👤', label: 'Personal information' },
  { id: 'security', icon: '🔒', label: 'Password & security' },
  { id: 'appearance', icon: '🎨', label: 'Appearance' },
]

const inputClass =
  'mt-2 w-full rounded-xl border border-gray-200 bg-cream/60 px-4 py-3 font-sans text-navy outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/15 dark:border-gray-600 dark:bg-gray-700 dark:text-white'

function Settings({ profile, onProfileUpdated }) {
  const { currentUser } = useAuth()

  const [activeSection, setActiveSection] = useState('personal')
  const [name, setName] = useState(profile.name ?? '')
  const [age, setAge] = useState(String(profile.age ?? ''))
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileMessage, setProfileMessage] = useState('')

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)
  const [passwordMessage, setPasswordMessage] = useState('')

  const [theme, setTheme] = useState(
    localStorage.getItem('theme') === 'dark' ? 'dark' : 'light'
  )

  const hasProfileChanges =
    name.trim() !== (profile.name ?? '') ||
    age !== String(profile.age ?? '')

  async function handleProfileSave(event) {
    event.preventDefault()
    setProfileMessage('')

    const cleanName = name.trim()
    const numericAge = Number(age)

    if (!cleanName) {
      setProfileMessage('Please enter your name.')
      return
    }

    if (!Number.isInteger(numericAge) || numericAge < 1 || numericAge > 120) {
      setProfileMessage('Please enter an age between 1 and 120.')
      return
    }

    setSavingProfile(true)

    try {
      await updateDoc(doc(db, 'users', currentUser.uid), {
        name: cleanName,
        age: numericAge,
      })

      await setDoc(
        doc(db, 'publicProfiles', currentUser.uid),
        { name: cleanName, username: profile.username },
        { merge: true }
      )

      onProfileUpdated({ ...profile, name: cleanName, age: numericAge })
      setProfileMessage('Your personal information has been saved.')
    } catch (error) {
      console.error('Could not update profile:', error)
      setProfileMessage('Could not save your changes. Please try again.')
    } finally {
      setSavingProfile(false)
    }
  }

  async function handlePasswordChange(event) {
    event.preventDefault()
    setPasswordMessage('')

    if (newPassword.length < 6) {
      setPasswordMessage('Your new password must be at least 6 characters.')
      return
    }

    if (newPassword !== confirmPassword) {
      setPasswordMessage('The new passwords do not match.')
      return
    }

    if (!currentUser.email) {
      setPasswordMessage('This account does not have an email password.')
      return
    }

    setSavingPassword(true)

    try {
      const credential = EmailAuthProvider.credential(
        currentUser.email,
        currentPassword
      )

      await reauthenticateWithCredential(currentUser, credential)
      await updatePassword(currentUser, newPassword)

      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordMessage('Your password has been changed.')
    } catch (error) {
      console.error('Could not change password:', error)

      if (
        error.code === 'auth/wrong-password' ||
        error.code === 'auth/invalid-credential'
      ) {
        setPasswordMessage('Your current password is incorrect.')
      } else if (error.code === 'auth/weak-password') {
        setPasswordMessage('Choose a stronger password.')
      } else {
        setPasswordMessage('Could not change your password. Please try again.')
      }
    } finally {
      setSavingPassword(false)
    }
  }

  function handleThemeChange(nextTheme) {
    setTheme(nextTheme)
    localStorage.setItem('theme', nextTheme)
    document.documentElement.classList.toggle('dark', nextTheme === 'dark')
    window.dispatchEvent(
      new CustomEvent('campus-split-theme-change', { detail: nextTheme })
    )
  }

  function renderMessage(message) {
    if (!message) return null

    return (
      <p
        role="status"
        className="mb-5 rounded-xl border border-accent/20 bg-accent/10 px-4 py-3 font-sans text-sm text-navy dark:text-cream"
      >
        {message}
      </p>
    )
  }

  return (
    <main className="min-h-screen px-5 py-8 sm:px-8 sm:py-10 lg:px-12">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8">
          <p className="mb-2 font-sans text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            Account
          </p>
          <h1 className="font-serif text-4xl font-bold text-navy dark:text-cream">
            Settings
          </h1>
          <p className="mt-2 font-sans text-sm text-gray-500 dark:text-gray-400">
            Personalize your account and manage your sign-in details.
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
          <nav
            aria-label="Settings sections"
            className="h-fit rounded-2xl border border-navy/5 bg-white p-3 shadow-sm dark:border-white/10 dark:bg-gray-800"
          >
            <div className="mb-3 px-3 pt-2">
              <p className="font-sans text-xs font-semibold uppercase tracking-widest text-gray-400">
                Preferences
              </p>
            </div>

            <div className="flex gap-2 overflow-x-auto lg:flex-col">
              {sections.map((section) => (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => setActiveSection(section.id)}
                  aria-current={activeSection === section.id ? 'page' : undefined}
                  className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-3 text-left font-sans text-sm font-medium transition ${
                    activeSection === section.id
                      ? 'bg-accent/15 text-navy dark:text-cream'
                      : 'text-gray-500 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-700'
                  }`}
                >
                  <span aria-hidden="true">{section.icon}</span>
                  {section.label}
                </button>
              ))}
            </div>
          </nav>

          <section className="min-w-0 rounded-2xl border border-navy/5 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-gray-800 sm:p-8">
            {activeSection === 'personal' && (
              <>
                <div className="mb-7">
                  <h2 className="font-serif text-2xl font-bold text-navy dark:text-cream">
                    Personal information
                  </h2>
                  <p className="mt-1 font-sans text-sm text-gray-500 dark:text-gray-400">
                    Update the details used across your groups.
                  </p>
                </div>

                {renderMessage(profileMessage)}

                <form onSubmit={handleProfileSave} className="max-w-2xl space-y-5">
                  <label className="block font-sans text-sm font-medium text-navy dark:text-cream">
                    Full name
                    <input
                      className={inputClass}
                      value={name}
                      onChange={(event) => {
                        setName(event.target.value)
                        setProfileMessage('')
                      }}
                      maxLength={80}
                      autoComplete="name"
                      required
                    />
                  </label>

                  <label className="block font-sans text-sm font-medium text-navy dark:text-cream">
                    Age
                    <input
                      className={inputClass}
                      type="number"
                      min="1"
                      max="120"
                      value={age}
                      onChange={(event) => {
                        setAge(event.target.value)
                        setProfileMessage('')
                      }}
                      required
                    />
                  </label>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <p className="font-sans text-sm font-medium text-navy dark:text-cream">
                        Username
                      </p>
                      <p className={`${inputClass} truncate`}>
                        @{profile.username || 'Not set'}
                      </p>
                    </div>

                    <div>
                      <p className="font-sans text-sm font-medium text-navy dark:text-cream">
                        Email address
                      </p>
                      <p className={`${inputClass} truncate`}>
                        {profile.email || 'Not set'}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-gray-100 pt-5 dark:border-gray-700">
                    <button
                      type="submit"
                      disabled={!hasProfileChanges || savingProfile}
                      className="rounded-xl bg-accent px-5 py-3 font-sans text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {savingProfile ? 'Saving…' : 'Save personal information'}
                    </button>
                  </div>
                </form>
              </>
            )}

            {activeSection === 'security' && (
              <>
                <div className="mb-7">
                  <h2 className="font-serif text-2xl font-bold text-navy dark:text-cream">
                    Password & security
                  </h2>
                  <p className="mt-1 font-sans text-sm text-gray-500 dark:text-gray-400">
                    Change the password you use to sign in.
                  </p>
                </div>

                {renderMessage(passwordMessage)}

                <form
                  onSubmit={handlePasswordChange}
                  className="max-w-2xl space-y-5"
                >
                  <label className="block font-sans text-sm font-medium text-navy dark:text-cream">
                    Current password
                    <input
                      className={inputClass}
                      type="password"
                      autoComplete="current-password"
                      value={currentPassword}
                      onChange={(event) => setCurrentPassword(event.target.value)}
                      required
                    />
                  </label>

                  <label className="block font-sans text-sm font-medium text-navy dark:text-cream">
                    New password
                    <input
                      className={inputClass}
                      type="password"
                      autoComplete="new-password"
                      minLength={6}
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      required
                    />
                    <span className="mt-2 block text-xs font-normal text-gray-400">
                      Use at least 6 characters.
                    </span>
                  </label>

                  <label className="block font-sans text-sm font-medium text-navy dark:text-cream">
                    Confirm new password
                    <input
                      className={inputClass}
                      type="password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      required
                    />
                  </label>

                  <div className="border-t border-gray-100 pt-5 dark:border-gray-700">
                    <button
                      type="submit"
                      disabled={savingPassword}
                      className="rounded-xl bg-accent px-5 py-3 font-sans text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
                    >
                      {savingPassword ? 'Updating…' : 'Update password'}
                    </button>
                  </div>
                </form>
              </>
            )}

            {activeSection === 'appearance' && (
              <>
                <div className="mb-7">
                  <h2 className="font-serif text-2xl font-bold text-navy dark:text-cream">
                    Appearance
                  </h2>
                  <p className="mt-1 font-sans text-sm text-gray-500 dark:text-gray-400">
                    Choose the look that feels comfortable to you.
                  </p>
                </div>

                <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
                  {[
                    {
                      id: 'light',
                      icon: '☀️',
                      title: 'Light',
                      description: 'Cream backgrounds and dark text',
                    },
                    {
                      id: 'dark',
                      icon: '🌙',
                      title: 'Dark',
                      description: 'Navy backgrounds for low light',
                    },
                  ].map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => handleThemeChange(option.id)}
                      aria-pressed={theme === option.id}
                      className={`rounded-2xl border p-5 text-left transition ${
                        theme === option.id
                          ? 'border-accent bg-accent/10 ring-2 ring-accent/20'
                          : 'border-gray-200 hover:border-accent/50 dark:border-gray-600'
                      }`}
                    >
                      <span className="text-2xl" aria-hidden="true">
                        {option.icon}
                      </span>
                      <span className="mt-3 block font-serif text-lg font-bold text-navy dark:text-cream">
                        {option.title}
                      </span>
                      <span className="mt-1 block font-sans text-sm text-gray-500 dark:text-gray-400">
                        {option.description}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  )
}

export default Settings
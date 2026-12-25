import { useEffect, useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { signOut } from 'firebase/auth'

import { auth, db } from './firebase'
import { useAuth } from './context/AuthContext'

import Signup from './components/Signup'
import Login from './components/Login'
import ProfileSetup from './components/ProfileSetup'
import Sidebar from './components/Sidebar'
import ThemeToggle from './components/ThemeToggle'

import Overview from './pages/Overview'
import NewGroup from './pages/NewGroup'
import GroupDetail from './pages/GroupDetail'
import Settings from './pages/Settings'

function Dashboard({ profile, onProfileUpdated }) {
  return (
    <div className="flex min-h-screen bg-cream dark:bg-gray-900">
      <Sidebar
        userName={profile.name}
        userEmail={profile.email}
        onLogout={() => signOut(auth)}
      />

      <ThemeToggle />

      <main className="min-w-0 flex-1">
        <Routes>
          <Route path="/dashboard" element={<Overview profile={profile} />} />
          <Route path="/groups/new" element={<NewGroup />} />
          <Route path="/groups/:groupId" element={<GroupDetail />} />
          <Route
            path="/settings"
            element={
              <Settings
                profile={profile}
                onProfileUpdated={onProfileUpdated}
              />
            }
          />
          <Route path="*" element={<Overview profile={profile} />} />
        </Routes>
      </main>
    </div>
  )
}

function App() {
  const [showLogin, setShowLogin] = useState(false)
  const { currentUser } = useAuth()
  const [profile, setProfile] = useState(null)
  const [loadedProfileUid, setLoadedProfileUid] = useState(null)
  const [profileError, setProfileError] = useState('')

  useEffect(() => {
    if (!currentUser) return undefined

    let active = true

    async function loadProfile() {
      try {
        const profileSnapshot = await getDoc(
          doc(db, 'users', currentUser.uid)
        )

        if (!active) return

        if (!profileSnapshot.exists()) {
          setProfile(null)
          setProfileError('')
          setLoadedProfileUid(currentUser.uid)
          return
        }

        const profileData = profileSnapshot.data()

        await setDoc(
          doc(db, 'publicProfiles', currentUser.uid),
          {
            name: profileData.name,
            username: profileData.username,
          },
          { merge: true }
        )

        if (!active) return

        setProfile(profileData)
        setProfileError('')
        setLoadedProfileUid(currentUser.uid)
      } catch (error) {
        console.error('Could not load profile:', error)

        if (active) {
          setProfileError(
            'Could not load your profile. Please refresh and try again.'
          )
          setLoadedProfileUid(currentUser.uid)
        }
      }
    }

    loadProfile()

    return () => {
      active = false
    }
  }, [currentUser])

  if (currentUser && loadedProfileUid !== currentUser.uid) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream dark:bg-navy">
        <p className="font-sans text-navy dark:text-cream">
          Loading your profile…
        </p>
      </div>
    )
  }

  if (currentUser && profileError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-cream px-6 dark:bg-navy">
        <p role="alert" className="font-sans text-debit">
          {profileError}
        </p>
        <button
          onClick={() => window.location.reload()}
          className="rounded-lg bg-accent px-5 py-3 font-sans font-semibold text-white"
        >
          Refresh
        </button>
      </div>
    )
  }

  if (currentUser && !profile) {
    return (
      <ProfileSetup
        user={currentUser}
        onComplete={() => window.location.reload()}
      />
    )
  }

  if (currentUser && profile) {
    return (
      <BrowserRouter>
        <Dashboard
          profile={profile}
          onProfileUpdated={setProfile}
        />
      </BrowserRouter>
    )
  }

  return showLogin ? (
    <Login onSwitch={() => setShowLogin(false)} />
  ) : (
    <Signup onSwitch={() => setShowLogin(true)} />
  )
}

export default App
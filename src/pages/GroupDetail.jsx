import { useEffect, useState } from 'react'
import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  updateDoc,
  where,
} from 'firebase/firestore'
import { useParams } from 'react-router-dom'

import { db } from '../firebase'
import GroupExpenses from '../components/GroupExpenses'
import BalanceSummary from '../components/BalanceSummary'

function GroupDetail() {
  const { groupId } = useParams()

  const [group, setGroup] = useState(null)
  const [memberProfiles, setMemberProfiles] = useState([])
  const [loadedGroupId, setLoadedGroupId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reloadCounter, setReloadCounter] = useState(0)

  const [username, setUsername] = useState('')
  const [error, setError] = useState('')
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    let active = true

    async function loadGroup() {
      try {
        const groupSnapshot = await getDoc(doc(db, 'groups', groupId))

        if (!active) return

        if (!groupSnapshot.exists()) {
          setGroup(null)
          setMemberProfiles([])
          setLoadError('')
          setLoadedGroupId(groupId)
          setLoading(false)
          return
        }

        const groupData = groupSnapshot.data()
        const memberIds = Array.isArray(groupData.members)
          ? groupData.members
          : []

        const profiles = await Promise.all(
          memberIds.map(async (uid) => {
            const profileSnapshot = await getDoc(
              doc(db, 'publicProfiles', uid)
            )

            return profileSnapshot.exists()
              ? { uid, ...profileSnapshot.data() }
              : {
                  uid,
                  name: `Member ${uid.slice(0, 6)}`,
                  username: '',
                }
          })
        )

        if (!active) return

        setGroup({
          id: groupSnapshot.id,
          ...groupData,
          members: memberIds,
        })
        setMemberProfiles(profiles)
        setLoadError('')
        setLoadedGroupId(groupId)
        setLoading(false)
      } catch (err) {
        console.error('Could not load group:', err)

        if (active) {
          setLoadError('Could not load this group. Please try again.')
          setLoadedGroupId(groupId)
          setLoading(false)
        }
      }
    }

    loadGroup()

    return () => {
      active = false
    }
  }, [groupId, reloadCounter])

  async function handleAddMember() {
    setError('')

    const cleanUsername = username.trim().toLowerCase()

    if (!cleanUsername) {
      setError('Please enter a username.')
      return
    }

    setAdding(true)

    try {
      const usersQuery = query(
        collection(db, 'publicProfiles'),
        where('username', '==', cleanUsername)
      )
      const usersSnapshot = await getDocs(usersQuery)

      if (usersSnapshot.empty) {
        setError('No user found with that username.')
        return
      }

      const foundUser = usersSnapshot.docs[0]

      if (group.members.includes(foundUser.id)) {
        setError('This user is already in the group.')
        return
      }

      await updateDoc(doc(db, 'groups', groupId), {
        members: arrayUnion(foundUser.id),
      })

      setGroup((currentGroup) => ({
        ...currentGroup,
        members: [...currentGroup.members, foundUser.id],
      }))
      setMemberProfiles((currentProfiles) => [
        ...currentProfiles,
        { uid: foundUser.id, ...foundUser.data() },
      ])
      setUsername('')
    } catch (err) {
      console.error('Could not add group member:', err)
      setError('Could not add this member. Please try again.')
    } finally {
      setAdding(false)
    }
  }

  if (loading || loadedGroupId !== groupId) {
    return (
      <div className="p-10 font-sans text-gray-500 dark:text-gray-400">
        Loading group…
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="p-10">
        <p role="alert" className="mb-4 font-sans text-debit">
          {loadError}
        </p>
        <button
          onClick={() => {
            setLoading(true)
            setReloadCounter((counter) => counter + 1)
          }}
          className="rounded-lg bg-accent px-4 py-2 font-sans font-medium text-white"
        >
          Try again
        </button>
      </div>
    )
  }

  if (!group) {
    return (
      <div className="p-10 font-sans text-gray-500 dark:text-gray-400">
        Group not found.
      </div>
    )
  }

  return (
    <div className="p-6 sm:p-10">
      <p className="mb-2 font-sans text-sm uppercase tracking-widest text-accent">
        Your group
      </p>
      <h1 className="mb-2 font-serif text-4xl font-bold text-navy dark:text-cream">
        {group.name}
      </h1>
      <p className="mb-8 font-sans text-gray-500 dark:text-gray-400">
        {memberProfiles.length}{' '}
        {memberProfiles.length === 1 ? 'member' : 'members'}
      </p>

      <div className="grid max-w-3xl gap-6 md:grid-cols-2">
        <section className="rounded-lg bg-white p-6 shadow-md dark:bg-gray-800">
          <h2 className="mb-4 font-serif text-xl font-bold text-navy dark:text-cream">
            Members
          </h2>

          <div className="space-y-3">
            {memberProfiles.map((member) => (
              <div key={member.uid} className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-accent/20 font-sans text-sm font-semibold text-accent">
                  {(member.name || '?').charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-sans font-medium text-navy dark:text-cream">
                    {member.name}
                  </p>
                  {member.username && (
                    <p className="font-sans text-xs text-gray-500 dark:text-gray-400">
                      @{member.username}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-lg bg-white p-6 shadow-md dark:bg-gray-800">
          <h2 className="mb-4 font-serif text-xl font-bold text-navy dark:text-cream">
            Add a member
          </h2>

          {error && (
            <p role="alert" className="mb-3 font-sans text-sm text-debit">
              {error}
            </p>
          )}

          <label
            htmlFor="member-username"
            className="mb-2 block font-sans text-sm text-gray-600 dark:text-gray-300"
          >
            Username
          </label>

          <div className="flex gap-2">
            <input
              id="member-username"
              type="text"
              placeholder="Enter username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              className="min-w-0 flex-1 rounded-lg border p-2 font-sans dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            />
            <button
              type="button"
              onClick={handleAddMember}
              disabled={adding}
              className="rounded-lg bg-accent px-4 py-2 font-sans font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              {adding ? 'Adding…' : 'Add'}
            </button>
          </div>
        </section>
      </div>

      <GroupExpenses groupId={groupId} members={memberProfiles} />
      <BalanceSummary groupId={groupId} members={memberProfiles} />
    </div>
  )
}

export default GroupDetail
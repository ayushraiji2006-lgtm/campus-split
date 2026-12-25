import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { collection, query, where, getDocs } from 'firebase/firestore'
import { db } from '../firebase'
import { useAuth } from '../context/AuthContext'

function Overview({ profile }) {
  const { currentUser } = useAuth()
  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadGroups = async () => {
      const groupsRef = collection(db, 'groups')
      const q = query(groupsRef, where('members', 'array-contains', currentUser.uid))
      const querySnapshot = await getDocs(q)

      const groupsList = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }))

      setGroups(groupsList)
      setLoading(false)
    }
    loadGroups()
  }, [currentUser])

  return (
    <div className="p-10">
      <p className="text-accent text-sm tracking-widest uppercase mb-2 font-sans">Overview</p>
      <h1 className="font-serif text-4xl font-bold text-navy dark:text-cream">
        Good morning, {profile.name}!
      </h1>
      <p className="text-gray-500 dark:text-gray-400 font-sans mt-2 mb-10">
        Here's where things stand across your groups.
      </p>

      {loading && <p className="font-sans text-gray-500">Loading groups...</p>}

      {!loading && groups.length === 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-10 max-w-md text-center">
          <div className="w-14 h-14 bg-accent/15 text-accent rounded-full flex items-center justify-center text-2xl mx-auto mb-4">
            👥
          </div>
          <p className="font-sans text-gray-500 dark:text-gray-400 mb-4">
            You're not part of any group yet.
          </p>
          <Link
            to="/groups/new"
            className="inline-block bg-accent text-white px-5 py-2.5 rounded-lg font-sans font-medium hover:opacity-90"
          >
            Create your first group
          </Link>
        </div>
      )}

      {!loading && groups.length > 0 && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {groups.map((group) => (
            <Link
              key={group.id}
              to={`/groups/${group.id}`}
              className="group bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6 hover:shadow-md hover:-translate-y-0.5 transition-all"
            >
              <div className="w-10 h-10 bg-navy/5 dark:bg-white/10 text-navy dark:text-cream rounded-lg flex items-center justify-center text-lg mb-4">
                👥
              </div>
              <h2 className="font-serif text-xl font-bold text-navy dark:text-cream mb-1">
                {group.name}
              </h2>
              <p className="text-gray-500 dark:text-gray-400 font-sans text-sm">
                {group.members.length} {group.members.length === 1 ? 'member' : 'members'}
              </p>
              <span className="text-accent font-sans text-sm font-medium mt-4 inline-block opacity-0 group-hover:opacity-100 transition-opacity">
                Open group →
              </span>
            </Link>
          ))}

          <Link
            to="/groups/new"
            className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-600 p-6 text-gray-400 hover:border-accent hover:text-accent transition-colors"
          >
            <span className="text-2xl">+</span>
            <span className="font-sans text-sm font-medium">New group</span>
          </Link>
        </div>
      )}
    </div>
  )
}

export default Overview
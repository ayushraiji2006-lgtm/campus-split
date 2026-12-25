import { useState } from 'react'
import { collection, addDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'

function NewGroup() {
  const { currentUser } = useAuth()
  const navigate = useNavigate()
  const [groupName, setGroupName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleCreate = async () => {
    setError('')

    if (!groupName.trim()) {
      setError('Please enter a group name.')
      return
    }

    setLoading(true)

    try {
      const docRef = await addDoc(collection(db, 'groups'), {
        name: groupName,
        members: [currentUser.uid],
        createdBy: currentUser.uid,
        createdAt: new Date(),
      })
      navigate(`/groups/${docRef.id}`)
    } catch (err) {
      console.error(err)
      setError('Something went wrong. Please try again.')
    }

    setLoading(false)
  }

  return (
    <div className="p-10 max-w-lg">
      <p className="text-accent text-sm tracking-widest uppercase mb-2 font-sans">A Fresh Start</p>
      <h1 className="font-serif text-3xl font-bold text-navy dark:text-cream mb-2">Create a group</h1>
      <p className="text-gray-500 dark:text-gray-400 font-sans mb-6">
        Give your shared space a name. You can add members later.
      </p>

      {error && <p className="text-debit mb-4 font-sans">{error}</p>}

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <label className="block font-sans text-sm text-gray-600 dark:text-gray-300 mb-2">Group name</label>
        <input
          type="text"
          placeholder="e.g. Flat 7, The Hostel Gang"
          value={groupName}
          onChange={(e) => setGroupName(e.target.value)}
          className="w-full p-3 border rounded-lg font-sans dark:bg-gray-700 dark:text-white dark:border-gray-600"
        />

        <button
          onClick={handleCreate}
          disabled={loading}
          className="mt-6 bg-navy dark:bg-accent text-white p-3 rounded-lg font-sans font-medium hover:opacity-90 disabled:opacity-50"
        >
          {loading ? 'Creating...' : 'Create group'}
        </button>
      </div>
    </div>
  )
}

export default NewGroup
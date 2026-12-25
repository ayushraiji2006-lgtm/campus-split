import { useEffect, useRef, useState } from 'react'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore'

import { db } from '../firebase'
import { useAuth } from '../context/AuthContext'

import { splitAmount, canonicalShares } from '../utils/expenses'

function formatRupees(amountPaise) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(amountPaise / 100)
}

function formatTime(timestamp) {
  if (!timestamp?.toDate) return 'Just now'

  return timestamp.toDate().toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function GroupExpenses({ groupId, members }) {
  const { currentUser } = useAuth()

  const [expenses, setExpenses] = useState([])
  const [readReceipts, setReadReceipts] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [editingId, setEditingId] = useState(null)

  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [paidBy, setPaidBy] = useState('')
  const [participantIds, setParticipantIds] = useState([])
  const [participantsTouched, setParticipantsTouched] = useState(false)

  const markedAsRead = useRef(new Set())
  const feedRef = useRef(null)

  const selectedPaidBy = paidBy || members[0]?.uid || ''
  const selectedParticipants = participantsTouched
    ? participantIds
    : members.map((member) => member.uid)
  const expenseIds = expenses.map((expense) => expense.id).join('|')

  useEffect(() => {
    const expensesRef = collection(db, 'groups', groupId, 'expenses')
    const expensesQuery = query(expensesRef, orderBy('createdAt', 'asc'))

    const unsubscribe = onSnapshot(
      expensesQuery,
      (snapshot) => {
        setExpenses(
          snapshot.docs.map((expenseDoc) => ({
            id: expenseDoc.id,
            ...expenseDoc.data(),
          }))
        )
        setLoading(false)
        setError('')
      },
      (err) => {
        console.error('Could not load expenses:', err)
        setError('Could not load the group chat. Check your connection and try again.')
        setLoading(false)
      }
    )

    return unsubscribe
  }, [groupId])

  useEffect(() => {
    if (!expenseIds) return undefined

    const ids = expenseIds.split('|')
    const unsubscribeReceipts = ids.map((expenseId) => {
      const receiptsRef = collection(
        db,
        'groups',
        groupId,
        'expenses',
        expenseId,
        'readReceipts'
      )

      return onSnapshot(
        receiptsRef,
        (snapshot) => {
          setReadReceipts((current) => ({
            ...current,
            [expenseId]: snapshot.docs.map((receiptDoc) => ({
              id: receiptDoc.id,
              ...receiptDoc.data(),
            })),
          }))
        },
        (err) => {
          console.error('Could not load expense read receipts:', err)
        }
      )
    })

    return () => unsubscribeReceipts.forEach((unsubscribe) => unsubscribe())
  }, [groupId, expenseIds])

  useEffect(() => {
    if (!currentUser || !members.some((member) => member.uid === currentUser.uid)) {
      return
    }

    const currentMember = members.find(
      (member) => member.uid === currentUser.uid
    )

    for (const expense of expenses) {
      const readKey = groupId + ':' + expense.id

      if (markedAsRead.current.has(readKey)) continue
      markedAsRead.current.add(readKey)

      const receiptRef = doc(
        db,
        'groups',
        groupId,
        'expenses',
        expense.id,
        'readReceipts',
        currentUser.uid
      )

      setDoc(
        receiptRef,
        {
          uid: currentUser.uid,
          name: currentMember.name || 'Group member',
          seenAt: serverTimestamp(),
        },
        { merge: true }
      ).catch((err) => {
        markedAsRead.current.delete(readKey)
        console.error('Could not mark expense as seen:', err)
      })
    }
  }, [currentUser, expenses, groupId, members])

  useEffect(() => {
    const feed = feedRef.current
    if (feed) {
      feed.scrollTo({ top: feed.scrollHeight, behavior: 'smooth' })
    }
  }, [expenses.length])

  function resetForm() {
    setEditingId(null)
    setDescription('')
    setAmount('')
    setPaidBy('')
    setParticipantIds([])
    setParticipantsTouched(false)
    setError('')
  }

  function toggleParticipant(uid) {
    const nextIds = selectedParticipants.includes(uid)
      ? selectedParticipants.filter((currentId) => currentId !== uid)
      : [...selectedParticipants, uid]

    setParticipantsTouched(true)
    setParticipantIds(nextIds)
  }

  function beginEdit(expense) {
    setEditingId(expense.id)
    setDescription(expense.description)
    setAmount((expense.amountPaise / 100).toFixed(2))
    setPaidBy(expense.paidBy)
    setParticipantIds(expense.participantIds || [])
    setParticipantsTouched(true)
    setError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const cleanDescription = description.trim()
    const amountPaise = Math.round(Number(amount) * 100)
    const validMemberIds = new Set(members.map((member) => member.uid))
    const validParticipants = selectedParticipants.filter((uid) =>
      validMemberIds.has(uid)
    )

    if (!cleanDescription || cleanDescription.length > 200) {
      setError('Enter an expense description of 1–200 characters.')
      return
    }

    if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0 || amountPaise > 10000000000) {
      setError('Enter a valid amount up to INR 100,000,000 and greater than ₹0.00.')
      return
    }

    if (!validMemberIds.has(selectedPaidBy)) {
      setError('Choose a group member who paid.')
      return
    }

    if (validParticipants.length === 0) {
      setError('Choose at least one person to split this expense with.')
      return
    }

    const expenseData = {
      description: cleanDescription,
      amountPaise,
      paidBy: selectedPaidBy,
      participantIds: validParticipants,
      shares: splitAmount(amountPaise, validParticipants),
      updatedAt: serverTimestamp(),
    }

    setSaving(true)

    try {
      const expensesRef = collection(db, 'groups', groupId, 'expenses')

      if (editingId) {
        const existingExpense = expenses.find(
          (expense) => expense.id === editingId
        )

        if (!existingExpense || existingExpense.createdBy !== currentUser.uid) {
          setError('Only the person who added an expense can edit it.')
          return
        }

        await updateDoc(
          doc(db, 'groups', groupId, 'expenses', editingId),
          expenseData
        )
      } else {
        await addDoc(expensesRef, {
          ...expenseData,
          createdBy: currentUser.uid,
          createdAt: serverTimestamp(),
        })
      }

      resetForm()
    } catch (err) {
      console.error('Could not save expense:', err)
      setError('Could not post the expense. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(expense) {
    if (expense.createdBy !== currentUser.uid) {
      setError('Only the person who added an expense can delete it.')
      return
    }

    if (!window.confirm('Delete this expense from the group chat?')) return

    setError('')

    try {
      await deleteDoc(doc(db, 'groups', groupId, 'expenses', expense.id))

      if (editingId === expense.id) resetForm()
    } catch (err) {
      console.error('Could not delete expense:', err)
      setError('Could not delete the expense. Please try again.')
    }
  }

  function memberName(uid) {
    return members.find((member) => member.uid === uid)?.name ?? 'Former member'
  }

  function receiptNames(expenseId) {
    const receipts = readReceipts[expenseId] || []

    return receipts.map((receipt) =>
      receipt.uid === currentUser.uid ? 'you' : memberName(receipt.uid)
    )
  }

  return (
    <section className="mt-10 max-w-5xl">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-2 font-sans text-sm uppercase tracking-widest text-accent">
            Group activity
          </p>
          <h2 className="font-serif text-2xl font-bold text-navy dark:text-cream">
            Expense chat
          </h2>
        </div>
        <p className="font-sans text-sm text-gray-500 dark:text-gray-400">
          {expenses.length} {expenses.length === 1 ? 'expense' : 'expenses'}
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg bg-red-50 p-3 font-sans text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </p>
      )}

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-[#f4efe7] shadow-sm dark:border-gray-700 dark:bg-gray-900">
        <div className="flex items-center gap-3 border-b border-gray-200 bg-white px-5 py-4 dark:border-gray-700 dark:bg-gray-800">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/15 text-lg">
            💬
          </div>
          <div>
            <h3 className="font-serif font-bold text-navy dark:text-cream">
              Group expenses
            </h3>
            <p className="font-sans text-xs text-gray-500 dark:text-gray-400">
              New expenses and who has seen them
            </p>
          </div>
        </div>

        <div
          ref={feedRef}
          className="max-h-[560px] min-h-48 space-y-4 overflow-y-auto p-4 sm:p-6"
          aria-live="polite"
        >
          {loading && (
            <p className="py-10 text-center font-sans text-sm text-gray-500 dark:text-gray-400">
              Loading group activity…
            </p>
          )}

          {!loading && expenses.length === 0 && (
            <div className="py-10 text-center">
              <div className="mb-3 text-3xl">🧾</div>
              <p className="font-serif text-lg font-semibold text-navy dark:text-cream">
                No expenses yet
              </p>
              <p className="mt-1 font-sans text-sm text-gray-500 dark:text-gray-400">
                Add the first expense below to start the group activity.
              </p>
            </div>
          )}

          {expenses.map((expense) => {
            const mine = expense.createdBy === currentUser.uid
            const seenBy = receiptNames(expense.id)
            const shares = canonicalShares(expense, members) ?? []
            const participantIds = Array.isArray(expense.participantIds)
              ? expense.participantIds
              : []

            return (
              <article
                key={expense.id}
                className={'flex ' + (mine ? 'justify-end' : 'justify-start')}
              >
                <div
                  className={
                    'w-full max-w-[92%] rounded-2xl p-4 shadow-sm sm:max-w-[78%] ' +
                    (mine
                      ? 'rounded-br-sm bg-[#f7dfcc] dark:bg-[#513b35]'
                      : 'rounded-bl-sm bg-white dark:bg-gray-800')
                  }
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                    <p className="font-sans text-sm font-semibold text-navy dark:text-cream">
                      {mine ? 'You' : memberName(expense.createdBy)}
                      <span className="font-normal text-gray-500 dark:text-gray-400">
                        {' '}added an expense
                      </span>
                    </p>
                    <time className="font-sans text-xs text-gray-400">
                      {formatTime(expense.createdAt)}
                    </time>
                  </div>

                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h4 className="font-serif text-lg font-bold text-navy dark:text-cream">
                        {expense.description}
                      </h4>
                      <p className="mt-1 font-sans text-sm text-gray-600 dark:text-gray-300">
                        Paid by {memberName(expense.paidBy)}
                      </p>
                    </div>
                    <p className="rounded-xl bg-white/70 px-3 py-2 font-sans font-bold text-navy dark:bg-black/20 dark:text-cream">
                      {formatRupees(expense.amountPaise)}
                    </p>
                  </div>

                  <div className="mt-3 border-t border-navy/10 pt-3 dark:border-white/10">
                    <p className="font-sans text-xs font-medium text-gray-600 dark:text-gray-300">
                      Split between {participantIds.length}{' '}
                      {participantIds.length === 1 ? 'person' : 'people'}
                    </p>
                    {shares.length > 0 && (
                      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-sans text-xs text-gray-500 dark:text-gray-400">
                        {shares.map((share) => (
                          <li key={share.uid}>
                            {memberName(share.uid)}: {formatRupees(share.amountPaise)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {expense.createdBy === currentUser.uid && (
                    <div className="mt-3 flex gap-4">
                      <button
                        type="button"
                        onClick={() => beginEdit(expense)}
                        className="font-sans text-xs font-semibold text-navy underline dark:text-cream"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(expense)}
                        className="font-sans text-xs font-semibold text-debit underline"
                      >
                        Delete
                      </button>
                    </div>
                  )}

                  <div className="mt-3 border-t border-navy/10 pt-2 dark:border-white/10">
                    {seenBy.length > 0 ? (
                      <p className="font-sans text-xs text-gray-500 dark:text-gray-400">
                        <span aria-hidden="true">✓✓ </span>
                        Seen by {seenBy.join(', ')}
                      </p>
                    ) : (
                      <p className="font-sans text-xs text-gray-400">
                        Not seen yet
                      </p>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 border-t border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800 sm:p-6"
        >
          <div>
            <p className="font-serif text-lg font-bold text-navy dark:text-cream">
              {editingId ? 'Edit expense' : 'Add to the conversation'}
            </p>
            <p className="mt-1 font-sans text-xs text-gray-500 dark:text-gray-400">
              Posting an expense shares it with everyone in this group.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="font-sans text-sm text-navy dark:text-cream">
              Description
              <input
                className="mt-2 w-full rounded-xl border border-gray-300 bg-gray-50 px-3 py-2.5 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                placeholder="Groceries, cab, snacks…"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={100}
                required
              />
            </label>

            <label className="font-sans text-sm text-navy dark:text-cream">
              Amount (₹)
              <input
                className="mt-2 w-full rounded-xl border border-gray-300 bg-gray-50 px-3 py-2.5 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="250.00"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                required
              />
            </label>

            <label className="font-sans text-sm text-navy dark:text-cream">
              Paid by
              <select
                className="mt-2 w-full rounded-xl border border-gray-300 bg-gray-50 px-3 py-2.5 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                value={selectedPaidBy}
                onChange={(event) => setPaidBy(event.target.value)}
                required
              >
                {members.map((member) => (
                  <option key={member.uid} value={member.uid}>
                    {member.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <fieldset>
            <legend className="mb-2 font-sans text-sm font-medium text-navy dark:text-cream">
              Split equally between
            </legend>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {members.map((member) => (
                <label
                  key={member.uid}
                  className="flex items-center gap-2 font-sans text-sm text-gray-700 dark:text-gray-300"
                >
                  <input
                    type="checkbox"
                    checked={selectedParticipants.includes(member.uid)}
                    onChange={() => toggleParticipant(member.uid)}
                  />
                  {member.name}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving || members.length === 0}
              className="rounded-xl bg-accent px-5 py-2.5 font-sans font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              {saving ? 'Posting…' : editingId ? 'Save changes' : 'Post expense'}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-gray-300 px-5 py-2.5 font-sans text-gray-700 dark:border-gray-600 dark:text-gray-200"
              >
                Cancel edit
              </button>
            )}
          </div>
        </form>
      </div>
    </section>
  )
}

export default GroupExpenses
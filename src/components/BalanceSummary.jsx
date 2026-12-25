import { useEffect, useState } from 'react'
import {
  collection,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore'

import { db } from '../firebase'
import { useAuth } from '../context/AuthContext'

function formatRupees(amountPaise) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(amountPaise / 100)
}

import { calculateBalances } from '../utils/expenses'

function BalanceSummary({ groupId, members }) {
  const { currentUser } = useAuth()
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const expensesRef = collection(db, 'groups', groupId, 'expenses')
    const expensesQuery = query(expensesRef, orderBy('createdAt', 'desc'))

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
        console.error('Could not load expenses for balances:', err)
        setError('Could not load expense data for the balances.')
        setLoading(false)
      }
    )

    return unsubscribe
  }, [groupId])

  function memberName(uid) {
    return members.find((member) => member.uid === uid)?.name
      ?? `Member ${uid.slice(0, 6)}`
  }

  const { balances, settlements, incompleteExpenses } =
    calculateBalances(expenses, members)

  const myBalance = currentUser
    ? balances.get(currentUser.uid) ?? 0
    : 0

  return (
    <section className="mt-10 max-w-5xl">
      <div className="mb-5">
        <p className="mb-2 font-sans text-sm uppercase tracking-widest text-accent">
          Settle up
        </p>
        <h2 className="font-serif text-2xl font-bold text-navy dark:text-cream">
          Balances
        </h2>
        <p className="mt-2 font-sans text-sm text-gray-500 dark:text-gray-400">
          Payments below are suggestions based on the recorded expenses.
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

      {loading ? (
        <p className="font-sans text-gray-500 dark:text-gray-400">
          Calculating balances…
        </p>
      ) : (
        <>
          <div className="mb-5 rounded-xl bg-white p-5 shadow-sm dark:bg-gray-800">
            <h3 className="font-sans text-sm font-medium text-gray-500 dark:text-gray-400">
              {incompleteExpenses ? 'Your verified-expense balance (partial)' : 'Your net balance'}
            </h3>

            {myBalance > 0 ? (
              <p className="mt-2 font-serif text-2xl font-bold text-credit">
                You are owed {formatRupees(myBalance)}
              </p>
            ) : myBalance < 0 ? (
              <p className="mt-2 font-serif text-2xl font-bold text-debit">
                You owe {formatRupees(-myBalance)}
              </p>
            ) : (
              <p className="mt-2 font-serif text-2xl font-bold text-navy dark:text-cream">
                {incompleteExpenses ? 'Balance cannot be confirmed' : 'You are settled up'}
              </p>
            )}
          </div>

          {incompleteExpenses > 0 && (
            <p className="mb-4 rounded-lg bg-amber-50 p-3 font-sans text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              {incompleteExpenses} expense record
              {incompleteExpenses === 1 ? ' has' : 's have'} missing or
              inconsistent split data. Review those expenses before settling.
            </p>
          )}

          {incompleteExpenses > 0 ? (
            <p className="font-sans text-amber-700 dark:text-amber-200">Settlement suggestions are paused until invalid expenses are corrected.</p>
          ) : settlements.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center font-sans text-gray-500 dark:border-gray-600 dark:text-gray-400">
              {expenses.length === 0
                ? 'Add an expense to start calculating balances.'
                : 'Everyone is settled up.'}
            </div>
          ) : (
            <div className="space-y-3">
              {settlements.map((settlement, index) => (
                <div
                  key={`${settlement.from}-${settlement.to}-${index}`}
                  className="rounded-xl bg-white p-5 shadow-sm dark:bg-gray-800"
                >
                  <p className="font-sans text-navy dark:text-cream">
                    <span className="font-semibold">
                      {memberName(settlement.from)}
                    </span>{' '}
                    pays{' '}
                    <span className="font-semibold">
                      {formatRupees(settlement.amountPaise)}
                    </span>{' '}
                    to{' '}
                    <span className="font-semibold">
                      {memberName(settlement.to)}
                    </span>
                  </p>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  )
}

export default BalanceSummary
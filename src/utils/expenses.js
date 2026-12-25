export function splitAmount(amountPaise, participantIds) {
  const baseShare = Math.floor(amountPaise / participantIds.length)
  const extraPaise = amountPaise % participantIds.length

  return participantIds.map((uid, index) => ({
    uid,
    amountPaise: baseShare + (index < extraPaise ? 1 : 0),
  }))
}

export function canonicalShares(expense, members) {
  const ids = expense.participantIds
  const known = new Set(members.map((member) => member.uid))
  if (!Number.isSafeInteger(expense.amountPaise) || expense.amountPaise <= 0 ||
      expense.amountPaise > 10000000000 || !known.has(expense.paidBy) ||
      !Array.isArray(ids) || !ids.length || new Set(ids).size !== ids.length ||
      !ids.every((id) => known.has(id))) return null
  const expected = splitAmount(expense.amountPaise, ids)
  if (!Array.isArray(expense.shares) || expense.shares.length !== expected.length ||
      !expected.every((share, index) => expense.shares[index]?.uid === share.uid &&
        expense.shares[index]?.amountPaise === share.amountPaise)) return null
  return expected
}

export function calculateBalances(expenses, members) {
  const balances = new Map(
    members.map((member) => [member.uid, 0])
  )
  let incompleteExpenses = 0

  for (const expense of expenses) {
    const shares = canonicalShares(expense, members)
    if (!shares) {
      incompleteExpenses += 1
      continue
    }

    // The payer should receive the full amount they paid.
    balances.set(
      expense.paidBy,
      balances.get(expense.paidBy) + expense.amountPaise
    )

    // Each participant owes their recorded share.
    for (const share of shares) {
      if (!balances.has(share.uid)) {
        balances.set(share.uid, 0)
      }

      balances.set(
        share.uid,
        balances.get(share.uid) - share.amountPaise
      )
    }

  }

  const debtors = []
  const creditors = []

  for (const [uid, balancePaise] of balances) {
    if (balancePaise < 0) {
      debtors.push({ uid, remainingPaise: -balancePaise })
    } else if (balancePaise > 0) {
      creditors.push({ uid, remainingPaise: balancePaise })
    }
  }

  debtors.sort((a, b) => b.remainingPaise - a.remainingPaise)
  creditors.sort((a, b) => b.remainingPaise - a.remainingPaise)

  const settlements = []
  let debtorIndex = 0
  let creditorIndex = 0

  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const debtor = debtors[debtorIndex]
    const creditor = creditors[creditorIndex]
    const amountPaise = Math.min(
      debtor.remainingPaise,
      creditor.remainingPaise
    )

    if (amountPaise > 0) {
      settlements.push({
        from: debtor.uid,
        to: creditor.uid,
        amountPaise,
      })
    }

    debtor.remainingPaise -= amountPaise
    creditor.remainingPaise -= amountPaise

    if (debtor.remainingPaise === 0) debtorIndex += 1
    if (creditor.remainingPaise === 0) creditorIndex += 1
  }

  return {
    balances,
    settlements: incompleteExpenses ? [] : settlements,
    incompleteExpenses,
  }
}

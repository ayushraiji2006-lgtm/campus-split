import test from 'node:test'
import assert from 'node:assert/strict'
import { splitAmount, canonicalShares, calculateBalances } from '../src/utils/expenses.js'

const members = ['a','b','c'].map(uid => ({ uid }))
const expense = (amountPaise, paidBy, participantIds) =>
  ({ amountPaise, paidBy, participantIds, shares: splitAmount(amountPaise, participantIds) })

test('equal split distributes every paise', () => {
  assert.deepEqual(splitAmount(10000, ['a','b','c']).map(s => s.amountPaise), [3334,3333,3333])
})
test('settlement suggestions conserve money', () => {
  const r = calculateBalances([expense(10000,'a',['a','b','c'])], members)
  assert.deepEqual([...r.balances.values()], [6666,-3333,-3333])
  assert.equal(r.settlements.reduce((n,s) => n+s.amountPaise,0),6666)
})
test('payer may be outside participants but inside group', () => {
  const r = calculateBalances([expense(300,'a',['b','c'])], members)
  assert.deepEqual([...r.balances.values()], [300,-150,-150])
})
test('reject duplicate and unknown participants', () => {
  assert.equal(canonicalShares(expense(100,'a',['b','b']),members),null)
  assert.equal(canonicalShares(expense(100,'a',['unknown']),members),null)
})
test('reject tampered shares and suppress settlement suggestions', () => {
  const x = expense(100,'a',['b','c']); x.shares[0].amountPaise = 1
  const r = calculateBalances([expense(300,'a',['b','c']),x],members)
  assert.equal(r.incompleteExpenses,1)
  assert.deepEqual(r.settlements,[])
})
test('reject nonpositive or fractional money', () => {
  assert.equal(canonicalShares(expense(0,'a',['b']),members),null)
  assert.equal(canonicalShares(expense(1.5,'a',['b']),members),null)
})

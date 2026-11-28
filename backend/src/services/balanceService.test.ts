import assert from 'node:assert/strict';
import test from 'node:test';
import { computeBalances } from './balanceService';

test('computes member nets and the smallest transfers after completed settlements', () => {
  const result = computeBalances(
    [
      { memberId: 'a', name: 'Asha' },
      { memberId: 'b', name: 'Bharat' },
      { memberId: 'c', name: 'Charu' },
    ],
    [{
      paidBy: 'a',
      amount: 120,
      splits: [
        { memberId: 'a', amount: 40 },
        { memberId: 'b', amount: 40 },
        { memberId: 'c', amount: 40 },
      ],
    }],
    [{ fromMemberId: 'b', toMemberId: 'a', amount: 25 }],
  );

  assert.deepEqual(result.members.map(({ netBalance }) => netBalance), [55, -15, -40]);
  assert.deepEqual(result.suggestions, [
    { fromMemberId: 'b', from: 'Bharat', toMemberId: 'a', to: 'Asha', amount: 15 },
    { fromMemberId: 'c', from: 'Charu', toMemberId: 'a', to: 'Asha', amount: 40 },
  ]);
});

test('keeps paise exact when multiple split amounts are accumulated', () => {
  const result = computeBalances(
    [{ memberId: 'a', name: 'Asha' }, { memberId: 'b', name: 'Bharat' }],
    [{
      paidBy: 'a',
      amount: 0.1,
      splits: [{ memberId: 'a', amount: 0.03 }, { memberId: 'b', amount: 0.07 }],
    }],
    [],
  );

  assert.deepEqual(result.members.map(({ netBalance }) => netBalance), [0.07, -0.07]);
  assert.equal(result.suggestions[0].amount, 0.07);
});

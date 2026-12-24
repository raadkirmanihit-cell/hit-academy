// node --test test/  (npm test)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isAcademyPayment } from '../api/stripe-webhook.js'

test('a coaching payment from the main website is ignored', () => {
  assert.equal(isAcademyPayment({ id: 'cs_1', mode: 'payment', payment_status: 'paid', client_reference_id: null, metadata: { booking_id: 'b1', kind: 'personal', slot: 'fri-0730' } }), false)
})

test('a payment with no student is ignored', () => {
  assert.equal(isAcademyPayment({ id: 'cs_2', mode: 'payment', payment_status: 'paid', metadata: {} }), false)
})

test('an academy course purchase still counts', () => {
  assert.equal(isAcademyPayment({ id: 'cs_3', mode: 'payment', payment_status: 'paid', client_reference_id: 'user-uuid', metadata: { product_id: 'bundle' } }), true)
  assert.equal(isAcademyPayment({ id: 'cs_4', mode: 'payment', payment_status: 'paid', metadata: { user_id: 'user-uuid', product_id: 'team' } }), true)
})

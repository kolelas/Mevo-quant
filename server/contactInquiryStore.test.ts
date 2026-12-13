import test from 'node:test';
import assert from 'node:assert/strict';
import { InMemoryContactInquiryStore, type ContactInquiry } from './contactInquiryStore';

const inquiry: ContactInquiry = {
  referenceId: 'MQ-TEST-001',
  fullName: 'Test User',
  email: 'test@example.com',
  organization: 'Example',
  topic: 'General',
  message: 'A test enquiry',
  createdAt: '2026-12-13T10:00:00.000Z',
};

test('contact inquiry store persists and returns an isolated record', async () => {
  const store = new InMemoryContactInquiryStore();
  await store.create(inquiry);
  const result = await store.get(inquiry.referenceId);
  assert.deepEqual(result, inquiry);
  result!.message = 'mutated';
  assert.equal((await store.get(inquiry.referenceId))!.message, inquiry.message);
});

test('contact inquiry store rejects duplicate references rather than overwriting', async () => {
  const store = new InMemoryContactInquiryStore();
  await store.create(inquiry);
  await assert.rejects(() => store.create(inquiry), /already exists/);
});

test('contact inquiry store lists stored enquiries', async () => {
  const store = new InMemoryContactInquiryStore();
  await store.create(inquiry);
  assert.deepEqual(await store.list(), [inquiry]);
});

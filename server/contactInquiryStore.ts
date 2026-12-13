import type { Firestore } from 'firebase-admin/firestore';

export interface ContactInquiry {
  referenceId: string;
  fullName: string;
  email: string;
  organization: string;
  topic: string;
  message: string;
  createdAt: string;
}

export interface ContactInquiryStore {
  create(inquiry: ContactInquiry): Promise<void>;
}

export class FirestoreContactInquiryStore implements ContactInquiryStore {
  constructor(private readonly firestore: Firestore) {}

  async create(inquiry: ContactInquiry): Promise<void> {
    await this.firestore
      .collection('mevoContactInquiries')
      .doc(inquiry.referenceId)
      .create(inquiry);
  }
}

/** Test adapter only. Production wiring always uses FirestoreContactInquiryStore. */
export class InMemoryContactInquiryStore implements ContactInquiryStore {
  private readonly records = new Map<string, ContactInquiry>();

  async create(inquiry: ContactInquiry): Promise<void> {
    if (this.records.has(inquiry.referenceId)) {
      throw new Error('Contact inquiry reference already exists.');
    }
    this.records.set(inquiry.referenceId, structuredClone(inquiry));
  }

  async get(referenceId: string): Promise<ContactInquiry | null> {
    const record = this.records.get(referenceId);
    return record ? structuredClone(record) : null;
  }

  async list(): Promise<ContactInquiry[]> {
    return [...this.records.values()].map((record) => structuredClone(record));
  }
}

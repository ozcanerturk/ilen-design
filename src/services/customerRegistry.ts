import { collection, getDocs } from 'firebase/firestore/lite';
import { db } from './firebaseDb';

export interface CustomerRegistryEntry {
  id: string;
  customerName: string;
  phoneSuffix: string;
  phoneFull?: string;
  email?: string;
  productId?: string;
  productName?: string;
  orderDate?: string;
  notes?: string;
  createdAt?: string;
}

type FirestoreRecord = Record<string, unknown>;

const readString = (value: unknown): string => (typeof value === 'string' ? value : '');

export const normalizeCustomerRegistryEntry = (
  id: string,
  data: FirestoreRecord | null | undefined,
): CustomerRegistryEntry | null => {
  if (!data || typeof data !== 'object') return null;
  const customerName = readString(data.customerName).trim();
  const phoneSuffixRaw = readString(data.phoneSuffix).replace(/\D/g, '').slice(-4);
  if (!customerName) return null;
  return {
    id,
    customerName,
    phoneSuffix: phoneSuffixRaw,
    phoneFull: readString(data.phoneFull).trim() || undefined,
    email: readString(data.email).trim().toLowerCase() || undefined,
    productId: readString(data.productId).trim() || undefined,
    productName: readString(data.productName).trim() || undefined,
    orderDate: readString(data.orderDate).trim() || undefined,
    notes: readString(data.notes).trim() || undefined,
    createdAt: readString(data.createdAt).trim() || undefined,
  };
};

export const loadCustomerRegistry = async (): Promise<CustomerRegistryEntry[]> => {
  const snapshot = await getDocs(collection(db, 'customerRegistry'));
  const entries: CustomerRegistryEntry[] = [];
  snapshot.forEach((docSnap) => {
    const entry = normalizeCustomerRegistryEntry(docSnap.id, docSnap.data() as FirestoreRecord);
    if (entry) entries.push(entry);
  });
  return entries.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
};

export const findRegistryMatch = (
  entries: CustomerRegistryEntry[],
  hints: { phoneSuffix?: string; email?: string; nameContains?: string },
): CustomerRegistryEntry | null => {
  const phoneSuffix = hints.phoneSuffix?.replace(/\D/g, '') || '';
  const email = hints.email?.toLowerCase() || '';
  const nameLower = hints.nameContains?.toLocaleLowerCase('tr-TR') || '';

  return (
    entries.find((entry) => {
      if (phoneSuffix && entry.phoneSuffix && entry.phoneSuffix === phoneSuffix) return true;
      if (email && entry.email && entry.email === email) return true;
      if (
        nameLower &&
        entry.customerName &&
        entry.customerName.toLocaleLowerCase('tr-TR').includes(nameLower)
      ) {
        return true;
      }
      return false;
    }) || null
  );
};

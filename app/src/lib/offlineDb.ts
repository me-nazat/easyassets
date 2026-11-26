import { openDB, type IDBPDatabase } from "idb";

export interface OfflineTransactionDraft {
  id?: number;
  type: "expense" | "earning" | "transfer";
  amount: number;
  currency: string;
  category: string;
  description: string;
  date: string;
  createdAt: string;
}

const DB_NAME = "easyassets-offline-v1";
const STORE_NAME = "pending_transactions";

async function getOfflineDb(): Promise<IDBPDatabase> {
  return openDB(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id", autoIncrement: true });
      }
    },
  });
}

export async function queueOfflineTransaction(draft: Omit<OfflineTransactionDraft, "id" | "createdAt">) {
  const db = await getOfflineDb();
  await db.add(STORE_NAME, {
    ...draft,
    createdAt: new Date().toISOString(),
  });
}

export async function listOfflineTransactions(): Promise<OfflineTransactionDraft[]> {
  const db = await getOfflineDb();
  return db.getAll(STORE_NAME);
}

export async function clearOfflineTransaction(id: number): Promise<void> {
  const db = await getOfflineDb();
  await db.delete(STORE_NAME, id);
}

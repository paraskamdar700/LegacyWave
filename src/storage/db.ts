import { openDB, type DBSchema } from 'idb';
import type { FamilyTreeData } from '../types/family';

interface KinfolkDB extends DBSchema {
  trees: {
    key: string;
    value: FamilyTreeData;
  };
}

const DB_NAME = 'kinfolk-family-tree';
const DB_VERSION = 1;
const STORE_NAME = 'trees';
const CURRENT_KEY = 'current';

async function getDb() {
  return openDB<KinfolkDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    },
  });
}

export async function loadTreeFromDb(): Promise<FamilyTreeData | null> {
  const db = await getDb();
  const data = await db.get(STORE_NAME, CURRENT_KEY);
  return data ?? null;
}

export async function saveTreeToDb(tree: FamilyTreeData): Promise<void> {
  const db = await getDb();
  await db.put(
    STORE_NAME,
    {
      ...tree,
      updatedAt: new Date().toISOString(),
    },
    CURRENT_KEY
  );
}

export async function clearTreeDb(): Promise<void> {
  const db = await getDb();
  await db.delete(STORE_NAME, CURRENT_KEY);
}

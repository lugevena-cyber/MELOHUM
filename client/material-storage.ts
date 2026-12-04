const stores = ['materials','audio'] as const;
export const guestMaterialDatabase = 'meld.materials.v1';

export function openMaterialDatabase(name: string, onBlocked?: () => void): Promise<IDBDatabase> {
  return new Promise((resolve,reject)=>{
    if (!globalThis.indexedDB) {
      reject(new Error('当前浏览器不支持本机素材存储'));
      return;
    }
    const request = indexedDB.open(name,1);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const store of stores) {
        if (!db.objectStoreNames.contains(store)) db.createObjectStore(store,{keyPath:'id'});
      }
    };
    request.onerror = () => reject(request.error ?? new Error('素材库无法打开'));
    request.onblocked = () => onBlocked?.();
    request.onsuccess = () => resolve(request.result);
  });
}

export async function readGuestMaterialSnapshot() {
  const db = await openMaterialDatabase(guestMaterialDatabase);
  try {
    return await new Promise<{materials:unknown[]; audio:unknown[]}>((resolve,reject)=>{
      const tx = db.transaction([...stores],'readonly');
      const materials = tx.objectStore('materials').getAll();
      const audio = tx.objectStore('audio').getAll();
      tx.oncomplete = () => resolve({materials:materials.result,audio:audio.result});
      tx.onabort = () => reject(tx.error ?? new Error('访客素材读取已中断'));
    });
  } finally {
    db.close();
  }
}

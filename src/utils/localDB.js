/**
 * localDB.js - Robuste lokale Speicherung für VibeCoding mittels IndexedDB
 * Speichert generierte Bilder und Chatverläufe dauerhaft im Browser,
 * sodass sie auch nach dem Neuladen der Seite erhalten bleiben.
 */

const DB_NAME = 'VibeCoding_Storage_v1';
const DB_VERSION = 1;
const STORE_CHATS = 'chats';
const STORE_IMAGES = 'images';

let dbPromise = null;

function getDB() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB wird von diesem Browser nicht unterstützt.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      if (!db.objectStoreNames.contains(STORE_CHATS)) {
        db.createObjectStore(STORE_CHATS, { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains(STORE_IMAGES)) {
        const imgStore = db.createObjectStore(STORE_IMAGES, { keyPath: 'id' });
        imgStore.createIndex('order', 'order', { unique: false });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      console.error('[localDB] Fehler beim Öffnen der IndexedDB:', request.error);
      reject(request.error);
    };
  });

  return dbPromise;
}

// ----------------------------------------------------
// CHAT SPEICHERUNG
// ----------------------------------------------------

const CHAT_STORAGE_KEY = 'vibe_chat_cache';

/**
 * Speichert die aktuelle Chat-Nachrichtenliste lokal.
 * @param {Array} messages 
 */
export async function saveChatMessages(messages) {
  if (!Array.isArray(messages)) return;

  // 1. Schneller Fallback / Cache im LocalStorage (für sofortiges Rendern)
  try {
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages));
  } catch (err) {
    // LocalStorage quota warning ignorieren, IndexedDB übernimmt
  }

  // 2. Persistente Speicherung in IndexedDB
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_CHATS, 'readwrite');
      const store = tx.objectStore(STORE_CHATS);
      const req = store.put({
        id: 'main_chat',
        messages: messages.map(m => ({
          role: m.role,
          content: m.content,
          timestamp: m.timestamp || new Date().toLocaleTimeString()
        })),
        updatedAt: Date.now()
      });
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[localDB] Konnte Chat nicht in IndexedDB speichern:', err);
  }
}

/**
 * Lädt die lokal gespeicherten Chat-Nachrichten.
 * @returns {Promise<Array|null>}
 */
export async function loadChatMessages() {
  // Versuche zuerst aus IndexedDB zu lesen
  try {
    const db = await getDB();
    const result = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_CHATS, 'readonly');
      const store = tx.objectStore(STORE_CHATS);
      const req = store.get('main_chat');
      req.onsuccess = () => resolve(req.result ? req.result.messages : null);
      req.onerror = () => reject(req.error);
    });

    if (Array.isArray(result) && result.length > 0) {
      return result;
    }
  } catch (err) {
    console.warn('[localDB] Konnte Chat nicht aus IndexedDB laden, prüfe LocalStorage:', err);
  }

  // Fallback auf LocalStorage Cache
  try {
    const cached = localStorage.getItem(CHAT_STORAGE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    // ignorieren
  }

  return null;
}

/**
 * Löscht den lokal gespeicherten Chatverlauf.
 */
export async function clearChatMessages() {
  try {
    localStorage.removeItem(CHAT_STORAGE_KEY);
  } catch {}

  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_CHATS, 'readwrite');
      const store = tx.objectStore(STORE_CHATS);
      const req = store.delete('main_chat');
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[localDB] Konnte Chat nicht löschen:', err);
  }
}

// ----------------------------------------------------
// BILDER SPEICHERUNG (GENERATED IMAGES)
// ----------------------------------------------------

/**
 * Speichert die gesamte Bilder-Historie in IndexedDB.
 * Behält bis zu 100 Bilder lokal vor.
 * @param {Array} imageList 
 */
export async function saveGeneratedImages(imageList) {
  if (!Array.isArray(imageList)) return;

  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_IMAGES, 'readwrite');
      const store = tx.objectStore(STORE_IMAGES);

      // Leere vorherigen Store und speichere mit korrekter Reihenfolge
      const clearReq = store.clear();
      clearReq.onsuccess = () => {
        // Bis zu maximal 80 jüngste Bilder speichern um Speicherbedarf im Rahmen zu halten
        const toSave = imageList.slice(0, 80);
        let pending = toSave.length;
        if (pending === 0) {
          resolve(true);
          return;
        }

        toSave.forEach((img, idx) => {
          const item = {
            id: img.id || (Date.now() + idx),
            order: idx,
            dataUrl: img.dataUrl,
            prompt: img.prompt || '',
            fullPrompt: img.fullPrompt || '',
            model: img.model || '',
            ratio: img.ratio || '',
            size: img.size || '',
            timestamp: img.timestamp || new Date().toLocaleTimeString(),
            savedAt: Date.now()
          };

          const addReq = store.put(item);
          addReq.onsuccess = () => {
            pending--;
            if (pending === 0) resolve(true);
          };
          addReq.onerror = () => {
            pending--;
            if (pending === 0) resolve(true);
          };
        });
      };
      clearReq.onerror = () => reject(clearReq.error);
    });
  } catch (err) {
    console.error('[localDB] Fehler beim Speichern der Bilder in IndexedDB:', err);
  }
}

/**
 * Lädt alle gespeicherten Bilder aus IndexedDB in der richtigen Reihenfolge.
 * @returns {Promise<Array>}
 */
export async function loadGeneratedImages() {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_IMAGES, 'readonly');
      const store = tx.objectStore(STORE_IMAGES);
      const req = store.getAll();

      req.onsuccess = () => {
        const results = req.result || [];
        // Nach Order oder ID sortieren (jüngste oben)
        results.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        resolve(results);
      };
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[localDB] Konnte Bilder nicht aus IndexedDB laden:', err);
    return [];
  }
}

/**
 * Entfernt ein einzelnes Bild aus der lokalen Datenbank.
 * @param {string|number} id 
 */
export async function deleteGeneratedImage(id) {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_IMAGES, 'readwrite');
      const store = tx.objectStore(STORE_IMAGES);
      const req = store.delete(id);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[localDB] Konnte Bild nicht löschen:', err);
  }
}

/**
 * Löscht alle lokal gespeicherten Bilder.
 */
export async function clearAllGeneratedImages() {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_IMAGES, 'readwrite');
      const store = tx.objectStore(STORE_IMAGES);
      const req = store.clear();
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[localDB] Konnte Bilder nicht leeren:', err);
  }
}

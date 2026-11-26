/**
 * localDB.js - Robuste lokale Speicherung für Byokspace mittels IndexedDB
 * Speichert generierte Bilder und Chatverläufe dauerhaft im Browser,
 * sodass sie auch nach dem Neuladen der Seite erhalten bleiben.
 */
import { t as i18nT } from '../i18n/index.js';

const DB_NAME = 'Byokspace_Storage_v1';
const LEGACY_DB_NAME = 'VibeCoding_Storage_v1';
const DB_VERSION = 2;
const STORE_CHATS = 'chats';
const STORE_IMAGES = 'images';
const STORE_HANDLES = 'handles';

let dbPromise = null;

function getDB() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error(i18nT('services.localDB.indexedDbUnsupported')));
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

      if (!db.objectStoreNames.contains(STORE_HANDLES)) {
        db.createObjectStore(STORE_HANDLES, { keyPath: 'key' });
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

/**
 * Persists the project DirectoryHandle in IndexedDB.
 */
export async function saveStoredDirectoryHandle(handle) {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_HANDLES, 'readwrite');
      const store = tx.objectStore(STORE_HANDLES);
      const req = store.put({ key: 'last_root_handle', handle });
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[localDB] Konnte DirectoryHandle nicht speichern:', err);
  }
}

/**
 * Retrieves the stored DirectoryHandle from IndexedDB.
 */
export async function getStoredDirectoryHandle() {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_HANDLES, 'readonly');
      const store = tx.objectStore(STORE_HANDLES);
      const req = store.get('last_root_handle');
      req.onsuccess = () => resolve(req.result?.handle || null);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[localDB] Konnte DirectoryHandle nicht abrufen:', err);
    return null;
  }
}

/**
 * Removes the stored DirectoryHandle from IndexedDB.
 */
export async function clearStoredDirectoryHandle() {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_HANDLES, 'readwrite');
      const store = tx.objectStore(STORE_HANDLES);
      const req = store.delete('last_root_handle');
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[localDB] Konnte DirectoryHandle nicht löschen:', err);
  }
}

/**
 * Persists an array of workspace project handles in IndexedDB.
 * @param {Array<{id: string, name: string, handle: FileSystemDirectoryHandle}>} projectsList
 */
export async function saveStoredProjects(projectsList) {
  try {
    const db = await getDB();
    const cleanList = (projectsList || []).map(p => ({
      id: p.id,
      name: p.name,
      handle: p.handle
    }));
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_HANDLES, 'readwrite');
      const store = tx.objectStore(STORE_HANDLES);
      const req = store.put({ key: 'projects_list', projects: cleanList });
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[localDB] Konnte Projects-List nicht speichern:', err);
  }
}

/**
 * Retrieves the stored workspace project handles from IndexedDB.
 * @returns {Promise<Array<{id: string, name: string, handle: FileSystemDirectoryHandle}>|null>}
 */
export async function getStoredProjects() {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_HANDLES, 'readonly');
      const store = tx.objectStore(STORE_HANDLES);
      const req = store.get('projects_list');
      req.onsuccess = () => resolve(req.result?.projects || null);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[localDB] Konnte Projects-List nicht abrufen:', err);
    return null;
  }
}

/**
 * Removes the stored workspace project handles from IndexedDB.
 */
export async function clearStoredProjects() {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_HANDLES, 'readwrite');
      const store = tx.objectStore(STORE_HANDLES);
      const req = store.delete('projects_list');
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[localDB] Konnte Projects-List nicht löschen:', err);
  }
}

// ----------------------------------------------------
// MULTI-CHAT SPEICHERUNG (IndexedDB + LocalStorage)
// ----------------------------------------------------

const CHATS_STORE_KEY = 'vibe_chat_sessions_v1';
const ACTIVE_CHAT_KEY = 'vibe_active_chat_id';

/**
 * Lädt alle Chat-Sessions aus IndexedDB (oder Fallback auf LocalStorage / Migration).
 * @returns {Promise<{ sessions: Array, activeChatId: string }>}
 */
export async function loadAllChatSessions() {
  let sessions = null;

  // 1. Aus IndexedDB abrufen
  try {
    const db = await getDB();
    sessions = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_CHATS, 'readonly');
      const store = tx.objectStore(STORE_CHATS);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[localDB] Fehler beim Laden aller Chats aus IndexedDB:', err);
  }

  // 2. Fallback auf LocalStorage (nur wenn valide Sessions vorhanden sind)
  if (!Array.isArray(sessions) || sessions.length === 0) {
    try {
      const cached = localStorage.getItem(CHATS_STORE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Sicherstellen, dass Session-Objekte immer mindestens ein leeres messages-Array haben
          sessions = parsed.map(s => ({
            ...s,
            messages: Array.isArray(s.messages) ? s.messages : []
          }));
        }
      }
    } catch (e) {}
  }

  // 3. Migration alter Single-Chat Daten falls vorhanden
  if (!sessions || sessions.length === 0) {
    try {
      const oldSingle = await loadChatMessages();
      if (Array.isArray(oldSingle) && oldSingle.length > 0) {
        const firstUserMsg = oldSingle.find(m => m.role === 'user');
        const title = firstUserMsg ? (firstUserMsg.content.slice(0, 36) + (firstUserMsg.content.length > 36 ? '...' : '')) : 'Neuer Chat';
        const migratedSession = {
          id: 'chat_migrated_default',
          title: title.trim() || 'Byokspace Chat',
          messages: oldSingle,
          createdAt: Date.now(),
          updatedAt: Date.now()
        };
        sessions = [migratedSession];
        await saveChatSession(migratedSession);
      }
    } catch (e) {}
  }

  // 4. Default Session wenn noch gar keine existiert
  if (!sessions || sessions.length === 0) {
    const initialSession = {
      id: 'chat_' + Date.now(),
      title: 'Neuer Chat',
      messages: [],
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    sessions = [initialSession];
    await saveChatSession(initialSession);
  }

  // Bereinige eventuelle alte statische Begrüßungsnachrichten aus gespeicherten Sessions
  sessions = sessions.map(s => ({
    ...s,
    messages: Array.isArray(s.messages)
      ? s.messages.filter(m => !(m.role === 'assistant' && typeof m.content === 'string' && (
          m.content.includes('AI Pair Programmer und Creative Assistant') ||
          m.content.includes('Wie kann ich dir heute beim Coden oder Generieren helfen?') ||
          m.content.includes('Chatverlauf geleert. Wie kann ich dir weiterhelfen?')
        )))
      : []
  }));

  // Sortiere nach Aktualisierungszeitpunkt (neueste zuerst)
  sessions.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  let activeId = localStorage.getItem(ACTIVE_CHAT_KEY);
  if (!activeId || !sessions.some(s => s.id === activeId)) {
    activeId = sessions[0].id;
    try { localStorage.setItem(ACTIVE_CHAT_KEY, activeId); } catch {}
  }

  return { sessions, activeChatId: activeId };
}

/**
 * Speichert eine einzelne Chat-Session in IndexedDB und synchronisiert den LocalStorage Cache.
 * @param {Object} session 
 */
export async function saveChatSession(session) {
  if (!session || !session.id) return;

  try {
    const db = await getDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_CHATS, 'readwrite');
      const store = tx.objectStore(STORE_CHATS);
      const req = store.put({
        id: session.id,
        title: session.title || 'Neuer Chat',
        messages: session.messages || [],
        createdAt: session.createdAt || Date.now(),
        updatedAt: session.updatedAt || Date.now()
      });
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[localDB] Konnte Chat-Session nicht in IndexedDB speichern:', err);
  }
}

/**
 * Speichert alle Chat-Sessions als Liste (für schnellen Cache & Synchronisation).
 */
export async function syncChatSessionsCache(sessions) {
  if (!Array.isArray(sessions)) return;
  try {
    // Schneller Cache im localStorage (Metadaten oder kompakte Repräsentation)
    const compact = sessions.map(s => ({
      id: s.id,
      title: s.title,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
      messageCount: s.messages?.length || 0
    }));
    localStorage.setItem(CHATS_STORE_KEY, JSON.stringify(compact));
  } catch {}
}

/**
 * Löscht eine bestimmte Chat-Session.
 * @param {string} sessionId 
 */
export async function deleteChatSessionFromDB(sessionId) {
  try {
    const db = await getDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_CHATS, 'readwrite');
      const store = tx.objectStore(STORE_CHATS);
      const req = store.delete(sessionId);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[localDB] Konnte Session nicht löschen:', err);
  }
}

// ----------------------------------------------------
// BACKWARD-COMPATIBLE CHAT SPEICHERUNG
// ----------------------------------------------------

const CHAT_STORAGE_KEY = 'vibe_chat_cache';

/**
 * Speichert die aktuelle Chat-Nachrichtenliste lokal.
 * @param {Array} messages 
 */
export async function saveChatMessages(messages) {
  if (!Array.isArray(messages)) return;

  // 1. Schneller Notfall-Fallback / Cache im LocalStorage (begrenzt auf die letzten 20 Nachrichten & max 100KB)
  try {
    const recent = messages.slice(-20);
    const json = JSON.stringify(recent);
    if (json.length < 102400) {
      localStorage.setItem(CHAT_STORAGE_KEY, json);
    }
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

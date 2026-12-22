import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  browserLocalPersistence,
  setPersistence,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  doc,
  getDocFromServer,
} from 'firebase/firestore';
import {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL,
} from 'firebase/storage';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyBg5y-sXCtyH5iGjqTAnuXt0IHqyeaSHoI',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'civic-command-c3449.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'civic-command-c3449',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'civic-command-c3449.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '333916339770',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:333916339770:web:bd91c9068c1cff51dfff03',
};

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
function createDb() {
  try {
    return initializeFirestore(app, {
      experimentalForceLongPolling: true,
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    });
  } catch {
    try {
      return initializeFirestore(app, {
        experimentalForceLongPolling: true,
      });
    } catch {
      return getFirestore(app);
    }
  }
}
export const db = createDb();
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Keep each user logged in smoothly across page refreshes on the same device
setPersistence(auth, browserLocalPersistence).catch(() => {
  // Ignore if browser blocks local persistence inside restricted iframe contexts
});

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function logFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  return errInfo;
}

export async function testConnection(): Promise<'connected' | 'offline' | 'permission-limited'> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return 'connected';
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('the client is offline')) {
      console.error('Firebase connection offline. Please check network/config.');
      return 'offline';
    }
    if (msg.toLowerCase().includes('permission')) {
      // Server responded (rules blocked test/connection, meaning connection itself works!)
      return 'permission-limited';
    }
    return 'connected';
  }
}

/**
 * Recursively strips `undefined` values because Firestore rejects documents with undefined fields.
 */
export function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

export function isSafeImageUrl(url?: string): boolean {
  if (!url) return false;
  if (url.startsWith('https://') || url.startsWith('http://')) return true;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(url)) return true;
  if (url.startsWith('/assets/')) return true;
  return false;
}

function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(parts[1] || '');
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

async function compressDataUrlForFirestore(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxW = 540;
      const scale = Math.min(1, maxW / Math.max(1, img.width));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.52));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export interface UploadedLivePhotoResult {
  url: string;
  storagePath?: string;
  storedIn: 'storage' | 'firestore-inline';
  warning?: string;
}

/**
 * Immediately uploads a live camera capture to Firebase Storage under `live-photos/...`.
 * If Storage isn't enabled yet in the user's Firebase console, gracefully falls back to a
 * compressed JPEG data URL so the capture still saves & syncs live across portals.
 */
export async function uploadLivePhoto(
  dataUrl: string,
  contextTag: string,
  uid?: string | null
): Promise<UploadedLivePhotoResult> {
  // Always compress first so inline Firestore sync stays fast & well under the 1 MB doc limit
  const compact = await compressDataUrlForFirestore(dataUrl);
  const storageEnabled = import.meta.env.VITE_ENABLE_FIREBASE_STORAGE === 'true';

  if (!storageEnabled) {
    return {
      url: compact,
      storedIn: 'firestore-inline',
    };
  }

  const safeFolder = contextTag.toLowerCase().replace(/[^a-z0-9-_]+/g, '-').slice(0, 40) || 'evidence';
  const safeUid = (uid || auth.currentUser?.uid || 'guest').replace(/[^a-zA-Z0-9-_]+/g, '');
  const storagePath = `live-photos/${safeFolder}/${safeUid}/${Date.now()}-${Math.floor(Math.random() * 10000)}.jpg`;

  try {
    const blob = dataUrlToBlob(compact);
    const storageRef = ref(storage, storagePath);
    const snap = await Promise.race([
      uploadBytes(storageRef, blob, { contentType: 'image/jpeg' }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Storage upload timed out')), 8000)
      ),
    ]);
    const url = await getDownloadURL(snap.ref);
    return { url, storagePath, storedIn: 'storage' };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      url: compact,
      storedIn: 'firestore-inline',
      warning: message,
    };
  }
}

export function friendlyFirebaseAuthError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password')) {
    return 'Incorrect email or password. Please check and try again.';
  }
  if (raw.includes('auth/user-not-found')) {
    return 'No account found with this email. Please switch to Sign Up first.';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'This email already has an account. Please switch to Login.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'Password must be at least 6 characters long.';
  }
  if (raw.includes('auth/invalid-email')) {
    return 'Please enter a valid email address.';
  }
  if (raw.includes('auth/operation-not-allowed')) {
    return 'This sign-in method is not enabled yet in Firebase Console (Authentication → Sign-in method).';
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'Google sign-in popup was closed before completing.';
  }
  if (raw.includes('auth/unauthorized-domain')) {
    return 'Add this app domain to Firebase Console → Authentication → Settings → Authorized domains.';
  }
  if (raw.includes('auth/too-many-requests')) {
    return 'Too many attempts. Please wait a minute and try again.';
  }
  if (raw.includes('auth/network-request-failed')) {
    return 'Network error connecting to Firebase. Please check your connection.';
  }
  return raw.replace(/^Firebase:\s*/i, '');
}

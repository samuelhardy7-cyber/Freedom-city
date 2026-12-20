import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  enableNetwork,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  initializeFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  buildPublicQuestionPayload,
  buildQuestionSetPayload,
  buildSubjectPayload,
  buildTeacherConfigPayload,
  buildTeacherQuestionPayload,
  buildUserProfileCreatePayload,
  buildUserProfileUpdatePayload,
  splitIntoBatchChunks,
} from './game/firestorePayloads';
import { formatFirebaseAuthError, validateEmailAddress } from './game/authErrors';
import { isFirestoreOfflineError } from './game/firestoreErrors';
import type { QuestionDatabase } from './game/questionTypes';

export { formatFirebaseAuthError, isFirestoreOfflineError, validateEmailAddress };

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);

const firestoreDatabaseId =
  firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
    ? firebaseConfig.firestoreDatabaseId
    : undefined;

function createFirestoreInstance(): Firestore {
  try {
    return firestoreDatabaseId
      ? initializeFirestore(
          app,
          { experimentalAutoDetectLongPolling: true },
          firestoreDatabaseId,
        )
      : initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
  } catch {
    return firestoreDatabaseId
      ? getFirestore(app, firestoreDatabaseId)
      : getFirestore(app);
  }
}

export const db: Firestore = createFirestoreInstance();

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
  path: string | null,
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

let connectionTested = false;

export async function testConnection(): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return false;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      console.warn('Firestore backend is currently unreachable; operating in offline-safe mode.');
      return false;
    }
    return true;
  }
}

if (typeof window !== 'undefined' && !connectionTested) {
  connectionTested = true;
  void testConnection();
}



export async function signInWithEmailPassword(email: string, password: string): Promise<User> {
  const emailErr = validateEmailAddress(email);
  if (emailErr) throw new Error(emailErr);
  if (!password || password.length < 1) {
    throw new Error('Masukkan kata sandi terlebih dahulu.');
  }
  try {
    const result = await signInWithEmailAndPassword(auth, email.trim(), password);
    return result.user;
  } catch (err) {
    throw new Error(formatFirebaseAuthError(err));
  }
}

export async function registerWithEmailPassword(
  email: string,
  password: string,
  displayName?: string,
): Promise<User> {
  const emailErr = validateEmailAddress(email);
  if (emailErr) throw new Error(emailErr);
  if (!password || password.length < 6) {
    throw new Error('Kata sandi minimal 6 karakter.');
  }
  try {
    const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const cleanedName = (displayName || '').trim().slice(0, 40);
    if (cleanedName) {
      await updateProfile(result.user, { displayName: cleanedName }).catch(() => {});
    }
    await sendEmailVerification(result.user).catch(() => {});
    return result.user;
  } catch (err) {
    throw new Error(formatFirebaseAuthError(err));
  }
}

export async function sendFirebasePasswordReset(email: string): Promise<void> {
  const emailErr = validateEmailAddress(email);
  if (emailErr) throw new Error(emailErr);
  try {
    await sendPasswordResetEmail(auth, email.trim());
  } catch (err) {
    throw new Error(formatFirebaseAuthError(err));
  }
}

export async function resendVerificationEmail(): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Silakan login terlebih dahulu.');
  try {
    await sendEmailVerification(user);
  } catch (err) {
    throw new Error(formatFirebaseAuthError(err));
  }
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export function subscribeToAuth(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

const inFlightUserProfileSync = new Map<string, Promise<void>>();

export async function syncUserProfileToFirestore(
  user: User,
  role: 'student' | 'teacher',
): Promise<void> {
  if (!user.emailVerified || !user.email) return;

  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

  const existingSync = inFlightUserProfileSync.get(user.uid);
  if (existingSync) {
    return existingSync;
  }

  const syncTask = (async () => {
    const userPath = `users/${user.uid}`;
    const userRef = doc(db, 'users', user.uid);

    let existingSnap;
    try {
      existingSnap = await getDoc(userRef);
    } catch (firstErr) {
      if (isFirestoreOfflineError(firstErr)) {
        await enableNetwork(db).catch(() => {});
        await new Promise((resolve) => setTimeout(resolve, 500));
        try {
          existingSnap = await getDoc(userRef);
        } catch (retryErr) {
          if (isFirestoreOfflineError(retryErr)) {
            return;
          }
          handleFirestoreError(retryErr, OperationType.GET, userPath);
        }
      } else {
        handleFirestoreError(firstErr, OperationType.GET, userPath);
      }
    }

    if (!existingSnap.exists()) {
      const createPayload = buildUserProfileCreatePayload({
        uid: user.uid,
        displayName: user.displayName,
        email: user.email,
        photoURL: user.photoURL,
        role,
      });
      if (!createPayload) return;

      try {
        await setDoc(userRef, {
          ...createPayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        if (isFirestoreOfflineError(error)) return;
        handleFirestoreError(error, OperationType.CREATE, userPath);
      }
      return;
    }

    const existingData = existingSnap.data() as Record<string, unknown> | undefined;
    const updatePayload = buildUserProfileUpdatePayload({
      displayName: user.displayName,
      email: user.email,
      photoURL: user.photoURL,
    });
    const hasCompleteCoreFields =
      Boolean(existingData) &&
      typeof existingData?.uid === 'string' &&
      typeof existingData?.email === 'string' &&
      (existingData?.role === 'student' || existingData?.role === 'teacher') &&
      Boolean(existingData?.createdAt);

    try {
      if (hasCompleteCoreFields) {
        await updateDoc(userRef, {
          ...updatePayload,
          updatedAt: serverTimestamp(),
        });
      } else {
        const safeRole =
          existingData?.role === 'teacher' || role === 'teacher' ? 'teacher' : 'student';
        const repairPayload = buildUserProfileCreatePayload({
          uid: user.uid,
          displayName: updatePayload.displayName,
          email:
            typeof existingData?.email === 'string' && existingData.email.trim()
              ? existingData.email
              : user.email,
          photoURL: updatePayload.photoURL,
          role: safeRole,
        });
        if (!repairPayload) return;
        await setDoc(userRef, {
          ...repairPayload,
          createdAt: existingData?.createdAt ?? serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      if (isFirestoreOfflineError(error)) return;
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }
  })().finally(() => {
    inFlightUserProfileSync.delete(user.uid);
  });

  inFlightUserProfileSync.set(user.uid, syncTask);
  return syncTask;
}

export async function syncTeacherDatabaseToFirestore(database: QuestionDatabase): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) return;

  let existingQuestionSetCreatedAt = new Map<string, unknown>();
  let existingQuestionCreatedAt = new Map<string, unknown>();
  try {
    const [existingSetsSnap, existingQuestionsSnap] = await Promise.all([
      getDocs(collection(db, 'questionSets')),
      getDocs(collection(db, 'teacherQuestions')),
    ]);
    existingQuestionSetCreatedAt = new Map(
      existingSetsSnap.docs.map((d) => [d.id, d.data().createdAt]),
    );
    existingQuestionCreatedAt = new Map(
      existingQuestionsSnap.docs.map((d) => [d.id, d.data().createdAt]),
    );
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      throw new Error('Koneksi ke Firestore sedang offline. Periksa koneksi internet Anda lalu coba lagi.');
    }
    handleFirestoreError(error, OperationType.LIST, 'teacherQuestions');
  }

  type BatchWriteOp = (batch: ReturnType<typeof writeBatch>) => void;
  const ops: BatchWriteOp[] = [];

  for (const subj of database.subjects) {
    const payload = buildSubjectPayload(subj);
    ops.push((batch) => {
      batch.set(doc(db, 'subjects', payload.id), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    });
  }

  for (const qSet of database.questionSets) {
    const payload = buildQuestionSetPayload(qSet);
    const prevCreatedAt = existingQuestionSetCreatedAt.get(payload.id);
    ops.push((batch) => {
      batch.set(doc(db, 'questionSets', payload.id), {
        ...payload,
        createdAt: prevCreatedAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
  }

  const configPayload = buildTeacherConfigPayload(database.teacherConfig);
  ops.push((batch) => {
    batch.set(doc(db, 'teacherConfig', 'global'), {
      ...configPayload,
      updatedAt: serverTimestamp(),
    });
  });

  for (const q of database.questions) {
    const teacherPayload = buildTeacherQuestionPayload(q, currentUser.uid);
    const prevCreatedAt = existingQuestionCreatedAt.get(teacherPayload.id);
    ops.push((batch) => {
      batch.set(doc(db, 'teacherQuestions', teacherPayload.id), {
        ...teacherPayload,
        createdAt: prevCreatedAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    const pubPayload = buildPublicQuestionPayload(q);
    ops.push((batch) => {
      batch.set(doc(db, 'publicQuestions', pubPayload.id), {
        ...pubPayload,
        updatedAt: serverTimestamp(),
      });
    });
  }

  try {
    const chunks = splitIntoBatchChunks(ops, 450);
    for (const chunk of chunks) {
      const batch = writeBatch(db);
      for (const applyOp of chunk) {
        applyOp(batch);
      }
      await batch.commit();
    }
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      throw new Error('Koneksi ke Firestore sedang offline. Periksa koneksi internet Anda lalu coba lagi.');
    }
    handleFirestoreError(error, OperationType.WRITE, 'teacherQuestions');
  }
}

export async function fetchTeacherQuestionsCountFromFirestore(): Promise<number | null> {
  if (!auth.currentUser) return null;
  try {
    const snap = await getDocs(collection(db, 'teacherQuestions'));
    return snap.size;
  } catch (error) {
    if (isFirestoreOfflineError(error)) return null;
    handleFirestoreError(error, OperationType.LIST, 'teacherQuestions');
  }
}

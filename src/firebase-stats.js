import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth, signInAnonymously } from "firebase/auth";
import { connectDatabaseEmulator, get, getDatabase, increment, onValue, ref, serverTimestamp, update } from "firebase/database";

const useEmulators = import.meta.env.VITE_FIREBASE_EMULATORS === "1";
const firebaseConfig = {
  apiKey: "AIzaSyCcqKI0VtPwOSJ1UUOM-TQZWaRi88e3R9Y",
  authDomain: "nigga-764a3.firebaseapp.com",
  projectId: "nigga-764a3",
  appId: "1:991945218780:web:970a13483214e0cd9df219",
  databaseURL: "https://nigga-764a3-default-rtdb.asia-southeast1.firebasedatabase.app",
};
const app = initializeApp(useEmulators
  ? {
    ...firebaseConfig,
    projectId: "demo-wave-invite",
    apiKey: "demo-api-key",
    databaseURL: "https://demo-wave-invite-default-rtdb.firebaseio.com",
  }
  : firebaseConfig);

const auth = getAuth(app);
const db = getDatabase(app);

if (useEmulators) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099");
  connectDatabaseEmulator(db, "127.0.0.1", 9000);
}

const analyticsRef = ref(db, "inviteAnalytics");
const totalsRef = ref(db, "inviteAnalytics/totals");
let signIn;
let pending = Promise.resolve();

async function anonymousUser() {
  await auth.authStateReady();
  if (auth.currentUser) return auth.currentUser;

  signIn ??= signInAnonymously(auth)
    .then(({ user }) => user)
    .finally(() => { signIn = undefined; });
  return signIn;
}

async function record(event) {
  const { uid } = await anonymousUser();
  const path = `visitors/${uid}`;
  const visitorRef = ref(db, `inviteAnalytics/${path}`);

  // Another tab can record the same action while this one prepares the update.
  // The rules reject the duplicate increment, so reread before retrying.
  for (let attempt = 0; ; attempt += 1) {
    const visitor = (await get(visitorRef)).val();
    const newConfirm = event === "confirm" && !visitor?.confirmed;
    const newDecline = event === "decline" && !visitor?.declined;
    if (visitor && !newConfirm && !newDecline) break;

    const changes = {
      "totals/visitors": increment(visitor ? 0 : 1),
      "totals/confirms": increment(Number(newConfirm)),
      "totals/declines": increment(Number(newDecline)),
    };
    if (!visitor) {
      changes[path] = { firstSeenAt: serverTimestamp(), confirmed: newConfirm, declined: newDecline };
    } else {
      changes[`${path}/${newConfirm ? "confirmed" : "declined"}`] = true;
    }

    try {
      await update(analyticsRef, changes);
      break;
    } catch (error) {
      if (error.code !== "PERMISSION_DENIED" || attempt >= 2) throw error;
    }
  }
}

export function recordFirebaseEvent(event) {
  const result = pending.then(() => record(event));
  pending = result.catch(() => {});
  return result;
}

export function subscribeToFirebaseTotals(onTotals, onError) {
  return onValue(totalsRef, (snapshot) => {
    onTotals(snapshot.val() ?? { visitors: 0, confirms: 0, declines: 0 });
  }, onError);
}

import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyA2-GbX6ze-xLR3523p9Ro4A_CKq5K6cmI",
  authDomain: "outsourcer-9f976.firebaseapp.com",
  projectId: "outsourcer-9f976",
  storageBucket: "outsourcer-9f976.firebasestorage.app",
  messagingSenderId: "476515029044",
  appId: "1:476515029044:web:00b9d2ef60bf499ee3ba61",
  measurementId: "G-CNMXP62EJY"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCuYs3txq04xFrEEWpyNV6uuYpr-rgIqOg",
  authDomain: "autopost-1pf6pu.firebaseapp.com",
  databaseURL: "https://autopost-1pf6pu-default-rtdb.firebaseio.com",
  projectId: "autopost-1pf6pu",
  storageBucket: "autopost-1pf6pu.appspot.com",
  messagingSenderId: "807983507402",
  appId: "1:807983507402:web:0fd7cb75b0826a7e539133",
  measurementId: "G-FRLFQJ81NN",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

export { auth, provider };

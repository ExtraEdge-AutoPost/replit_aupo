import { signInWithPopup } from "firebase/auth";
import { auth, provider } from "../../pages/Firebase";

const LoginButton = () => {
  const handleLogin = async () => {
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      console.log("User Info:", {
        name: user.displayName,
        email: user.email,
        photo: user.photoURL,
      });
    } catch (err) {
      console.error("Login Error:", err);
    }
  };

  return <button onClick={handleLogin}>Google로 로그인</button>;
};

export default LoginButton;

import React, { useState, useEffect } from "react";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  sendPasswordResetEmail,
} from "firebase/auth";
import { auth, db } from "../firebase";
import { setDoc, doc, serverTimestamp } from "firebase/firestore";
import "../styles/loginDog.css";
import initDogAnimation from "../utils/dogAnimation";

export default function AnimatedLogin({ onLoginSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState("");
  const [isSignup, setIsSignup] = useState(false);

  useEffect(() => {
    initDogAnimation();
  }, []);

  // 🔹 LOGIN
  async function handleLogin() {
    setStatus("");
    try {
      const res = await signInWithEmailAndPassword(auth, email, password);
      onLoginSuccess(res.user);
      setStatus("✅ Logged in successfully!");
    } catch (err) {
      console.error(err);
      if (err.code === "auth/invalid-credential" || err.code === "auth/wrong-password") {
        setStatus("❌ Invalid email or password.");
      } else if (err.code === "auth/user-not-found") {
        setStatus("⚠️ No account found with this email.");
      } else {
        setStatus("⚠️ " + err.message);
      }
    }
  }

  // 🔹 SIGN UP
  async function handleSignup() {
    setStatus("");
    try {
      const res = await createUserWithEmailAndPassword(auth, email, password);
      await setDoc(doc(db, "users", res.user.uid), {
        email,
        createdAt: serverTimestamp(),
      });
      onLoginSuccess(res.user);
      setStatus("🎉 Account created successfully!");
    } catch (err) {
      if (err.code === "auth/email-already-in-use") {
        setStatus("⚠️ Email already in use. Try logging in.");
      } else {
        setStatus("⚠️ " + err.message);
      }
    }
  }

  // 🔹 GOOGLE LOGIN
  async function handleGoogleLogin() {
    try {
      const provider = new GoogleAuthProvider();
      const res = await signInWithPopup(auth, provider);
      onLoginSuccess(res.user);
      setStatus("✅ Logged in with Google!");
    } catch (err) {
      console.error(err);
      setStatus("⚠️ Google sign-in failed. Please try again.");
    }
  }

  // 🔹 FORGOT PASSWORD
  async function handleForgotPassword() {
    if (!email) {
      setStatus("⚠️ Please enter your email to reset your password.");
      return;
    }

    try {
      await sendPasswordResetEmail(auth, email);
      setStatus("📩 Password reset email sent! Check your inbox.");
    } catch (err) {
      console.error(err);
      if (err.code === "auth/invalid-email") {
        setStatus("❌ Invalid email format.");
      } else if (err.code === "auth/user-not-found") {
        setStatus("⚠️ No account found with this email.");
      } else {
        setStatus("⚠️ " + err.message);
      }
    }
  }

  return (
    <div className="container">
      {/* 🐾 Ears */}
      <div className="ear ear--left"></div>
      <div className="ear ear--right"></div>

      {/* 🐶 Face */}
      <div className="face">
        <div className="eyes">
          <div className="eye eye--left">
            <div className="glow"></div>
          </div>
          <div className="eye eye--right">
            <div className="glow"></div>
          </div>
        </div>

        <div className="nose">
          <svg width="38.161" height="22.03">
            <path
              d="M2.017 10.987Q-.563 7.513.157 4.754C.877 1.994 2.976.135 6.164.093 16.4-.04 22.293-.022 32.048.093c3.501.042 5.48 2.081 6.02 4.661q.54 2.579-2.051 6.233-8.612 10.979-16.664 11.043-8.053.063-17.336-11.043z"
              fill="#243946"
            ></path>
          </svg>
          <div className="glow"></div>
        </div>

        <div className="mouth">
          <svg className="smile" viewBox="-2 -2 84 23" width="84" height="23">
            <path
              d="M0 0c3.76 9.279 9.69 18.98 26.712 19.238 17.022.258 10.72.258 28 0S75.959 9.182 79.987.161"
              fill="none"
              strokeWidth="3"
              strokeLinecap="square"
              strokeMiterlimit="3"
            ></path>
          </svg>
          <div className="mouth-hole"></div>
          <div className="tongue breath">
            <div className="tongue-top"></div>
            <div className="line"></div>
            <div className="median"></div>
          </div>
        </div>
      </div>

      {/* 🐾 Hands */}
      <div className="hands">
        <div className="hand hand--left">
          <div className="finger">
            <div className="bone"></div>
            <div className="nail"></div>
          </div>
          <div className="finger">
            <div className="bone"></div>
            <div className="nail"></div>
          </div>
          <div className="finger">
            <div className="bone"></div>
            <div className="nail"></div>
          </div>
        </div>

        <div className="hand hand--right">
          <div className="finger">
            <div className="bone"></div>
            <div className="nail"></div>
          </div>
          <div className="finger">
            <div className="bone"></div>
            <div className="nail"></div>
          </div>
          <div className="finger">
            <div className="bone"></div>
            <div className="nail"></div>
          </div>
        </div>
      </div>

      {/* 💛 Login / Signup Form */}
      <div className="tengah">
        <div className="login">
          <label>
            <div className="fas fa-user"></div>
            <input
              className="username"
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
            />
          </label>

          <label>
            <div className="fas fa-lock"></div>
            <input
              className="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
            />
            <button
              className="password-button"
              type="button"
              onClick={() => {
                const hands = document.querySelectorAll(".hand");
                setShowPassword((prev) => {
                  const newState = !prev;
                  hands.forEach((hand) => {
                    hand.classList.remove("peek", "hide");
                    if (newState) hand.classList.add("hide");
                    else hand.classList.add("peek");
                  });
                  return newState;
                });
              }}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </label>

          {isSignup ? (
            <>
              <button className="login-button" onClick={handleSignup}>
                Sign Up
              </button>
              <p className="toggle-text">
                Already have an account?{" "}
                <span className="link" onClick={() => setIsSignup(false)}>
                  Sign In
                </span>
              </p>
            </>
          ) : (
            <>
              <button className="login-button" onClick={handleLogin}>
                Sign In
              </button>
              <p className="toggle-text">
                Don't have account yet?{" "}
                <span className="link" onClick={() => setIsSignup(true)}>
                  Sign Up
                </span>
              </p>
              {/* 🔹 Forgot Password */}
              <p
                className="link"
                style={{
                  textAlign: "center",
                  marginTop: "8px",
                  color: "#ffb703",
                  cursor: "pointer",
                  fontSize: "0.9rem",
                }}
                onClick={handleForgotPassword}
              >
                Forgot Password?
              </p>
            </>
          )}

          {/* 🔸 Google Login */}
          <button className="google-btn login-button" onClick={handleGoogleLogin}>
            <img
              src="https://www.svgrepo.com/show/475656/google-color.svg"
              alt="Google"
              className="google-icon"
            />{" "}
            Sign in with Google
          </button>

          {status && <p className="status">{status}</p>}
        </div>
      </div>
    </div>
  );
}

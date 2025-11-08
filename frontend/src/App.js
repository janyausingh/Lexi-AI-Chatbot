// src/App.js
import React, { useState, useEffect, useRef } from "react";
import { auth, db } from "./firebase";
import {
  signOut,
  onAuthStateChanged,
  updateProfile as firebaseUpdateProfile,
} from "firebase/auth";
import {
  doc,
  getDoc,
  updateDoc,
  arrayUnion,
  serverTimestamp,
  collection,
  getDocs,
  addDoc,
  deleteDoc,
  setDoc,
} from "firebase/firestore";
import axios from "axios";
import AnimatedLogin from "./components/AnimatedLogin";
import "./App.css";

// ✅ SVG Logo
const LexiLogo = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="42"
    height="42"
    viewBox="0 0 24 24"
    fill="none"
    stroke="url(#grad)"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <defs>
      <linearGradient id="grad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#8b5cf6" />
        <stop offset="100%" stopColor="#ec4899" />
      </linearGradient>
    </defs>
    <path d="M4 4h16v12H5.17L4 17.17V4z" />
    <circle cx="9" cy="10" r="1" />
    <circle cx="15" cy="10" r="1" />
    <path d="M9 13h6" />
  </svg>
);

const API = process.env.REACT_APP_BACKEND_URL || "http://localhost:5000";

function App() {
  const [user, setUser] = useState(null);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [chatList, setChatList] = useState([]);
  const [selectedChatId, setSelectedChatId] = useState(null);
  const [listening, setListening] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [showProfile, setShowProfile] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [newName, setNewName] = useState("");
  const [theme, setTheme] = useState(() => localStorage.getItem("lexi_theme") || "dark");

  const chatRef = useRef(null);
  const recognitionRef = useRef(null);

  // 🎙️ Speech Recognition
  useEffect(() => {
    const SpeechRec = window.webkitSpeechRecognition || window.SpeechRecognition;
    if (!SpeechRec) return;
    const recognition = new SpeechRec();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-US";
    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onresult = (e) => setInput(e.results[0][0].transcript);
    recognitionRef.current = recognition;
  }, []);

  const startListening = () => {
    if (!recognitionRef.current) return;
    listening ? recognitionRef.current.stop() : recognitionRef.current.start();
  };

  // 🔐 Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (u) {
        setUser(u);
        setNewName(u.displayName || "");
        await loadChatList(u.uid);
      } else setUser(null);
    });
    return () => unsub();
  }, []);

  // 📜 Auto-scroll
  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages, isTyping]);

  const chatRefFor = (uid, chatId) => doc(db, "users", uid, "chats", chatId);

  async function loadChatList(uid) {
    const qSnap = await getDocs(collection(db, "users", uid, "chats"));
    const chats = [];
    qSnap.forEach((d) => chats.push({ id: d.id, ...(d.data() || {}) }));
    chats.sort((a, b) => (b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0));
    setChatList(chats);
  }

  async function createNewChat(uid) {
    const title = prompt("Enter chat title:");
    if (!title) return;
    const docRef = await addDoc(collection(db, "users", uid, "chats"), {
      title,
      messages: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    setSelectedChatId(docRef.id);
    setMessages([]);
    await loadChatList(uid);
  }

  async function loadMessages(uid, chatId) {
    const snap = await getDoc(chatRefFor(uid, chatId));
    if (!snap.exists()) return setMessages([]);
    const msgs = snap.data().messages?.map((m) => ({
      sender: m.role === "assistant" ? "lexi" : "user",
      text: m.text,
    }));
    setMessages(msgs || []);
  }

  async function saveMessage(uid, chatId, msg) {
    await updateDoc(chatRefFor(uid, chatId), {
      messages: arrayUnion(msg),
      updatedAt: serverTimestamp(),
    });
  }

  async function sendMessage() {
    if (!input.trim() || !user || !selectedChatId) return;
    const text = input.trim();
    setInput("");
    setMessages((p) => [...p, { sender: "user", text }]);
    setIsTyping(true);
    try {
      const res = await axios.post(`${API}/chat`, { sessionId: selectedChatId, message: text });
      const reply = res.data.reply || "Sorry, I couldn’t understand that.";
      setMessages((p) => [...p, { sender: "lexi", text: reply }]);
      await saveMessage(user.uid, selectedChatId, { role: "user", text });
      await saveMessage(user.uid, selectedChatId, { role: "assistant", text: reply });
      if (voiceEnabled && window.speechSynthesis) {
        const utter = new SpeechSynthesisUtterance(reply);
        window.speechSynthesis.speak(utter);
      }
    } catch {
      setMessages((p) => [...p, { sender: "lexi", text: "⚠️ Server error." }]);
    } finally {
      setIsTyping(false);
    }
  }

  async function logout() {
    await signOut(auth);
    setUser(null);
  }

  async function saveDisplayName() {
    try {
      const trimmed = (newName || "").trim();
      if (!trimmed) return alert("Name cannot be empty.");
      const currentUser = auth.currentUser;
      if (!currentUser) return alert("Please reload — user not found.");
      await firebaseUpdateProfile(currentUser, { displayName: trimmed });
      await setDoc(doc(db, "users", currentUser.uid), { displayName: trimmed }, { merge: true });
      setUser({ ...currentUser, displayName: trimmed });
      setEditingName(false);
    } catch (err) {
      console.error(err);
      alert("Failed to update name.");
    }
  }

  useEffect(() => {
    document.documentElement.classList.toggle("light", theme === "light");
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("lexi_theme", theme);
  }, [theme]);

  if (!user) return <AnimatedLogin onLoginSuccess={setUser} />;

  const displayName = user.displayName || user.email.split("@")[0];
  const displayEmail = user.email;

  return (
    <div className={`interface theme-root ${theme}`}>
      {/* Sidebar */}
      <div className="sidebar">
        {/* Logo */}
        <div className="brand top-logo">
          <LexiLogo />
          <div className="brand-text">
            <div className="brand-title">Lexi Chatbot</div>
            <div className="brand-sub">Smart. Fast. Friendly.</div>
          </div>
        </div>

        {/* Chat list */}
        <div className="chat-controls">
          <button onClick={() => createNewChat(user.uid)} className="new-chat-btn">
            ➕ New Chat
          </button>

          <div className="chat-history">
            <h3>Chat History</h3>
            {chatList.length === 0 && <p className="empty">No chats yet</p>}
            {chatList.map((chat) => (
              <div
                key={chat.id}
                className={`chat-item ${chat.id === selectedChatId ? "active" : ""}`}
                onClick={() => {
                  setSelectedChatId(chat.id);
                  loadMessages(user.uid, chat.id);
                }}
              >
                💬 {chat.title || "Untitled"}
                <div className="chat-actions">
                  <button
                    className="rename-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      const newT = prompt("Enter new title:", chat.title || "");
                      if (newT && newT.trim()) {
                        updateDoc(chatRefFor(user.uid, chat.id), { title: newT.trim() });
                        loadChatList(user.uid);
                      }
                    }}
                  >
                    ✏️
                  </button>
                  <button
                    className="delete-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!window.confirm("Delete this chat?")) return;
                      deleteDoc(chatRefFor(user.uid, chat.id));
                      setSelectedChatId(null);
                      loadChatList(user.uid);
                    }}
                  >
                    🗑️
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="toggles">
            <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")} className="new-chat-btn">
              {theme === "dark" ? "🌙 Dark" : "☀️ Light"}
            </button>
            <button
              className={`voice-toggle ${voiceEnabled ? "on" : "off"}`}
              onClick={() => setVoiceEnabled(!voiceEnabled)}
            >
              {voiceEnabled ? "🔊 Voice On" : "🔈 Off"}
            </button>
          </div>
        </div>

        {/* Profile */}
        <div className="sidebar-footer">
          {!showProfile ? (
            <div className="compact-profile">
              <div className="avatar small">{displayName[0].toUpperCase()}</div>
              <div className="profile-info">
                <div className="profile-name-compact">{displayName}</div>
                <button className="profile-open-btn" onClick={() => setShowProfile(true)}>
                  Profile ⚙️
                </button>
              </div>
            </div>
          ) : (
            <div className="profile-panel">
              <div className="avatar big">{displayName[0].toUpperCase()}</div>
              {editingName ? (
                <>
                  <input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="edit-name-input"
                  />
                  <button className="save-name-btn" onClick={saveDisplayName}>
                    Save
                  </button>
                  <button className="close-panel" onClick={() => setEditingName(false)}>
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <div className="panel-name">{displayName}</div>
                  <div className="panel-email">{displayEmail}</div>
                  <button className="edit-name-btn" onClick={() => setEditingName(true)}>
                    ✏️ Edit Name
                  </button>
                </>
              )}
              <button className="logout-in-panel" onClick={logout}>
                Logout
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="chat-container">
        <div className="chat-header">
          <h3>Lexi: A Blend of Intelligence and Empathy</h3>
        </div>

        <div className="chat-box" ref={chatRef}>
          {messages.map((m, i) => (
            <div key={i} className={`message ${m.sender}`}>
              <div className="bubble">{m.text}</div>
            </div>
          ))}
          {isTyping && (
            <div className="message lexi typing">
              <div className="bubble">Lexi is typing…</div>
            </div>
          )}
        </div>

        {selectedChatId ? (
          <div className="input-section">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Lexi something..."
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            />
            <button className={`mic-btn ${listening ? "active" : ""}`} onClick={startListening}>
              🎤
            </button>
            <button onClick={sendMessage}>➤</button>
          </div>
        ) : (
          <p className="empty">Select or start a new chat to continue.</p>
        )}
      </div>
    </div>
  );
}

export default App;

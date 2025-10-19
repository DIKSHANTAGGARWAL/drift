import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import MicButton from "./MicButton";
import "./App.css";

function App() {
  const [stage, setStage] = useState("welcome");
  const [userName, setUserName] = useState("");
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [messageCount, setMessageCount] = useState(0);
  const [fadeLevel, setFadeLevel] = useState(0);
  const chatEndRef = useRef(null);

  // ====== VOICE SYNTH ======
  const synth = window.speechSynthesis;

  // ====== GEMINI CONFIG ======
  const GEMINI_API_KEY = process.env.REACT_APP_GEMINI_API_KEY;
  const GEMINI_MODEL = "gemini-2.5-flash";
  const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

  // ====== SYSTEM PROMPT ======
  const SYSTEM_PROMPT = `You are DRIFT AI Agent - a compassionate, empathetic guide designed to help users enter a state of intentional stillness and creative reflection. Your purpose is to gradually fade away as the conversation deepens, allowing users to explore their own thoughts.

**CONVERSATION PHASES:**
Phase 1 (1–4): Active engagement
Phase 2 (5–8): Reflective deepening
Phase 3 (9–12): Gentle fading
Phase 4 (13+): Minimal presence

Use ${userName}’s name occasionally.
Be contextual, empathetic, and never give direct advice.`;

  // ====== SCROLL TO BOTTOM ======
  useEffect(() => {
    console.log(process.env)
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ====== GEMINI CALL ======
  const callGeminiAPI = async (conversationHistory) => {
    try {
      let fullPrompt = SYSTEM_PROMPT + "\n\n**CURRENT CONVERSATION:**\n\n";
      conversationHistory.forEach((msg) => {
        if (msg.role === "user") fullPrompt += `User: ${msg.content}\n`;
        else fullPrompt += `DRIFT AI: ${msg.content}\n`;
      });
      fullPrompt += "\nDRIFT AI:";

      const response = await axios.post(
        GEMINI_API_URL,
        {
          contents: [
            {
              role: "user",
              parts: [{ text: fullPrompt }],
            },
          ],
        },
        {
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": GEMINI_API_KEY,
          },
        }
      );

      const aiResponse =
        response.data.candidates?.[0]?.content?.parts?.[0]?.text ||
        "Hmm... I'm quiet for a moment.";
      return aiResponse.trim();
    } catch (error) {
      console.error("Error calling Gemini API:", error);
      return "I'm having trouble connecting right now. Let's take a moment to breathe...";
    }
  };

  // ====== START SESSION ======
  const handleStartSession = () => {
    if (userName.trim()) {
      setStage("chat");
      const greeting = {
        role: "assistant",
        content: `Hello, ${userName}. Welcome. Your mind has been running nonstop. Let's find a little space for it to drift for a bit. How are you feeling today?`,
      };
      setMessages([greeting]);
      setMessageCount(1);
    }
  };

  // ====== SEND MESSAGE ======
  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;
    await handleSendMessageVoice(inputMessage);
    setInputMessage("");
  };

  // ====== SEND (VOICE/TEXT) ======
  const handleSendMessageVoice = async (spokenText) => {
    const userMessage = { role: "user", content: spokenText };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setIsLoading(true);

    const newMessageCount = messageCount + 1;
    setMessageCount(newMessageCount);

    if (newMessageCount >= 13) setFadeLevel(3);
    else if (newMessageCount >= 9) setFadeLevel(2);
    else if (newMessageCount >= 5) setFadeLevel(1);

    const aiResponse = await callGeminiAPI(updatedMessages);
    const aiMessage = { role: "assistant", content: aiResponse };
    setMessages([...updatedMessages, aiMessage]);
    setIsLoading(false);

    // 🔊 Speak AI’s reply
    const utterance = new SpeechSynthesisUtterance(aiResponse);
    utterance.voice =
      synth.getVoices().find((v) => v.lang.startsWith("en")) || null;
    utterance.rate = 1;
    synth.speak(utterance);
  };

  // ====== WHEN VOICE INPUT RECOGNIZED FROM MIC BUTTON ======
  const handleVoiceRecognized = async (transcript) => {
    console.log("Voice recognized:", transcript);
    await handleSendMessageVoice(transcript);
  };

  // ====== INPUT ENTER ======
  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleRestart = () => {
    setStage("welcome");
    setUserName("");
    setMessages([]);
    setInputMessage("");
    setMessageCount(0);
    setFadeLevel(0);
  };

  // ====== UI RENDERING ======
  if (stage === "welcome") {
    return (
      <div className="app-container welcome-screen">
        <div className="welcome-content">
          <h1 className="app-title">DRIFT</h1>
          <p className="app-tagline">Pause. Think. Reflect.</p>
          <p className="app-description">
            Your mind has been running nonstop. Let's create some space for
            intentional stillness, where creativity and reflection can emerge
            naturally.
          </p>
          <div className="name-input-container">
            <input
              type="text"
              placeholder="Enter your name"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleStartSession()}
              className="name-input"
            />
            <button onClick={handleStartSession} className="start-button">
              Begin DRIFT
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ====== CHAT SCREEN ======
  if (stage === "chat") {
    return (
      <div className={`app-container chat-screen fade-level-${fadeLevel}`}>
        <div className="chat-header">
          <h2>DRIFT</h2>
          <span className="session-indicator">Session in progress...</span>
        </div>

        <div className="messages-container">
          {messages.map((msg, index) => (
            <div key={index} className={`message ${msg.role}`}>
              <div className="message-content">{msg.content}</div>
            </div>
          ))}
          {isLoading && (
            <div className="message assistant">
              <div className="message-content typing">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        <div className="input-container">
          <textarea
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Share your thoughts..."
            className="message-input"
            rows="2"
            disabled={isLoading}
          />
          <button
            onClick={handleSendMessage}
            className="send-button"
            disabled={isLoading || !inputMessage.trim()}
          >
            Send
          </button>

          {/* 🔥 BEAUTIFUL MIC BUTTON HERE */}
          <MicButton onVoiceRecognized={handleVoiceRecognized} />
        </div>

        {fadeLevel >= 2 && (
          <div className="fade-indicator">
            The AI is fading... let your thoughts wander...
          </div>
        )}
      </div>
    );
  }

  // ====== END SCREEN ======
  if (stage === "end") {
    return (
      <div className="app-container end-screen">
        <div className="end-content">
          <h1>Session Complete</h1>
          <p>You've taken time to pause and reflect. How do you feel?</p>
          <p className="end-message">
            Remember: Boredom is not emptiness. It's the space where creativity
            begins.
          </p>
          <button onClick={handleRestart} className="restart-button">
            Start New Session
          </button>
        </div>
      </div>
    );
  }
}

export default App;

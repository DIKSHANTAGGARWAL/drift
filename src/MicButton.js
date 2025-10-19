import React, { useState } from "react";
import { FaMicrophone, FaMicrophoneSlash } from "react-icons/fa";

const MicButton = ({ onVoiceRecognized }) => {
  const [listening, setListening] = useState(false);
  const [showPopup, setShowPopup] = useState(false);
  let recognition;

  const handleMicClick = () => {
    if (listening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const startListening = () => {
    if (!("webkitSpeechRecognition" in window)) {
      alert("Your browser does not support speech recognition.");
      return;
    }

    recognition = new window.webkitSpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-US";

    recognition.start();
    setListening(true);

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      console.log("Recognized:", transcript);
      stopListening();
      if (onVoiceRecognized) onVoiceRecognized(transcript);
    };

    recognition.onerror = () => {
      showErrorPopup("Sorry, I didn’t catch that. Please try again!");
      stopListening();
    };

    recognition.onend = () => {
      setListening(false);
    };
  };

  const stopListening = () => {
    setListening(false);
    if (recognition) recognition.stop();
  };

  const showErrorPopup = (msg) => {
    setShowPopup(true);
    setTimeout(() => setShowPopup(false), 3000);
  };

  return (
    <div className="mic-container">
      <button
        className={`mic-button ${listening ? "listening" : ""}`}
        onClick={handleMicClick}
      >
        {listening ? <FaMicrophone /> : <FaMicrophoneSlash />}
      </button>

      {listening && (
        <div className="mic-wave">
          <div className="wave wave1"></div>
          <div className="wave wave2"></div>
          <div className="wave wave3"></div>
        </div>
      )}

      {showPopup && (
        <div className="voice-popup">
          🎧 Couldn’t recognize your voice. Try again!
        </div>
      )}
    </div>
  );
};

export default MicButton;

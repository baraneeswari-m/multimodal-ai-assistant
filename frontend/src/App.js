import React, { useEffect, useRef, useState } from "react";
import * as mobilenet from "@tensorflow-models/mobilenet";
import * as tf from "@tensorflow/tfjs";
import "./App.css";

const LANGUAGES = {
  "en-US": {
    name: "English",
    welcome:
      "System online. I can listen, inspect images, and reply in a polished multimodal workflow.",
    subtitle: "Production-ready multimodal workspace",
    inputPlaceholder:
      "Ask a question, describe what you need, or plan your next action...",
    micReady: "Voice input is ready.",
    micUnsupported: "Voice recognition is not supported in this browser.",
    micActive: "Listening for your request.",
    micError: "I could not access voice recognition just now.",
    cameraReady: "Camera feed is live and ready for capture.",
    cameraStopped: "Camera feed stopped.",
    cameraUnsupported: "Camera access is not available in this browser.",
    cameraError: "Camera permission was blocked or unavailable.",
    modelReady: "Vision model loaded and ready for image analysis.",
    modelError: "Vision model failed to load. Retry or refresh the page.",
    uploadResult: (label, confidence) =>
      `I analyzed the image. Primary match: ${label} with ${confidence}% confidence.`,
    captureResult: (label, confidence) =>
      `Live capture complete. I detected ${label} with ${confidence}% confidence.`,
    textReply: (query) =>
      `I mapped your request into a multimodal plan: ${query}. I can combine voice, vision, and language-aware responses from this workspace.`,
  },
  "hi-IN": {
    name: "Hindi",
    welcome:
      "System taiyar hai. Main sun sakta hoon, images analyze kar sakta hoon, aur multilingual flow me reply de sakta hoon.",
    subtitle: "Multimodal assistant workspace",
    inputPlaceholder:
      "Apna sawal likhiye, task batayiye, ya agla step enter kijiye...",
    micReady: "Voice input taiyar hai.",
    micUnsupported: "Is browser me voice recognition available nahin hai.",
    micActive: "Main aapki request sun raha hoon.",
    micError: "Abhi voice recognition start nahin ho saka.",
    cameraReady: "Camera live hai aur capture ke liye ready hai.",
    cameraStopped: "Camera feed band kar diya gaya hai.",
    cameraUnsupported: "Is browser me camera access available nahin hai.",
    cameraError: "Camera permission block hui ya camera unavailable hai.",
    modelReady: "Vision model load ho gaya hai aur image analysis ke liye ready hai.",
    modelError: "Vision model load nahin ho saka. Page refresh karke dobara try kijiye.",
    uploadResult: (label, confidence) =>
      `Maine image analyze ki. Primary match: ${label} with ${confidence}% confidence.`,
    captureResult: (label, confidence) =>
      `Live capture complete. Mujhe ${label} about ${confidence}% confidence ke saath mila.`,
    textReply: (query) =>
      `Maine aapki request ko multimodal plan me map kiya hai: ${query}. Is workspace me main voice, vision, aur language support ko combine kar sakta hoon.`,
  },
  "es-ES": {
    name: "Spanish",
    welcome:
      "Sistema listo. Puedo escuchar, analizar imagenes y responder con un flujo multimodal moderno.",
    subtitle: "Espacio multimodal del asistente",
    inputPlaceholder: "Escribe tu pregunta, idea o siguiente tarea...",
    micReady: "La voz esta lista.",
    micUnsupported:
      "El reconocimiento de voz no esta disponible en este navegador.",
    micActive: "Estoy escuchando tu solicitud.",
    micError: "No pude iniciar el reconocimiento de voz.",
    cameraReady: "La camara esta activa y lista para capturar.",
    cameraStopped: "La camara se detuvo.",
    cameraUnsupported: "La camara no esta disponible en este navegador.",
    cameraError: "La camara fue bloqueada o no esta disponible.",
    modelReady:
      "El modelo visual esta cargado y listo para analizar imagenes.",
    modelError: "No se pudo cargar el modelo visual.",
    uploadResult: (label, confidence) =>
      `Analice la imagen. Coincidencia principal: ${label} con ${confidence}% de confianza.`,
    captureResult: (label, confidence) =>
      `Captura completa. Detecte ${label} con ${confidence}% de confianza.`,
    textReply: (query) =>
      `Convirti tu solicitud en un plan multimodal: ${query}. Puedo combinar voz, vision y respuestas multilingues desde esta interfaz.`,
  },
  "fr-FR": {
    name: "French",
    welcome:
      "Systeme pret. Je peux ecouter, analyser des images et repondre dans un flux multimodal moderne.",
    subtitle: "Espace de travail multimodal",
    inputPlaceholder:
      "Ecrivez votre question, votre idee ou la prochaine action...",
    micReady: "La voix est prete.",
    micUnsupported:
      "La reconnaissance vocale n'est pas disponible sur ce navigateur.",
    micActive: "J'ecoute votre demande.",
    micError: "Je n'ai pas pu demarrer la reconnaissance vocale.",
    cameraReady: "La camera est active et prete pour la capture.",
    cameraStopped: "La camera est arretee.",
    cameraUnsupported: "La camera n'est pas disponible sur ce navigateur.",
    cameraError: "L'acces a la camera a ete refuse ou indisponible.",
    modelReady: "Le modele visuel est charge et pret pour l'analyse.",
    modelError: "Le modele visuel n'a pas pu etre charge.",
    uploadResult: (label, confidence) =>
      `Image analysee. Correspondance principale : ${label} avec ${confidence}% de confiance.`,
    captureResult: (label, confidence) =>
      `Capture terminee. J'ai detecte ${label} avec ${confidence}% de confiance.`,
    textReply: (query) =>
      `J'ai transforme votre demande en plan multimodal : ${query}. Je peux combiner voix, vision et reponses multilingues depuis cette interface.`,
  },
};

const QUICK_ACTIONS = [
  "Summarize what the camera sees",
  "Switch to Hindi voice mode",
  "Prepare a product demo script",
  "Describe the uploaded image",
];

const STATUS_TRANSLATION_KEYS = [
  "micReady",
  "micUnsupported",
  "micActive",
  "micError",
  "cameraReady",
  "cameraStopped",
  "cameraUnsupported",
  "cameraError",
  "modelReady",
  "modelError",
];

const initialMessages = [
  {
    id: 1,
    sender: "assistant",
    type: "status",
    text: LANGUAGES["en-US"].welcome,
    time: "Now",
  },
];

function App() {
  const [model, setModel] = useState(null);
  const [status, setStatus] = useState("Booting assistant systems...");
  const [language, setLanguage] = useState("en-US");
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState("");
  const [preview, setPreview] = useState(null);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [lastVisionResult, setLastVisionResult] = useState(
    "No visual analysis yet."
  );
  const [pendingVisionSource, setPendingVisionSource] = useState(null);

  const imageRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const recognitionRef = useRef(null);
  const previousPreviewRef = useRef(null);

  const content = LANGUAGES[language];
  const speechRecognition =
    typeof window !== "undefined" &&
    (window.SpeechRecognition || window.webkitSpeechRecognition);

  const addMessage = (sender, text, type = "text") => {
    setMessages((current) => [
      ...current,
      {
        id: Date.now() + Math.random(),
        sender,
        text,
        type,
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      },
    ]);
  };

  const speak = (message) => {
    if (!("speechSynthesis" in window)) {
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.lang = language;
    utterance.rate = 1;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const stopCameraStream = (nextStatus = content.cameraStopped) => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setStatus(nextStatus);
  };

  useEffect(() => {
    let active = true;

    const loadModel = async () => {
      try {
        await tf.ready();
        const loadedModel = await mobilenet.load();
        if (active) {
          setModel(loadedModel);
          setStatus(LANGUAGES["en-US"].modelReady);
        }
      } catch (error) {
        if (active) {
          setStatus(LANGUAGES["en-US"].modelError);
        }
      }
    };

    loadModel();

    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    const previousPreview = previousPreviewRef.current;
    if (
      previousPreview &&
      previousPreview !== preview &&
      previousPreview.startsWith("blob:")
    ) {
      URL.revokeObjectURL(previousPreview);
    }
    previousPreviewRef.current = preview;
  }, [preview]);

  useEffect(() => {
    return () => {
      const previousPreview = previousPreviewRef.current;
      if (previousPreview && previousPreview.startsWith("blob:")) {
        URL.revokeObjectURL(previousPreview);
      }
    };
  }, []);

  useEffect(() => {
    const translatedStatusKey = STATUS_TRANSLATION_KEYS.find(
      (key) => LANGUAGES["en-US"][key] === status ||
          LANGUAGES["hi-IN"][key] === status ||
          LANGUAGES["es-ES"][key] === status ||
          LANGUAGES["fr-FR"][key] === status
    );

    if (translatedStatusKey) {
      setStatus(content[translatedStatusKey]);
    }
  }, [content, status]);

  useEffect(() => {
    if (!pendingVisionSource || !model || !imageRef.current) {
      return;
    }

    const analyze = async () => {
      try {
        const predictions = await model.classify(imageRef.current);
        const topMatch = predictions[0];
        if (!topMatch) {
          return;
        }

        const confidence = (topMatch.probability * 100).toFixed(1);
        const messageText =
          pendingVisionSource === "capture"
            ? content.captureResult(topMatch.className, confidence)
            : content.uploadResult(topMatch.className, confidence);

        setLastVisionResult(`${topMatch.className} - ${confidence}% confidence`);
        addMessage("assistant", messageText, "vision");
        setStatus(messageText);

        if ("speechSynthesis" in window) {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(messageText);
          utterance.lang = language;
          utterance.rate = 1;
          utterance.onstart = () => setIsSpeaking(true);
          utterance.onend = () => setIsSpeaking(false);
          utterance.onerror = () => setIsSpeaking(false);
          window.speechSynthesis.speak(utterance);
        }
      } catch (error) {
        setStatus(content.modelError);
      } finally {
        setPendingVisionSource(null);
      }
    };

    analyze();
  }, [content, language, model, pendingVisionSource]);

  const submitText = (promptText) => {
    const trimmed = promptText.trim();
    if (!trimmed) {
      return;
    }

    addMessage("user", trimmed);
    const reply = content.textReply(trimmed);
    addMessage("assistant", reply);
    setStatus(reply);
    speak(reply);
    setInput("");
  };

  const handleQuickAction = (action) => {
    setInput(action);
    submitText(action);
  };

  const startListening = () => {
    if (!speechRecognition) {
      setStatus(content.micUnsupported);
      return;
    }

    const recognition = new speechRecognition();
    recognition.lang = language;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;

    recognition.onstart = () => {
      setIsListening(true);
      setStatus(content.micActive);
    };

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInput(transcript);
      addMessage("user", transcript, "voice");
      const reply = content.textReply(transcript);
      addMessage("assistant", reply);
      setStatus(content.micReady);
      speak(reply);
    };

    recognition.onerror = () => {
      setIsListening(false);
      setStatus(content.micError);
    };

    recognition.onend = () => {
      setIsListening(false);
      setStatus(content.micReady);
    };

    recognition.start();
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
  };

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(content.cameraUnsupported);
      setStatus(content.cameraUnsupported);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
      setCameraError("");
      setStatus(content.cameraReady);
    } catch (error) {
      setCameraActive(false);
      setCameraError(content.cameraError);
      setStatus(content.cameraError);
    }
  };

  const captureFrame = () => {
    if (!videoRef.current || !canvasRef.current) {
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const context = canvas.getContext("2d");
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    setPreview(canvas.toDataURL("image/png"));
    setPendingVisionSource("capture");
  };

  const handleImageUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const nextPreview = URL.createObjectURL(file);
    setPreview(nextPreview);
    setPendingVisionSource("upload");
    addMessage("user", `Uploaded ${file.name} for visual analysis.`, "upload");
  };

  const onImageLoaded = () => {
    if (model) {
      setStatus(content.modelReady);
    }
  };

  const stats = [
    { label: "Modalities", value: "Voice + Vision + Text" },
    { label: "Language", value: content.name },
    { label: "Vision", value: model ? "Online" : "Loading" },
    { label: "Camera", value: cameraActive ? "Live" : "Standby" },
  ];

  return (
    <div className="app-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      <main className="dashboard">
        <section className="hero glass-panel">
          <div className="hero-copy">
            <div className="eyebrow">Multimodal AI Assistant</div>
            <h1>Voice-first intelligence with real-time camera context.</h1>
            <p>{content.welcome}</p>

            <div className="hero-actions">
              <button
                className={`primary-button ${isListening ? "active" : ""}`}
                onClick={isListening ? stopListening : startListening}
                type="button"
              >
                {isListening ? "Stop Voice" : "Start Voice"}
              </button>
              <button
                className="secondary-button"
                onClick={() =>
                  cameraActive ? stopCameraStream(content.cameraStopped) : startCamera()
                }
                type="button"
              >
                {cameraActive ? "Stop Camera" : "Start Camera"}
              </button>
              <button
                className="ghost-button"
                onClick={isSpeaking ? stopSpeaking : () => speak(content.welcome)}
                type="button"
              >
                {isSpeaking ? "Mute Reply" : "Speak Intro"}
              </button>
            </div>
          </div>

          <div className="hero-status">
            <div className="status-badge">
              <span className="status-dot" />
              {content.subtitle}
            </div>
            <div className="stats-grid">
              {stats.map((item) => (
                <div className="stat-card" key={item.label}>
                  <span>{item.label}</span>
                  <strong>{item.value}</strong>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="workspace-grid">
          <div className="conversation-panel glass-panel">
            <div className="panel-header">
              <div>
                <p className="panel-kicker">Conversation</p>
                <h2>Assistant workspace</h2>
              </div>

              <label className="language-picker">
                <span>Language</span>
                <select
                  value={language}
                  onChange={(event) => setLanguage(event.target.value)}
                >
                  {Object.entries(LANGUAGES).map(([code, item]) => (
                    <option key={code} value={code}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="composer">
              <textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder={content.inputPlaceholder}
                rows={4}
              />
              <div className="composer-actions">
                <button
                  className="primary-button"
                  onClick={() => submitText(input)}
                  type="button"
                >
                  Send Prompt
                </button>
                <button
                  className="secondary-button"
                  onClick={() => setInput("")}
                  type="button"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="quick-actions">
              {QUICK_ACTIONS.map((action) => (
                <button
                  className="chip-button"
                  key={action}
                  onClick={() => handleQuickAction(action)}
                  type="button"
                >
                  {action}
                </button>
              ))}
            </div>

            <div className="message-list" aria-live="polite">
              {messages.map((message) => (
                <article
                  className={`message-bubble ${message.sender}`}
                  key={message.id}
                >
                  <header>
                    <strong>
                      {message.sender === "assistant" ? "Assistant" : "You"}
                    </strong>
                    <span>{message.time}</span>
                  </header>
                  <p>{message.text}</p>
                </article>
              ))}
            </div>
          </div>

          <div className="side-panel">
            <div className="glass-panel control-panel">
              <div className="panel-header">
                <div>
                  <p className="panel-kicker">Vision</p>
                  <h2>Camera and uploads</h2>
                </div>
              </div>

              <div className="camera-frame">
                {cameraActive ? (
                  <video autoPlay muted playsInline ref={videoRef} />
                ) : preview ? (
                  <img
                    alt="Assistant preview"
                    className="preview-image"
                    onLoad={onImageLoaded}
                    ref={imageRef}
                    src={preview}
                  />
                ) : (
                  <div className="empty-state">
                    <span>Live camera or upload preview will appear here.</span>
                  </div>
                )}
                {preview && cameraActive ? (
                  <img
                    alt="Hidden analysis frame"
                    className="sr-only-image"
                    onLoad={onImageLoaded}
                    ref={imageRef}
                    src={preview}
                  />
                ) : null}
              </div>

              <canvas className="hidden-canvas" ref={canvasRef} />

              <div className="vision-actions">
                <button
                  className="secondary-button"
                  disabled={!cameraActive}
                  onClick={captureFrame}
                  type="button"
                >
                  Capture Frame
                </button>
                <label className="upload-button">
                  <input
                    accept="image/*"
                    onChange={handleImageUpload}
                    type="file"
                  />
                  Upload Image
                </label>
              </div>

              <div className="vision-result">
                <span>Latest vision result</span>
                <strong>{lastVisionResult}</strong>
              </div>

              {cameraError ? <p className="error-text">{cameraError}</p> : null}
            </div>

            <div className="glass-panel status-panel">
              <div className="panel-header">
                <div>
                  <p className="panel-kicker">Operations</p>
                  <h2>Live system telemetry</h2>
                </div>
              </div>

              <div className="status-stack">
                <div className="status-row">
                  <span>Assistant status</span>
                  <strong>{status}</strong>
                </div>
                <div className="status-row">
                  <span>Voice engine</span>
                  <strong>{speechRecognition ? "Browser speech API" : "Unavailable"}</strong>
                </div>
                <div className="status-row">
                  <span>Speech output</span>
                  <strong>{isSpeaking ? "Responding aloud" : "Idle"}</strong>
                </div>
                <div className="status-row">
                  <span>Privacy mode</span>
                  <strong>On-device vision processing</strong>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;


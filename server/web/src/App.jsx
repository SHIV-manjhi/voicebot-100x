import { useRef, useState } from "react";

export default function App() {
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [answer, setAnswer] = useState("");

  const startRecording = async () => {
    setTranscript("");
    setAnswer("");

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

    const mr = new MediaRecorder(stream);
    chunksRef.current = [];

    mr.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };

    mr.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunksRef.current, { type: "audio/webm" });
      await sendToBackend(blob);
    };

    mediaRecorderRef.current = mr;
    mr.start();
    setRecording(true);
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  const sendToBackend = async (blob) => {
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("audio", blob, "audio.webm");

      // backend local URL
      const r = await fetch("http://localhost:8080/api/voice", {
        method: "POST",
        body: fd
      });

      const data = await r.json();

      setTranscript(data.transcript || "");
      setAnswer(data.answerText || "");

      if (data.audioBase64) {
        const audio = new Audio(`data:audio/mpeg;base64,${data.audioBase64}`);
        await audio.play();
      }
    } catch (err) {
      alert("Error: " + err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ maxWidth: 720, margin: "40px auto", fontFamily: "system-ui" }}>
      <h2>100x Voicebot Demo</h2>
      <p>Press Start → ask an interview question → Stop.</p>

      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        {!recording ? (
          <button disabled={busy} onClick={startRecording} style={{ padding: "10px 14px" }}>
            🎙️ Start
          </button>
        ) : (
          <button onClick={stopRecording} style={{ padding: "10px 14px" }}>
            ⏹ Stop
          </button>
        )}
        {busy && <span>Processing…</span>}
      </div>

      <div style={{ marginTop: 24 }}>
        <h4>Transcript</h4>
        <div style={{ padding: 12, background: "#f4f4f4", borderRadius: 8, minHeight: 50 }}>
          {transcript || "—"}
        </div>
      </div>

      <div style={{ marginTop: 16 }}>
        <h4>Answer</h4>
        <div style={{ padding: 12, background: "#f4f4f4", borderRadius: 8, minHeight: 80 }}>
          {answer || "—"}
        </div>
      </div>
    </div>
  );
}

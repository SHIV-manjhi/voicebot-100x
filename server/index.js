import "dotenv/config";
import express from "express";
import cors from "cors";
import multer from "multer";
import fs from "fs";
import OpenAI from "openai";

const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({ dest: "uploads/" });

// Official SDK: npm install openai
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// IMPORTANT: customize this to "you"
const SYSTEM_PROMPT = `
I am Shiv Shankar Manjhi, a 2nd-year M.Tech Computer Science student at IIT (ISM) Dhanbad.
I built a portfolio website using HTML, CSS, and Bootstrap, as well as a Student Result Management System and a Library Management System using C++.
My superpower is technical debugging and problem-solving in C++, Data Structures, and Operating Systems.
My growth areas include expanding my full-stack development skills and deepening my knowledge of system design.
I answer naturally, reflecting my experience as a Teaching Assistant for the DBMS lab and my preparation for technical roles at companies like Maruti Suzuki and Infosys.
`;

app.get("/health", (_, res) => res.json({ ok: true }));

app.post("/api/voice", upload.single("audio"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Missing audio file" });

    const audioPath = req.file.path;

    // 1) Speech-to-text (Whisper or newer transcribe models)
    // Docs: Speech-to-text guide
    const stt = await client.audio.transcriptions.create({
      file: fs.createReadStream(audioPath),
      model: "whisper-1" // also supports gpt-4o-mini-transcribe / gpt-4o-transcribe
    });

    const transcript = (stt.text || "").trim();

    // 2) ChatGPT response (Responses API)
    const resp = await client.responses.create({
      model: "gpt-4.1-mini",
      input: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: transcript || "I didn't catch that. Please repeat." }
      ]
    });

    const answerText = (resp.output_text || "").trim();

    // 3) Text-to-speech (TTS)
    const tts = await client.audio.speech.create({
      model: "gpt-4o-mini-tts",
      voice: "alloy",
      input: answerText
    });

    const buffer = Buffer.from(await tts.arrayBuffer());
    const audioBase64 = buffer.toString("base64");

    // cleanup
    fs.unlinkSync(audioPath);

    res.json({ transcript, answerText, audioBase64 });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Server failed", detail: String(e?.message || e) });
  }
});

app.listen(process.env.PORT || 8080, () => {
  console.log("✅ Server running on port", process.env.PORT || 8080);
});

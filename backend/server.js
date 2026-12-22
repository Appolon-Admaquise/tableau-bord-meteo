import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const GEO_API = ["https://", "geocoding-api.", "open-meteo.com", "/v1/search"].join("");
const WEATHER_API = ["https://", "api.", "open-meteo.com", "/v1/forecast"].join("");

// Initialisation sécurisée de l'Agent IA avec ta clé cachée dans .env
const ai = process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "ta_cle_api_secrete_ici"
    ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
    : null;

// 1. Route météo sécurisée
app.get("/api/meteo", async (req, res) => {
    const city = (req.query.city || "").trim();

    if (!city) {
        return res.status(400).json({ error: "Veuillez fournir le nom d'une ville." });
    }

    try {
        const geoUrl = `${GEO_API}?name=${encodeURIComponent(city)}&count=1&language=fr&format=json`;
        const geoRes = await fetch(geoUrl);
        const geoData = await geoRes.json();

        if (!geoData.results || geoData.results.length === 0) {
            return res.status(404).json({ error: "Ville introuvable." });
        }

        const place = geoData.results[0];

        const weatherUrl = `${WEATHER_API}?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,is_day&hourly=temperature_2m,precipitation_probability,weather_code,uv_index&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max&timezone=auto&forecast_days=7`;
        const weatherRes = await fetch(weatherUrl);
        const weatherData = await weatherRes.json();

        res.json({ place, data: weatherData });
    } catch (error) {
        console.error("Erreur serveur :", error);
        res.status(500).json({ error: "Erreur interne du serveur météo." });
    }
});

// 2. Route Agent IA décisionnel avec bascule automatique de modèle
app.post("/api/conseil-ia", async (req, res) => {
    const { city, question, weatherSummary } = req.body || {};

    if (!city || !weatherSummary) {
        return res.status(400).json({ error: "Données météo manquantes pour l'analyse IA." });
    }

    if (!ai) {
        return res.status(503).json({
            error: "Clé API IA non configurée dans backend/.env (GEMINI_API_KEY)."
        });
    }

    const prompt = `Tu es un assistant expert en analyse météorologique et aide à la décision (agriculture, navigation, logistique et événements).
Voici les données météo réelles actuelles pour ${city} :
${JSON.stringify(weatherSummary)}

Question de l'utilisateur : "${question || "Quelle décision ou précaution recommandes-tu aujourd'hui ?"}"

Donne une réponse claire, structurée en 3 points courts (Recommandation principale, Risques à surveiller, Meilleur créneau), en français.`;

    const modelsToTry = [
        "models/gemini-3.5-flash-lite",
        "models/gemini-3.5-flash",
        "models/gemini-3.1-flash-lite"
    ];


    let lastError = null;

    for (const modelName of modelsToTry) {
        try {
            const response = await ai.models.generateContent({
                model: modelName,
                contents: prompt
            });
            return res.json({ advice: response.text, model: modelName });
        } catch (error) {
            console.warn(`Modèle ${modelName} indisponible :`, error.message);
            lastError = error;
        }
    }

    console.error("Erreur Agent IA finale :", lastError);
    res.status(500).json({
        error: lastError?.message || "Impossible de générer l'analyse IA pour le moment."
    });
});
app.get("/api/models", async (req, res) => {
    try {
        const list = await ai.models.list();
        const names = [];
        for await (const m of list) {
            names.push(m.name);
        }
        res.json({ models: names });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Maintenir le processus Node actif sous Windows
app.listen(PORT, "0.0.0.0", () => {
    console.log(`✅ Serveur Backend + Agent IA actif sur http://localhost:${PORT}`);
});

// Maintenir le processus Node actif sous Windows
setInterval(() => {}, 3600000);


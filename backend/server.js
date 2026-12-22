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

const ai = process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "ta_cle_api_secrete_ici"
    ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
    : null;

// Configuration Freemium (3 essais gratuits par jour par adresse IP)
const FREE_DAILY_LIMIT = 3;
const usageTracker = new Map();

function getValidProCodes() {
    const raw = process.env.PRO_ACCESS_CODES || "METEO-PRO-2026";
    return raw
        .split(",")
        .map((c) => c.trim().toUpperCase())
        .filter(Boolean);
}

function isProUser(code) {
    if (!code || typeof code !== "string") return false;
    return getValidProCodes().includes(code.trim().toUpperCase());
}

function checkAndIncrementFreeQuota(ip) {
    const today = new Date().toISOString().slice(0, 10);
    const key = `${ip}_${today}`;
    const currentCount = usageTracker.get(key) || 0;

    if (currentCount >= FREE_DAILY_LIMIT) {
        return { allowed: false, remaining: 0 };
    }

    const nextCount = currentCount + 1;
    usageTracker.set(key, nextCount);
    return { allowed: true, remaining: FREE_DAILY_LIMIT - nextCount };
}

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

// 2. Route de vérification d'un Code d'accès Pro
app.post("/api/verify-pro", (req, res) => {
    const { proCode } = req.body || {};
    if (isProUser(proCode)) {
        return res.json({ valid: true, message: "Accès Pro illimité activé !" });
    }
    return res.status(401).json({ valid: false, error: "Code d'accès Pro invalide." });
});

// 3. Route Agent IA décisionnel avec protection Freemium
app.post("/api/conseil-ia", async (req, res) => {
    const { city, question, weatherSummary, proCode } = req.body || {};

    if (!city || !weatherSummary) {
        return res.status(400).json({ error: "Données météo manquantes pour l'analyse IA." });
    }

    if (!ai) {
        return res.status(503).json({
            error: "Clé API IA non configurée dans backend/.env (GEMINI_API_KEY)."
        });
    }

    const proActive = isProUser(proCode);
    let remainingFree = "illimité";

    if (!proActive) {
        const clientIp = req.headers["x-forwarded-for"]?.split(",")[0] || req.socket.remoteAddress || "local";
        const quota = checkAndIncrementFreeQuota(clientIp);

        if (!quota.allowed) {
            return res.status(402).json({
                limitReached: true,
                remaining: 0,
                error: "Vous avez utilisé vos 3 analyses IA gratuites du jour. Entrez un Code Pro pour un accès illimité."
            });
        }
        remainingFree = quota.remaining;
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
            return res.json({
                advice: response.text,
                isPro: proActive,
                remaining: remainingFree
            });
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

app.listen(PORT, "0.0.0.0", () => {
    console.log(`✅ Serveur Backend + Freemium + Agent IA actif sur http://localhost:${PORT}`);
});

setInterval(() => {}, 3600000);

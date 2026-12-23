"use strict";

/* ==========================================
   1. SÉLECTION DES ÉLÉMENTS HTML
========================================== */
const elements = {
    form: document.getElementById("weatherForm"),
    cityInput: document.getElementById("city"),
    searchButton: document.getElementById("searchButton"),
    focusSearchBtn: document.getElementById("focusSearchBtn"),
    geoLocateBtn: document.getElementById("geoLocateBtn"),
    errorMessage: document.getElementById("error-message"),
    loading: document.getElementById("loading"),
    loadingText: document.getElementById("loadingText"),
    weatherCard: document.getElementById("weatherCard"),
    celestialBody: document.getElementById("celestialBody"),
    coldBadge: document.getElementById("coldBadge"),
    smartTip: document.getElementById("smartTip"),

    // Favoris & Navigation
    toggleFavBtn: document.getElementById("toggleFavBtn"),
    favoritesBar: document.getElementById("favoritesBar"),
    favDots: document.getElementById("favDots"),
    prevFavBtn: document.getElementById("prevFavBtn"),
    nextFavBtn: document.getElementById("nextFavBtn"),

    // Partage
    shareWeatherBtn: document.getElementById("shareWeatherBtn"),
    shareBtnText: document.getElementById("shareBtnText"),

    // Toggle Unité
    unitToggle: document.getElementById("unitToggle"),
    labelC: document.getElementById("labelC"),
    labelF: document.getElementById("labelF"),

    // Panneau gauche
    cityName: document.getElementById("cityName"),
    currentDate: document.getElementById("currentDate"),
    sunriseTime: document.getElementById("sunriseTime"),
    sunsetTime: document.getElementById("sunsetTime"),
    temperature: document.getElementById("temperatureValue"),
    conditionIcon: document.getElementById("conditionIcon"),
    conditionText: document.getElementById("conditionText"),
    updatedText: document.getElementById("updatedText"),

    // Onglets & Vues Prévisions (Horaires vs 7 Jours)
    forecastTitle: document.getElementById("forecastTitle"),
    tabHourly: document.getElementById("tabHourly"),
    tabDaily: document.getElementById("tabDaily"),
    hourlyView: document.getElementById("hourlyView"),
    dailyView: document.getElementById("dailyView"),
    hourlyGrid: document.getElementById("hourlyGrid"),
    hourlyProbs: document.getElementById("hourlyProbs"),
    rainAreaChart: document.getElementById("rainAreaChart"),

    // 6 Cartes de détails
    humidityValue: document.getElementById("humidityValue"),
    humidityStatus: document.getElementById("humidityStatus"),
    humBar1: document.getElementById("humBar1"),
    humBar2: document.getElementById("humBar2"),
    humBar3: document.getElementById("humBar3"),

    windValue: document.getElementById("windValue"),
    windArc: document.getElementById("windArc"),

    precipValue: document.getElementById("precipValue"),
    precipBars: document.getElementById("precipBars"),

    uvValue: document.getElementById("uvValue"),
    uvStatus: document.getElementById("uvStatus"),
    uvBars: document.getElementById("uvBars"),

    feelsLikeValue: document.getElementById("feelsLikeValue"),
    feelsLikeBar: document.getElementById("feelsLikeBar"),

    rainChanceValue: document.getElementById("rainChanceValue"),
    rainChanceBar: document.getElementById("rainChanceBar")
};

/* ==========================================
   2. CONFIGURATION & ÉTAT
========================================== */
const CONFIG = {
    API_GEOCODING: ["https://", "geocoding-api.", "open-meteo.com", "/v1/search"].join(""),
    API_REVERSE_GEO: ["https://", "nominatim.", "openstreetmap.org", "/reverse"].join(""),
    API_WEATHER: ["https://", "api.", "open-meteo.com", "/v1/forecast"].join(""),
    DEFAULT_CITY: "Jacmel",
    STORAGE_KEY: "meteo_favorite_cities_v1",
    REQUEST_TIMEOUT: 12000
};

let isLoading = false;
let isFahrenheit = false;
let lastWeatherPayload = null;
let favoriteCities = loadFavorites();

function loadFavorites() {
    try {
        const saved = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEY));
        if (Array.isArray(saved) && saved.length > 0) {
            return saved;
        }
    } catch {
        // Ignorer si localStorage est indisponible
    }
    return ["Jacmel", "Paris", "Montréal"];
}

function saveFavorites() {
    try {
        localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(favoriteCities));
    } catch {
        // Ignorer
    }
}

/* ==========================================
   3. DICTIONNAIRE MÉTÉOROLOGIQUE & CONSEILS
========================================== */
const WEATHER_CONDITIONS = {
    0: { description: "Ensoleillé", icon: "☀️" },
    1: { description: "Plutôt ensoleillé", icon: "🌤️" },
    2: { description: "Partiellement nuageux", icon: "⛅" },
    3: { description: "Couvert", icon: "☁️" },
    45: { description: "Brouillard", icon: "🌫️" },
    48: { description: "Brouillard givrant", icon: "🌫️" },
    51: { description: "Bruine légère", icon: "🌦️" },
    53: { description: "Bruine modérée", icon: "🌦️" },
    55: { description: "Forte bruine", icon: "🌧️" },
    61: { description: "Pluie légère", icon: "🌧️" },
    63: { description: "Pluie modérée", icon: "🌧️" },
    65: { description: "Forte pluie", icon: "⛈️" },
    71: { description: "Neige légère", icon: "❄️" },
    73: { description: "Neige modérée", icon: "❄️" },
    75: { description: "Forte neige", icon: "🌨️" },
    80: { description: "Averses", icon: "🌦️" },
    81: { description: "Fortes averses", icon: "🌧️" },
    82: { description: "Averses violentes", icon: "⛈️" },
    95: { description: "Orage", icon: "⛈️" },
    96: { description: "Orage avec grêle", icon: "⛈️" },
    99: { description: "Fort orage", icon: "⛈️" }
};

function getWeatherCondition(code) {
    return WEATHER_CONDITIONS[code] || { description: "Variable", icon: "🌤️" };
}

function getSmartTip(tempC, rainProb, uv, isNight, code) {
    if ([95, 96, 99].includes(code)) {
        return "⚡ Orages signalés : privilégiez les activités à l'intérieur.";
    }
    if ([71, 73, 75, 77, 85, 86].includes(code) || tempC <= 0) {
        return "🧣 Températures glaciales : couvrez-vous chaudement avant de sortir.";
    }
    if (rainProb >= 50 || [51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) {
        return "☔ N'oubliez pas votre parapluie aujourd'hui !";
    }
    if (!isNight && uv >= 6) {
        return "🕶️ Indice UV élevé : pensez aux lunettes de soleil et à la protection solaire.";
    }
    if (tempC >= 30) {
        return "💧 Forte chaleur : pensez à bien vous hydrater tout au long de la journée.";
    }
    if (isNight) {
        return "🌙 Soirée calme : profitez d'une atmosphère paisible ce soir.";
    }
    return "✨ Conditions agréables : idéale journée pour sortir et profiter du plein air.";
}

function convertTemp(celsius) {
    if (isFahrenheit) {
        return Math.round((celsius * 9) / 5 + 32);
    }
    return Math.round(celsius);
}

// Animation fluide du compteur de température
function animateTemperature(element, targetValue) {
    const startValue = parseInt(element.textContent, 10);
    if (isNaN(startValue) || startValue === targetValue) {
        element.textContent = targetValue;
        return;
    }

    const duration = 380;
    const startTime = performance.now();

    function step(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(startValue + (targetValue - startValue) * eased);
        element.textContent = current;
        if (progress < 1) {
            requestAnimationFrame(step);
        }
    }

    requestAnimationFrame(step);
}

/* ==========================================
   4. GESTION DES FAVORIS (UI & NAVIGATION)
========================================== */
function renderFavoritesUI(activeCityName = "") {
    const normalizedActive = activeCityName.toLowerCase();
    const isCurrentFav = favoriteCities.some((c) => c.toLowerCase() === normalizedActive);

    elements.toggleFavBtn.classList.toggle("is-fav", isCurrentFav);
    elements.toggleFavBtn.setAttribute(
        "aria-label",
        isCurrentFav ? "Retirer des favoris" : "Ajouter aux favoris"
    );

    elements.favDots.innerHTML = favoriteCities
        .map((city) => {
            const active = city.toLowerCase() === normalizedActive ? "active" : "";
            return `<button type="button" class="dot ${active}" data-fav-city="${city}" title="${city}"></button>`;
        })
        .join("");

    elements.favoritesBar.innerHTML = favoriteCities
        .map((city) => {
            const active = city.toLowerCase() === normalizedActive ? "active" : "";
            return `
                <div class="fav-chip ${active}">
                    <button type="button" data-fav-city="${city}">${city}</button>
                    ${
                        favoriteCities.length > 1
                            ? `<button type="button" class="remove-fav" data-remove-city="${city}" title="Supprimer ${city}">×</button>`
                            : ""
                    }
                </div>
            `;
        })
        .join("");
}

function toggleCurrentCityFavorite() {
    if (!lastWeatherPayload) return;
    const city = lastWeatherPayload.place.name;
    const index = favoriteCities.findIndex((c) => c.toLowerCase() === city.toLowerCase());

    if (index >= 0) {
        if (favoriteCities.length > 1) {
            favoriteCities.splice(index, 1);
        }
    } else {
        favoriteCities.push(city);
    }

    saveFavorites();
    renderFavoritesUI(city);
}

function navigateFavorites(direction) {
    if (!lastWeatherPayload || favoriteCities.length === 0) return;
    const currentCity = lastWeatherPayload.place.name.toLowerCase();
    let idx = favoriteCities.findIndex((c) => c.toLowerCase() === currentCity);

    if (idx === -1) {
        idx = 0;
    } else {
        idx = (idx + direction + favoriteCities.length) % favoriteCities.length;
    }

    searchWeather(favoriteCities[idx]);
}

/* ==========================================
   5. UTILITAIRES API & UI
========================================== */
function buildURL(baseURL, parameters) {
    const url = new URL(baseURL);
    Object.entries(parameters).forEach(([key, value]) => {
        url.searchParams.set(key, value);
    });
    return url.toString();
}

function showError(message = "") {
    elements.errorMessage.textContent = message;
    elements.errorMessage.hidden = !message;
}

function setLoading(status, label = "") {
    isLoading = status;
    elements.loading.hidden = !status;
    elements.loadingText.textContent = label || "Chargement en cours…";
    elements.searchButton.disabled = status;
    elements.cityInput.disabled = status;
    if (elements.geoLocateBtn) elements.geoLocateBtn.disabled = status;
    elements.weatherCard.setAttribute("aria-busy", String(status));
}

async function fetchData(url) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), CONFIG.REQUEST_TIMEOUT);

    try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) {
            throw new Error("Erreur de communication avec le serveur.");
        }
        return await response.json();
    } finally {
        clearTimeout(timeout);
    }
}

async function getCityCoordinates(city) {
    const url = buildURL(CONFIG.API_GEOCODING, {
        name: city,
        count: 1,
        language: "fr",
        format: "json"
    });

    const data = await fetchData(url);
    if (!data.results || data.results.length === 0) {
        throw new Error("Ville introuvable. Vérifiez son orthographe.");
    }
    return data.results[0];
}

async function getReverseCityName(latitude, longitude) {
    try {
        const url = buildURL(CONFIG.API_REVERSE_GEO, {
            lat: latitude,
            lon: longitude,
            format: "json",
            "accept-language": "fr"
        });
        const data = await fetchData(url);
        const addr = data.address || {};
                const name =
            addr.village ||
            addr.hamlet ||
            addr.suburb ||
            addr.town ||
            addr.city ||
            addr.municipality ||
            "Ma position";
        const country = addr.country || "";
        return { name, country, latitude, longitude };
    } catch {
        return { name: "Ma position", country: "", latitude, longitude };
    }
}

async function getWeatherData(latitude, longitude) {
    const url = buildURL(CONFIG.API_WEATHER, {
        latitude,
        longitude,
        current: "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,is_day",
        hourly: "temperature_2m,precipitation_probability,weather_code,uv_index",
        daily: "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max",
        timezone: "auto",
        forecast_days: 7
    });

    const data = await fetchData(url);
    if (!data.current || !data.hourly || !data.daily) {
        throw new Error("Données météorologiques indisponibles.");
    }
    return data;
}

/* ==========================================
   6. RENDU HORAIRE & PRÉVISIONS 7 JOURS
========================================== */
function renderHourlyForecast(hourly, currentTimeStr) {
    let startIndex = hourly.time.findIndex((t) => t >= currentTimeStr.slice(0, 13));
    if (startIndex === -1) startIndex = 0;

    const sliceCount = 8;
    const hours = [];

    for (let i = 0; i < sliceCount; i++) {
        const idx = startIndex + i;
        if (idx >= hourly.time.length) break;

        const timeLabel = i === 0 ? "Maint." : hourly.time[idx].slice(11, 16);
        const temp = convertTemp(hourly.temperature_2m[idx]);
        const prob = hourly.precipitation_probability[idx] ?? 0;
        const cond = getWeatherCondition(hourly.weather_code[idx]);

        hours.push({ timeLabel, temp, prob, icon: cond.icon });
    }

    elements.hourlyGrid.innerHTML = hours
        .map(
            (h) => `
            <div class="hour-col">
                <span class="hour-time">${h.timeLabel}</span>
                <span class="hour-icon">${h.icon}</span>
                <span class="hour-temp">${h.temp}°</span>
            </div>
        `
        )
        .join("");

    elements.hourlyProbs.innerHTML = hours
        .map((h) => `<span>${h.prob}%</span>`)
        .join("");

    const width = 700;
    const height = 60;
    const stepX = width / (hours.length - 1 || 1);

    const points = hours.map((h, index) => {
        const x = index * stepX;
        const y = height - 6 - (Math.min(100, Math.max(5, h.prob)) / 100) * 46;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
    });

    const polygonPoints = `0,${height} ${points.join(" ")} ${width},${height}`;
    const polylinePoints = points.join(" ");

    elements.rainAreaChart.innerHTML = `
        <polygon points="${polygonPoints}" fill="#5B9CE6" fill-opacity="0.85" />
        <polyline points="${polylinePoints}" fill="none" stroke="#3B82F6" stroke-width="2" />
    `;
}

function renderDailyForecast(daily) {
    const daysCount = Math.min(7, daily.time.length);
    const cards = [];

    for (let i = 0; i < daysCount; i++) {
        const dateObj = new Date(`${daily.time[i]}T12:00:00`);
        const dayName =
            i === 0
                ? "Auj."
                : dateObj.toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", "");
        const cond = getWeatherCondition(daily.weather_code[i]);
        const maxT = convertTemp(daily.temperature_2m_max[i]);
        const minT = convertTemp(daily.temperature_2m_min[i]);
        const rainProb = daily.precipitation_probability_max[i] ?? 0;

        cards.push(`
            <div class="day-card">
                <span class="day-name">${dayName}</span>
                <span class="day-icon" title="${cond.description}">${cond.icon}</span>
                <div class="day-temps">${maxT}°<span>${minT}°</span></div>
                <span class="day-rain">💧 ${rainProb}%</span>
            </div>
        `);
    }

    elements.dailyView.innerHTML = cards.join("");
}

/* ==========================================
   7. AFFICHAGE COMPLET DU TABLEAU DE BORD
========================================== */
function displayWeather(place, data) {
    lastWeatherPayload = { place, data };

    const { current, hourly, daily } = data;
    const condition = getWeatherCondition(current.weather_code);
    const isNight = current.is_day === 0;
    const code = current.weather_code;
    const tempC = current.temperature_2m;

    // 1. Thème visuel dynamique (Soleil, Nuages, Pluie, Neige, Nuit)
    let themeClass = "theme-sunny";
    if ([71, 73, 75, 77, 85, 86].includes(code) || tempC <= 0) {
        themeClass = "theme-snow";
    } else if ([51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99].includes(code)) {
        themeClass = "theme-rainy";
    } else if (isNight) {
        themeClass = "theme-night";
    } else if ([2, 3, 45, 48].includes(code)) {
        themeClass = "theme-cloudy";
    }

    elements.weatherCard.classList.remove("theme-sunny", "theme-cloudy", "theme-rainy", "theme-snow", "theme-night");
    elements.weatherCard.classList.add(themeClass);

    if (elements.coldBadge) {
        elements.coldBadge.hidden = tempC > 0;
    }

    if (elements.celestialBody) {
        elements.celestialBody.setAttribute("fill", isNight ? "#F1F5F9" : "#F6B945");
        elements.celestialBody.setAttribute("opacity", (themeClass === "theme-rainy" || themeClass === "theme-snow") ? "0.25" : "1");
    }

    // 2. Panneau gauche
    elements.cityName.textContent = place.country
        ? `${place.name}, ${place.country}`
        : place.name;

    renderFavoritesUI(place.name);

    const nowDate = new Date(current.time);
    elements.currentDate.textContent = nowDate.toLocaleDateString("fr-FR", {
        weekday: "long",
        day: "numeric",
        month: "short"
    });

    elements.sunriseTime.textContent = daily.sunrise[0].slice(11, 16);
    elements.sunsetTime.textContent = daily.sunset[0].slice(11, 16);

    animateTemperature(elements.temperature, convertTemp(tempC));
    elements.conditionIcon.textContent = isNight && code <= 1 ? "🌙" : condition.icon;
    elements.conditionText.textContent = condition.description;

    elements.updatedText.textContent = `Actualisé à ${nowDate.toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit"
    })} (heure locale)`;

    // 3. Prévisions horaires & 7 jours
    renderHourlyForecast(hourly, current.time);
    renderDailyForecast(daily);

    // 4. Carte Humidité
    const hum = Math.round(current.relative_humidity_2m);
    elements.humidityValue.textContent = `${hum}%`;
    elements.humidityStatus.textContent = hum < 40 ? "faible" : hum <= 70 ? "normal" : "élevé";

    elements.humBar1.style.width = hum > 0 ? "100%" : "0%";
    elements.humBar2.style.width = hum > 40 ? "100%" : "0%";
    elements.humBar3.style.width = hum > 70 ? `${Math.min(100, ((hum - 70) / 30) * 100)}%` : "0%";

    // 5. Carte Vent
    const windSpeed = Math.round(current.wind_speed_10m);
    elements.windValue.textContent = `${windSpeed} km/h`;
    const windRatio = Math.min(1, windSpeed / 60);
    elements.windArc.style.strokeDashoffset = (141 * (1 - windRatio)).toFixed(1);

    // 6. Carte Précipitations
    const precip = Number(current.precipitation || 0);
    elements.precipValue.textContent = `${precip.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} mm`;
    elements.precipBars.querySelectorAll(".fill").forEach((bar, i) => {
        const threshold = i * 2;
        bar.style.width = precip > threshold ? "100%" : i === 0 && precip === 0 ? "15%" : "0%";
    });

    // 7. Carte Indice UV
    const currentHourIdx = Math.max(0, hourly.time.findIndex((t) => t >= current.time.slice(0, 13)));
    const uv = Math.round(hourly.uv_index[currentHourIdx] ?? daily.uv_index_max[0] ?? 0);
    elements.uvValue.textContent = uv;
    elements.uvStatus.textContent =
        uv <= 2 ? "faible" : uv <= 5 ? "modéré" : uv <= 7 ? "élevé" : uv <= 10 ? "très élevé" : "extrême";

    const uvRanges = [2, 5, 7, 10, 15];
    elements.uvBars.querySelectorAll(".fill").forEach((bar, i) => {
        const prevMax = i === 0 ? 0 : uvRanges[i - 1];
        if (uv > uvRanges[i]) {
            bar.style.width = "100%";
        } else if (uv > prevMax) {
            bar.style.width = `${((uv - prevMax) / (uvRanges[i] - prevMax)) * 100}%`;
        } else {
            bar.style.width = "0%";
        }
    });

    // 8. Carte Température ressentie
    const feelsLikeC = current.apparent_temperature;
    elements.feelsLikeValue.textContent = `${convertTemp(feelsLikeC)}°`;
    const feelsPercent = Math.min(100, Math.max(0, (feelsLikeC / 50) * 100));
    elements.feelsLikeBar.style.width = `${feelsPercent}%`;

    // 9. Carte Risque de pluie & Conseil intelligent
    const rainChance = hourly.precipitation_probability[currentHourIdx] ?? daily.precipitation_probability_max[0] ?? 0;
    elements.rainChanceValue.textContent = `${rainChance}%`;
    elements.rainChanceBar.style.width = `${Math.min(100, Math.max(0, rainChance))}%`;

    if (elements.smartTip) {
        elements.smartTip.textContent = getSmartTip(tempC, rainChance, uv, isNight, code);
    }
}

/* ==========================================
   8. RECHERCHE, GÉOLOCALISATION & INTERACTIONS
========================================== */
async function searchWeather(city) {
    if (isLoading) return;
    const searchedCity = city.trim();

    if (!searchedCity) {
        showError("Veuillez entrer le nom d'une ville.");
        elements.cityInput.focus();
        return;
    }

    showError("");
    setLoading(true, `Recherche de la météo à ${searchedCity}…`);

    try {
        const place = await getCityCoordinates(searchedCity);
        const weatherData = await getWeatherData(place.latitude, place.longitude);
        displayWeather(place, weatherData);
    } catch (error) {
        console.error("Erreur météo :", error);
        showError(
            error.name === "AbortError"
                ? "La recherche a pris trop de temps. Réessayez."
                : error.message || "Impossible de récupérer la météo."
        );
    } finally {
        setLoading(false);
    }
}

function searchByGeolocation() {
    if (isLoading) return;
    if (!("geolocation" in navigator)) {
        showError("La géolocalisation n'est pas prise en charge par votre navigateur.");
        return;
    }

    showError("");
    setLoading(true, "Détection de votre position actuelle…");

    navigator.geolocation.getCurrentPosition(
        async (position) => {
            try {
                const { latitude, longitude } = position.coords;
                const place = {
                    name: "Ma position",
                    country: "",
                    latitude,
                    longitude
                };
                const weatherData = await getWeatherData(latitude, longitude);
                displayWeather(place, weatherData);
            } catch (error) {
                showError("Impossible de récupérer la météo pour votre position.");
            } finally {
                setLoading(false);
            }
        },
        () => {
            setLoading(false);
            showError("Accès à la position refusé. Recherchez une ville manuellement.");
        },
        {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 0
        }
    );
}


// Événements
elements.form.addEventListener("submit", (event) => {
    event.preventDefault();
    searchWeather(elements.cityInput.value);
});

if (elements.geoLocateBtn) {
    elements.geoLocateBtn.addEventListener("click", searchByGeolocation);
}

document.addEventListener("click", (event) => {
    const removeBtn = event.target.closest("[data-remove-city]");
    if (removeBtn) {
        const cityToRemove = removeBtn.dataset.removeCity;
        favoriteCities = favoriteCities.filter((c) => c.toLowerCase() !== cityToRemove.toLowerCase());
        saveFavorites();
        renderFavoritesUI(lastWeatherPayload ? lastWeatherPayload.place.name : "");
        return;
    }

    const favBtn = event.target.closest("[data-fav-city]");
    if (favBtn) {
        const city = favBtn.dataset.favCity;
        elements.cityInput.value = city;
        searchWeather(city);
    }
});

elements.toggleFavBtn.addEventListener("click", toggleCurrentCityFavorite);
elements.prevFavBtn.addEventListener("click", () => navigateFavorites(-1));
elements.nextFavBtn.addEventListener("click", () => navigateFavorites(1));

elements.tabHourly.addEventListener("click", () => {
    elements.tabHourly.classList.add("active");
    elements.tabHourly.setAttribute("aria-selected", "true");
    elements.tabDaily.classList.remove("active");
    elements.tabDaily.setAttribute("aria-selected", "false");
    elements.forecastTitle.textContent = "Prochaines heures";
    elements.hourlyView.hidden = false;
    elements.dailyView.hidden = true;
});

elements.tabDaily.addEventListener("click", () => {
    elements.tabDaily.classList.add("active");
    elements.tabDaily.setAttribute("aria-selected", "true");
    elements.tabHourly.classList.remove("active");
    elements.tabHourly.setAttribute("aria-selected", "false");
    elements.forecastTitle.textContent = "Prévisions sur 7 jours";
    elements.hourlyView.hidden = true;
    elements.dailyView.hidden = false;
});

elements.shareWeatherBtn.addEventListener("click", () => {
    if (!lastWeatherPayload) return;
    const { place, data } = lastWeatherPayload;
    const unit = isFahrenheit ? "°F" : "°C";
    const temp = convertTemp(data.current.temperature_2m);
    const cond = getWeatherCondition(data.current.weather_code).description;
    const isLocalFile = window.location.protocol === "file:";
    const pageUrl = isLocalFile ? "" : ` — ${window.location.href}`;
    const summary = `Météo à ${place.name} : ${temp}${unit} (${cond}) 🌤️${pageUrl}`;

    // Méthode fiable compatible file:/// et https:// sans faire planter Chrome
    const tempInput = document.createElement("textarea");
    tempInput.value = summary;
    tempInput.setAttribute("readonly", "");
    tempInput.style.position = "fixed";
    tempInput.style.opacity = "0";
    document.body.appendChild(tempInput);
    tempInput.select();

    try {
        document.execCommand("copy");
        elements.shareBtnText.textContent = "Bulletin copié !";
        elements.shareWeatherBtn.style.backgroundColor = "#10B981";
        elements.shareWeatherBtn.style.color = "#FFFFFF";

        setTimeout(() => {
            elements.shareBtnText.textContent = "Partager";
            elements.shareWeatherBtn.style.backgroundColor = "";
            elements.shareWeatherBtn.style.color = "";
        }, 3000);
    } catch {
        showError("Impossible de copier automatiquement.");
    } finally {
        document.body.removeChild(tempInput);
    }
});


elements.focusSearchBtn.addEventListener("click", () => {
    elements.cityInput.focus();
});

elements.unitToggle.addEventListener("click", () => {
    isFahrenheit = !isFahrenheit;
    elements.unitToggle.setAttribute("aria-pressed", String(isFahrenheit));
    elements.labelC.classList.toggle("active", !isFahrenheit);
    elements.labelF.classList.toggle("active", isFahrenheit);

    const heroUnit = document.getElementById("heroUnit");
    if (heroUnit) {
        heroUnit.textContent = isFahrenheit ? "°F" : "°C";
    }

    if (lastWeatherPayload) {
        displayWeather(lastWeatherPayload.place, lastWeatherPayload.data);
    }
});

// Initialisation
renderFavoritesUI(favoriteCities[0]);
searchWeather(favoriteCities[0] || CONFIG.DEFAULT_CITY);
/* ==========================================
/* ==========================================
   9. CONNEXION À L'AGENT IA & FREEMIUM
========================================== */
const aiForm = document.getElementById("aiForm");
const aiQuestionInput = document.getElementById("aiQuestionInput");
const askAiBtn = document.getElementById("askAiBtn");
const aiResponseBox = document.getElementById("aiResponseBox");
const aiPlanBadge = document.getElementById("aiPlanBadge");

const toggleProBoxBtn = document.getElementById("toggleProBoxBtn");
const proUnlockBox = document.getElementById("proUnlockBox");
const proCodeInput = document.getElementById("proCodeInput");
const activateProBtn = document.getElementById("activateProBtn");
const proStatusMsg = document.getElementById("proStatusMsg");

const PRO_STORAGE_KEY = "meteo_pro_access_code";
let savedProCode = localStorage.getItem(PRO_STORAGE_KEY) || "";

function updatePlanBadge(isPro, remaining = 3) {
    if (!aiPlanBadge) return;
    if (isPro) {
        aiPlanBadge.textContent = "👑 VERSION PRO ILLIMITÉE";
        aiPlanBadge.classList.add("is-pro");
    } else {
        aiPlanBadge.textContent = `✨ ${remaining} ESSAI${remaining > 1 ? "S" : ""} GRATUIT${remaining > 1 ? "S" : ""}`;
        aiPlanBadge.classList.remove("is-pro");
    }
}

if (savedProCode) {
    updatePlanBadge(true);
    if (proCodeInput) proCodeInput.value = savedProCode;
}

if (toggleProBoxBtn && proUnlockBox) {
    toggleProBoxBtn.addEventListener("click", () => {
        proUnlockBox.hidden = !proUnlockBox.hidden;
        if (!proUnlockBox.hidden && proCodeInput) proCodeInput.focus();
    });
}

if (activateProBtn) {
    activateProBtn.addEventListener("click", async () => {
        const code = (proCodeInput.value || "").trim();
        if (!code) {
            proStatusMsg.textContent = "Entrez un code valide.";
            return;
        }

        proStatusMsg.textContent = "Vérification…";
        try {
            const verifyUrl = ["http://", "localhost", ":3000", "/api/", "verify-pro"].join("");
            const res = await fetch(verifyUrl, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ proCode: code })
            });
            const data = await res.json();

            if (res.ok && data.valid) {
                savedProCode = code;
                localStorage.setItem(PRO_STORAGE_KEY, code);
                updatePlanBadge(true);
                proStatusMsg.style.color = "#059669";
                proStatusMsg.textContent = "✅ Accès Pro activé !";
                setTimeout(() => {
                    proUnlockBox.hidden = true;
                }, 1500);
            } else {
                proStatusMsg.style.color = "#DC2626";
                proStatusMsg.textContent = data.error || "Code invalide.";
            }
        } catch {
            proStatusMsg.style.color = "#DC2626";
            proStatusMsg.textContent = "Serveur hors ligne.";
        }
    });
}

async function askWeatherAI(questionText) {
    if (!lastWeatherPayload) return;

    const { place, data } = lastWeatherPayload;
    const weatherSummary = {
        ville: place.name,
        temperature_C: data.current.temperature_2m,
        ressenti_C: data.current.apparent_temperature,
        humidite_pourcent: data.current.relative_humidity_2m,
        vent_kmh: data.current.wind_speed_10m,
        precipitations_mm: data.current.precipitation,
        max_7_jours_C: data.daily.temperature_2m_max,
        risque_pluie_7_jours_pourcent: data.daily.precipitation_probability_max
    };

    aiResponseBox.hidden = false;
    aiResponseBox.textContent = "⏳ Analyse des données météo par l'Agent IA en cours…";
    askAiBtn.disabled = true;

    try {
        const endpoint = ["http://", "localhost", ":3000", "/api/", "conseil-ia"].join("");
        const response = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                city: place.name,
                question: questionText,
                weatherSummary,
                proCode: savedProCode
            })
        });

        const textReply = await response.text();
        let result;
        try {
            result = JSON.parse(textReply);
        } catch {
            throw new Error(`Réponse inattendue du serveur (${response.status})`);
        }

        if (response.status === 402 && result.limitReached) {
            updatePlanBadge(false, 0);
            if (proUnlockBox) proUnlockBox.hidden = false;
            aiResponseBox.textContent = `🔒 ${result.error}`;
            return;
        }

        if (!response.ok) {
            throw new Error(result.error || "Erreur de communication avec le serveur IA.");
        }

        updatePlanBadge(Boolean(result.isPro), result.remaining);
        aiResponseBox.textContent = result.advice;
    } catch (error) {
        aiResponseBox.textContent = `⚠️ ${error.message}`;
    } finally {
        askAiBtn.disabled = false;
    }
}

if (aiForm) {
    aiForm.addEventListener("submit", (event) => {
        event.preventDefault();
        askWeatherAI(aiQuestionInput.value.trim());
    });
}

document.querySelectorAll("[data-ai-prompt]").forEach((btn) => {
    btn.addEventListener("click", () => {
        const prompt = btn.dataset.aiPrompt;
        aiQuestionInput.value = prompt;
        askWeatherAI(prompt);
    });
});

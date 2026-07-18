const form = document.getElementById("weatherForm");
const cityInput = document.getElementById("city");

const errorMessage = document.getElementById("error-message");

const loading = document.getElementById("loading");
const result = document.getElementById("result");

const cityName = document.getElementById("cityName");
const temperature = document.getElementById("temperature");
const wind = document.getElementById("wind");
const weather = document.getElementById("weather");


// Traduction des codes météo Open-Meteo
function weatherDescription(code) {

    const weatherText = {

        0: "☀️ Ensoleillé",

        1: "🌤️ Principalement ensoleillé",

        2: "⛅ Nuageux",

        3: "☁️ Couvert",

        45: "🌫️ Brouillard",

        48: "🌫️ Brouillard givrant",

        51: "🌦️ Bruine légère",

        53: "🌦️ Bruine modérée",

        55: "🌧️ Forte bruine",

        61: "🌧️ Pluvieux",

        63: "🌧️ Pluie modérée",

        65: "🌧️ Forte pluie",

        71: "❄️ Neige",

        73: "❄️ Neige modérée",

        75: "❄️ Forte neige",

        80: "🌦️ Averses",

        81: "🌧️ Fortes averses",

        95: "⛈️ Orage"

    };


    return weatherText[code] || "🌍 Météo inconnue";
}



// Changer le paysage selon la météo
function changeBackground(code) {

    document.body.classList.remove(
        "sunny",
        "rainy",
        "cloudy",
        "night"
    );


    const hour = new Date().getHours();


    // Nuit seulement si la météo n'est pas ensoleillée
    if(hour >= 18 || hour < 6) {

        document.body.classList.add("night");

    }


    if(code === 0 || code === 1) {

        document.body.classList.remove("night");

        document.body.classList.add("sunny");

    }


    else if(code >= 2 && code <= 3) {

        document.body.classList.remove("night");

        document.body.classList.add("cloudy");

    }


    else if(code >= 61 && code <= 65) {

        document.body.classList.remove("night");

        document.body.classList.add("rainy");

    }


}

// Effacer les erreurs pendant la saisie
cityInput.addEventListener("input", () => {

    cityInput.removeAttribute("aria-invalid");

    errorMessage.textContent = "";

});



// Recherche météo
form.addEventListener("submit", async (event) => {

    event.preventDefault();


    const city = cityInput.value.trim();



    if(city === "") {

        cityInput.setAttribute("aria-invalid", "true");

        errorMessage.textContent =
            "Veuillez entrer une ville.";

        return;

    }



    result.classList.add("hidden");

    loading.classList.remove("hidden");



    try {


        // Recherche de la ville
        const geoResponse = await fetch(

            `https://geocoding-api.open-meteo.com/v1/search?name=${city}&count=1&language=fr`

        );


        const geoData = await geoResponse.json();



        if(!geoData.results) {

            throw new Error("Ville introuvable");

        }



        const place = geoData.results[0];

        const latitude = place.latitude;

        const longitude = place.longitude;



        // Récupération météo
        const weatherResponse = await fetch(

            `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,wind_speed_10m,weather_code&timezone=auto`

        );



        const weatherData = await weatherResponse.json();

        const current = weatherData.current;

        // Changement du paysage
        changeBackground(current.weather_code);



        // Affichage ville + pays
        cityName.textContent =
            `${place.name}, ${place.country}`;



        // Température
        temperature.textContent =
            `${current.temperature_2m} °C`;



        // Vent
        wind.textContent =
            `${current.wind_speed_10m} km/h`;



        // Description météo
        weather.textContent =
            weatherDescription(current.weather_code);




        result.classList.remove("hidden");


    }


    catch(error) {


        errorMessage.textContent =

            "Aucun résultat trouvé pour cette recherche. Vérifiez l'orthographe de la ville.";


    }


    finally {


        loading.classList.add("hidden");


    }


});
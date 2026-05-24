// DOM Elements - State Containers
const searchInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');
const loadingState = document.getElementById('loading');
const errorState = document.getElementById('error');
const emptyState = document.getElementById('empty-state');
const weatherContent = document.getElementById('weather-content');
const errorMessage = document.getElementById('error-message');

// DOM Elements - Weather Data
const cityNameEl = document.getElementById('city-name');
const countryNameEl = document.getElementById('country-name');
const currentDateEl = document.getElementById('current-date');
const currentTimeEl = document.getElementById('current-time');
const temperatureEl = document.getElementById('temperature');
const weatherIconEl = document.getElementById('weather-icon');
const conditionTextEl = document.getElementById('condition-text');
const feelsLikeEl = document.getElementById('feels-like');
const humidityEl = document.getElementById('humidity');
const windSpeedEl = document.getElementById('wind-speed');

// Initialization & Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    // Search on button click
    searchBtn.addEventListener('click', handleSearch);
    
    // Search on Enter key press
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleSearch();
        }
    });
    
    // Focus input on load
    searchInput.focus();
});

/**
 * Main Async Function to Handle the Search Flow
 */
async function handleSearch() {
    const query = searchInput.value.trim();
    
    // Input validation
    if (!query) {
        showError("Please enter a city name to search.");
        return;
    }

    // Transition to loading state
    updateUIState('loading');

    try {
        // Step 1: Use Open-Meteo Geocoding API to get latitude and longitude from city name
        const geoData = await getCoordinates(query);
        
        if (!geoData.results || geoData.results.length === 0) {
            throw new Error(`We couldn't find "${query}". Please check the spelling and try again.`);
        }

        const location = geoData.results[0];
        
        // Step 2: Use Open-Meteo Weather API to get current weather data
        const weatherData = await getWeatherData(location.latitude, location.longitude);
        
        // Step 3: Parse JSON data and render the UI dynamically
        renderWeather(location, weatherData);
        
        // Show weather dashboard
        updateUIState('weather');

    } catch (error) {
        console.error("Weather App Error:", error);
        showError(error.message || "Failed to fetch weather data. Please check your network connection.");
    }
}

/**
 * Fetch coordinates using async/await and Fetch API
 * @param {string} city 
 * @returns {Promise<Object>} JSON response containing location data
 */
async function getCoordinates(city) {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
    
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error('Network response was not ok while fetching coordinates.');
    }
    
    return await response.json();
}

/**
 * Fetch weather data using async/await and Fetch API
 * @param {number} lat 
 * @param {number} lon 
 * @returns {Promise<Object>} JSON response containing weather metrics
 */
async function getWeatherData(lat, lon) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&timezone=auto`;
    
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error('Network response was not ok while fetching weather data.');
    }
    
    return await response.json();
}

/**
 * Render weather data into the DOM dynamically
 * @param {Object} location 
 * @param {Object} weather 
 */
function renderWeather(location, weather) {
    const current = weather.current;
    
    // 1. Map Location Data
    cityNameEl.textContent = location.name;
    // Prefer country, fallback to admin area, or default
    countryNameEl.textContent = location.country || location.admin1 || "Unknown Region";

    // 2. Map Time Data
    updateDateTime(weather.timezone);

    // 3. Map Core Weather Metrics
    temperatureEl.textContent = Math.round(current.temperature_2m);
    feelsLikeEl.textContent = `${Math.round(current.apparent_temperature)}°C`;
    humidityEl.textContent = `${current.relative_humidity_2m}%`;
    windSpeedEl.textContent = `${current.wind_speed_10m} km/h`;

    // 4. Determine Weather Condition Icon and Background
    const weatherInfo = getWeatherInterpretation(current.weather_code, current.is_day);
    
    // Update Icon
    weatherIconEl.className = `fa-solid ${weatherInfo.icon}`;
    
    // Update Condition Text
    conditionTextEl.textContent = weatherInfo.text;

    // Dynamically update body background class for aesthetics
    document.body.className = weatherInfo.bgClass;
}

/**
 * Updates date and time strings based on API timezone
 * @param {string} timezone 
 */
function updateDateTime(timezone) {
    try {
        const now = new Date();
        const optionsDate = { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', timeZone: timezone };
        const optionsTime = { hour: '2-digit', minute: '2-digit', timeZone: timezone };
        
        currentDateEl.textContent = new Intl.DateTimeFormat('en-US', optionsDate).format(now);
        currentTimeEl.textContent = new Intl.DateTimeFormat('en-US', optionsTime).format(now);
    } catch (e) {
        // Fallback to local time if timezone is unsupported or invalid
        currentDateEl.textContent = new Date().toLocaleDateString();
        currentTimeEl.textContent = new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    }
}

/**
 * Manages the visibility of different UI states
 * @param {string} state - 'empty', 'loading', 'error', 'weather'
 */
function updateUIState(state) {
    // Hide all containers safely
    loadingState.classList.add('hidden');
    errorState.classList.add('hidden');
    emptyState.classList.add('hidden');
    weatherContent.classList.add('hidden');

    // Reveal target state
    switch (state) {
        case 'loading':
            loadingState.classList.remove('hidden');
            break;
        case 'error':
            errorState.classList.remove('hidden');
            break;
        case 'empty':
            emptyState.classList.remove('hidden');
            break;
        case 'weather':
            weatherContent.classList.remove('hidden');
            break;
    }
}

/**
 * Helper to display error messages and adjust UI accordingly
 * @param {string} msg 
 */
function showError(msg) {
    errorMessage.textContent = msg;
    updateUIState('error');
    // Reset the body background gracefully on error
    document.body.className = '';
}

/**
 * Maps WMO weather interpretation codes to icons, text, and backgrounds.
 * Data based on Open-Meteo Documentation
 * @param {number} code - WMO weather code
 * @param {number} isDay - 1 for day, 0 for night
 * @returns {Object} - icon class, display text, background class
 */
function getWeatherInterpretation(code, isDay) {
    const info = {
        icon: 'fa-cloud',
        text: 'Unknown',
        bgClass: 'bg-cloudy'
    };

    switch (true) {
        case (code === 0): // Clear sky
            info.icon = isDay ? 'fa-sun' : 'fa-moon';
            info.text = 'Clear sky';
            info.bgClass = isDay ? 'bg-clear-day' : 'bg-clear-night';
            break;
        case (code === 1 || code === 2): // Mainly clear, partly cloudy
            info.icon = isDay ? 'fa-cloud-sun' : 'fa-cloud-moon';
            info.text = 'Partly cloudy';
            info.bgClass = isDay ? 'bg-clear-day' : 'bg-clear-night';
            break;
        case (code === 3): // Overcast
            info.icon = 'fa-cloud';
            info.text = 'Overcast';
            info.bgClass = 'bg-cloudy';
            break;
        case (code === 45 || code === 48): // Fog
            info.icon = 'fa-smog';
            info.text = 'Fog';
            info.bgClass = 'bg-cloudy';
            break;
        case (code >= 51 && code <= 57): // Drizzle
            info.icon = 'fa-cloud-rain';
            info.text = 'Drizzle';
            info.bgClass = 'bg-rain';
            break;
        case (code >= 61 && code <= 67): // Rain and Freezing Rain
            info.icon = 'fa-cloud-showers-heavy';
            info.text = 'Rain';
            info.bgClass = 'bg-rain';
            break;
        case (code >= 71 && code <= 77): // Snow fall
            info.icon = 'fa-snowflake';
            info.text = 'Snow';
            info.bgClass = 'bg-snow';
            break;
        case (code >= 80 && code <= 82): // Rain showers
            info.icon = 'fa-cloud-showers-water';
            info.text = 'Rain showers';
            info.bgClass = 'bg-rain';
            break;
        case (code === 85 || code === 86): // Snow showers
            info.icon = 'fa-snowflake';
            info.text = 'Snow showers';
            info.bgClass = 'bg-snow';
            break;
        case (code >= 95 && code <= 99): // Thunderstorm
            info.icon = 'fa-cloud-bolt';
            info.text = 'Thunderstorm';
            info.bgClass = 'bg-thunderstorm';
            break;
    }
    
    return info;
}

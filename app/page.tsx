"use client";

import { FormEvent, useMemo, useState } from "react";

type WeatherApiSuccess = {
  name: string;
  sys: {
    country: string;
    sunrise: number;
    sunset: number;
  };
  main: {
    temp: number;
    humidity: number;
    pressure: number;
  };
  weather: Array<{
    main: string;
    description: string;
  }>;
  wind: {
    speed: number;
  };
  visibility: number;
};

type WeatherData = {
  location: string;
  weatherMain: string;
  weatherDescription: string;
  temperatureC: number;
  humidityPercent: number;
  windSpeedMs: number;
  pressureHpa: number;
  visibilityKm: number;
  sunriseUnix: number;
  sunsetUnix: number;
};

const API_BASE_URL = "https://api.openweathermap.org/data/2.5/weather";

function formatTime(unixSeconds: number): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(unixSeconds * 1000));
}

function formatNumber(value: number, maxFractionDigits = 1): string {
  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits: maxFractionDigits,
  }).format(value);
}

export default function Home() {
  const [city, setCity] = useState("");
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const apiKey = process.env.NEXT_PUBLIC_OPENWEATHERMAP_API_KEY;
  const canSubmit = city.trim().length > 0 && !isLoading;

  const weatherRows = useMemo(() => {
    if (!weatherData) {
      return [];
    }

    return [
      { label: "Condition", value: weatherData.weatherMain },
      { label: "Description", value: weatherData.weatherDescription },
      { label: "Temperature", value: `${formatNumber(weatherData.temperatureC)}°C` },
      { label: "Humidity", value: `${weatherData.humidityPercent}%` },
      { label: "Wind", value: `${formatNumber(weatherData.windSpeedMs)} m/s` },
      { label: "Pressure", value: `${weatherData.pressureHpa} hPa` },
      { label: "Visibility", value: `${formatNumber(weatherData.visibilityKm)} km` },
      { label: "Sunrise", value: formatTime(weatherData.sunriseUnix) },
      { label: "Sunset", value: formatTime(weatherData.sunsetUnix) },
    ];
  }, [weatherData]);

  const getWeather = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedCity = city.trim();
    if (!trimmedCity) {
      setError("Please enter a city name.");
      return;
    }

    if (!apiKey) {
      setError("Missing API key. Set NEXT_PUBLIC_OPENWEATHERMAP_API_KEY in .env.local.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const url =
        `${API_BASE_URL}?q=${encodeURIComponent(trimmedCity)}` +
        `&units=metric&appid=${encodeURIComponent(apiKey)}`;
      const response = await fetch(url);
      const data = (await response.json()) as Partial<WeatherApiSuccess> & {
        message?: string;
      };

      if (!response.ok) {
        setError(data.message ?? "Failed to fetch weather details.");
        setWeatherData(null);
        return;
      }

      const mapped: WeatherData = {
        location: `${data.name ?? trimmedCity}, ${data.sys?.country ?? ""}`.trim(),
        weatherMain: data.weather?.[0]?.main ?? "N/A",
        weatherDescription: data.weather?.[0]?.description ?? "N/A",
        temperatureC: typeof data.main?.temp === "number" ? data.main.temp : 0,
        humidityPercent: typeof data.main?.humidity === "number" ? data.main.humidity : 0,
        windSpeedMs: typeof data.wind?.speed === "number" ? data.wind.speed : 0,
        pressureHpa: typeof data.main?.pressure === "number" ? data.main.pressure : 0,
        visibilityKm:
          typeof data.visibility === "number" ? Number((data.visibility / 1000).toFixed(1)) : 0,
        sunriseUnix: typeof data.sys?.sunrise === "number" ? data.sys.sunrise : 0,
        sunsetUnix: typeof data.sys?.sunset === "number" ? data.sys.sunset : 0,
      };

      setWeatherData(mapped);
    } catch {
      setError("Network error while fetching weather. Please try again.");
      setWeatherData(null);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-10">
      <section className="mx-auto w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <header className="mb-5">
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Weather Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Search any city for real-time weather conditions.
          </p>
        </header>

        <form className="flex flex-col gap-3 sm:flex-row" onSubmit={getWeather}>
          <label htmlFor="city" className="sr-only">
            City
          </label>
          <input
            id="city"
            name="city"
            type="text"
            autoComplete="off"
            placeholder="Enter city name"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
          />
          <button
            type="submit"
            disabled={!canSubmit}
            className="rounded-lg bg-slate-900 px-5 py-2.5 font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? "Loading..." : "Get Weather"}
          </button>
        </form>

        {error ? (
          <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        {weatherData ? (
          <section className="mt-6">
            <h2 className="mb-3 text-lg font-semibold text-slate-900">{weatherData.location}</h2>
            <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {weatherRows.map((row) => (
                <div key={row.label} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                  <dt className="text-xs uppercase tracking-wide text-slate-500">{row.label}</dt>
                  <dd className="mt-0.5 text-base font-medium text-slate-900">{row.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}
      </section>
    </main>
  );
}

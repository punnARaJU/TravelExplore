import React, { useState } from 'react';
import { travelExplore } from "@/api/travelExploreClient";
import { Button } from "@/components/ui/button";
import { CloudSun, Loader2, RefreshCw, Droplets, Wind, Thermometer, Eye } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const WEATHER_ICONS = {
  sunny: "☀️", clear: "☀️", "partly cloudy": "⛅", cloudy: "☁️",
  overcast: "☁️", rain: "🌧️", drizzle: "🌦️", "heavy rain": "🌧️",
  storm: "⛈️", thunderstorm: "⛈️", snow: "❄️", fog: "🌫️",
  haze: "🌫️", windy: "💨", hot: "🌡️", humid: "💧"
};

function getWeatherIcon(condition = '') {
  const lower = condition.toLowerCase();
  for (const [key, icon] of Object.entries(WEATHER_ICONS)) {
    if (lower.includes(key)) return icon;
  }
  return "🌤️";
}

function getTempColor(temp) {
  if (temp >= 35) return "text-red-600 dark:text-red-400";
  if (temp >= 25) return "text-orange-500 dark:text-orange-400";
  if (temp >= 15) return "text-amber-500 dark:text-amber-400";
  if (temp >= 5) return "text-blue-500 dark:text-blue-400";
  return "text-indigo-600 dark:text-indigo-400";
}

export default function WeatherForecast({ destination }) {
  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchWeather = async () => {
    setLoading(true);
    const result = await travelExplore.integrations.Core.InvokeLLM({
      prompt: `Get the current real-time 7-day weather forecast for ${destination}. Use live weather data. Return actual current conditions and daily forecasts.`,
      add_context_from_internet: true,
      response_json_schema: {
        type: "object",
        properties: {
          city: { type: "string" },
          country: { type: "string" },
          current: {
            type: "object",
            properties: {
              temp_c: { type: "number" },
              feels_like_c: { type: "number" },
              condition: { type: "string" },
              humidity: { type: "number" },
              wind_kph: { type: "number" },
              visibility_km: { type: "number" },
              uv_index: { type: "number" }
            }
          },
          daily: {
            type: "array",
            items: {
              type: "object",
              properties: {
                day: { type: "string" },
                date: { type: "string" },
                condition: { type: "string" },
                high_c: { type: "number" },
                low_c: { type: "number" },
                rain_chance: { type: "number" },
                wind_kph: { type: "number" }
              }
            }
          },
          packing_tip: { type: "string" }
        }
      }
    });
    setForecast(result);
    setLoading(false);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white flex items-center gap-2">
            <CloudSun className="h-5 w-5 text-sky-500" />
            Weather Forecast
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            7-day outlook for {destination}
          </p>
        </div>
        <Button
          onClick={fetchWeather}
          disabled={loading}
          size="sm"
          className="bg-sky-500 hover:bg-sky-600 text-white"
        >
          {loading ? (
            <><Loader2 className="h-4 w-4 mr-1.5 animate-spin" />Loading...</>
          ) : forecast ? (
            <><RefreshCw className="h-4 w-4 mr-1.5" />Refresh</>
          ) : (
            <><CloudSun className="h-4 w-4 mr-1.5" />Get Forecast</>
          )}
        </Button>
      </div>

      {/* Loading */}
      {loading && (
        <div className="space-y-2">
          <div className="h-28 rounded-2xl bg-slate-100 dark:bg-slate-700 animate-pulse" />
          <div className="grid grid-cols-7 gap-1.5">
            {[...Array(7)].map((_, i) => (
              <div key={i} className="h-24 rounded-xl bg-slate-100 dark:bg-slate-700 animate-pulse" />
            ))}
          </div>
        </div>
      )}

      <AnimatePresence>
        {forecast && !loading && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            {/* Current conditions */}
            <div className="bg-gradient-to-br from-sky-500 to-blue-600 rounded-2xl p-5 text-white">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sky-100 text-sm font-medium">{forecast.city}, {forecast.country}</p>
                  <p className="text-sm text-sky-200 mt-0.5">Current Conditions</p>
                  <div className="flex items-end gap-2 mt-2">
                    <span className="text-5xl font-bold">{forecast.current?.temp_c}°</span>
                    <span className="text-sky-200 mb-2">C</span>
                  </div>
                  <p className="text-sky-100 capitalize">{forecast.current?.condition}</p>
                  <p className="text-sky-200 text-xs mt-1">Feels like {forecast.current?.feels_like_c}°C</p>
                </div>
                <span className="text-6xl">{getWeatherIcon(forecast.current?.condition)}</span>
              </div>

              <div className="grid grid-cols-4 gap-3 mt-5 pt-4 border-t border-white/20">
                <div className="text-center">
                  <Droplets className="h-4 w-4 mx-auto text-sky-200 mb-1" />
                  <p className="text-xs text-sky-200">Humidity</p>
                  <p className="font-semibold text-sm">{forecast.current?.humidity}%</p>
                </div>
                <div className="text-center">
                  <Wind className="h-4 w-4 mx-auto text-sky-200 mb-1" />
                  <p className="text-xs text-sky-200">Wind</p>
                  <p className="font-semibold text-sm">{forecast.current?.wind_kph} km/h</p>
                </div>
                <div className="text-center">
                  <Eye className="h-4 w-4 mx-auto text-sky-200 mb-1" />
                  <p className="text-xs text-sky-200">Visibility</p>
                  <p className="font-semibold text-sm">{forecast.current?.visibility_km} km</p>
                </div>
                <div className="text-center">
                  <Thermometer className="h-4 w-4 mx-auto text-sky-200 mb-1" />
                  <p className="text-xs text-sky-200">UV Index</p>
                  <p className="font-semibold text-sm">{forecast.current?.uv_index}</p>
                </div>
              </div>
            </div>

            {/* 7-day forecast */}
            <div className="grid grid-cols-7 gap-1.5">
              {(forecast.daily || []).slice(0, 7).map((day, i) => (
                <div
                  key={i}
                  className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl p-2 text-center shadow-sm hover:shadow-md transition-shadow"
                >
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 truncate">{day.day}</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mb-1.5">{day.date}</p>
                  <span className="text-2xl">{getWeatherIcon(day.condition)}</span>
                  <div className="mt-1.5">
                    <p className={`text-sm font-bold ${getTempColor(day.high_c)}`}>{day.high_c}°</p>
                    <p className="text-xs text-slate-400">{day.low_c}°</p>
                  </div>
                  {day.rain_chance > 0 && (
                    <p className="text-xs text-blue-500 dark:text-blue-400 mt-1 flex items-center justify-center gap-0.5">
                      <Droplets className="h-2.5 w-2.5" />{day.rain_chance}%
                    </p>
                  )}
                </div>
              ))}
            </div>

            {/* Packing tip */}
            {forecast.packing_tip && (
              <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl px-4 py-3">
                <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wide mb-1">🧳 Packing Tip</p>
                <p className="text-sm text-amber-800 dark:text-amber-300">{forecast.packing_tip}</p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Empty state */}
      {!loading && !forecast && (
        <div className="text-center py-8 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
          <CloudSun className="h-10 w-10 text-sky-200 dark:text-sky-900 mx-auto mb-3" />
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
            Click <span className="font-semibold text-sky-600">Get Forecast</span> to see the real-time 7-day weather outlook for <span className="font-semibold">{destination}</span>.
          </p>
        </div>
      )}
    </div>
  );
}

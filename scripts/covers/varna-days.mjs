// Packs the weather record behind Data Art's Varna Weather Galaxy into the few
// numbers a day that the homepage draws (lib/varna-galaxy.ts), and writes them to
// lib/varna-days.ts.
//
//   node scripts/covers/varna-days.mjs ../data-art
//
// The record is Open-Meteo's, hour by hour from 2015 to 2025, from a checkout of
// github.com/litterthanlit/data-art.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const source = path.resolve(process.argv[2] ?? "../data-art");
const { decodeRecord, HOURS } = await import(pathToFileURL(path.join(source, "shared/weatherRecord.js")).href);
const file = fs.readFileSync(path.join(source, "projects/varna-weather-galaxy/public/data/varna-weather.bin"));
const record = decodeRecord(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));

const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;

const days = record.count / HOURS;
const packed = new Uint8Array(days * 3);
for (let day = 0; day < days; day++) {
  const hours = (column) => Array.from(record[column].subarray(day * HOURS, (day + 1) * HOURS), (value) => value / 10);
  const temperature = hours("temperature");
  const average = mean(temperature);
  // The height of the wave a day would be if it warmed and cooled evenly
  const swing = mean(temperature.map((t) => Math.abs(t - average))) * (Math.PI / 2);
  packed.set([(average + 20) * 4, swing * 20, (mean(hours("pressure")) - 960) * 3].map(Math.round), day * 3);
}

const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../lib/varna-days.ts");
fs.writeFileSync(
  out,
  `// Made by scripts/covers/varna-days.mjs from Data Art's weather record (Open-Meteo).
// ${days} days in Varna from 1 January 2015, three bytes each: the average temperature
// as (°C + 20) * 4, the swing around it as °C * 20 and the pressure as (hPa - 960) * 3.
export const FIRST_YEAR = 2015;
export const VARNA_DAYS =
  "${Buffer.from(packed).toString("base64")}";
`,
);
console.log(`wrote ${path.relative(process.cwd(), out)}: ${days} days, ${fs.statSync(out).size} bytes`);

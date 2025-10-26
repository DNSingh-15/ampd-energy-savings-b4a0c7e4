const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');
const dayjs = require('dayjs');

function loadDevices(dataDir) {
  const raw = fs.readFileSync(path.join(dataDir, 'devices.csv'), 'utf8');
  const records = parse(raw, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });

  // normalize device data
  return records.map(d => ({
    id: Number(d.id),
    name: d.name,
    timezone: d.timezone,
  }));
}

function loadDeviceSavings(dataDir) {
  const raw = fs.readFileSync(path.join(dataDir, 'device-saving.csv'), 'utf8');
  const records = parse(raw, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });

  // normalize savings data
  return records.map(r => ({
    deviceId: Number(r.device_id),
    timestamp: dayjs(r.timestamp).toISOString(),
    deviceTimestamp: dayjs(r.device_timestamp).toISOString(),
    carbon_saved: Number(r.carbon_saved),
    fuel_saved: Number(r.fueld_saved),
  }));
}

function loadAllData() {
  const dataDir = path.join(__dirname, '..', 'data');
  const devices = loadDevices(dataDir);
  const savings = loadDeviceSavings(dataDir);
  return { devices, savings };
}

module.exports = { loadAllData };

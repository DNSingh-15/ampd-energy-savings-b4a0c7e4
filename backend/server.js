const express = require('express');
const cors = require('cors');
const path = require('path');
const dayjs = require('dayjs');
const chokidar = require('chokidar');
const { loadAllData } = require('./dataLoader');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 8000;

let { devices, savings } = loadAllData();
console.log(`Loaded ${devices.length} devices and ${savings.length} savings records.`);

// Auto-reload CSV data when files change
const watcher = chokidar.watch(path.join(__dirname, '..', 'data'));
watcher.on('change', () => {
  console.log('🔄 Reloading CSV data...');
  ({ devices, savings } = loadAllData());
});

// ================================ ROUTES ================================
// List all devices
app.get('/devices', (req, res) => {
  res.json(devices);
});

// api for device saving data based on the filter
app.get('/devices/:id/savings', (req, res) => {
  const { id } = req.params;
  const { start, end } = req.query;

  if (!start || !end)
    return res.status(400).json({ error: 'Query params start and end are required (ISO format).' });

  const deviceId = Number(id);
  const startTime = dayjs(start);
  const endTime = dayjs(end);

  if (!startTime.isValid() || !endTime.isValid())
    return res.status(400).json({ error: 'Invalid date format.' });

  // Allow up to 1 year
  const maxRangeMs = 365 * 24 * 60 * 60 * 1000;
  if (endTime.diff(startTime) > maxRangeMs) {
    return res.status(400).json({ error: 'Maximum range is 1 year.' });
  }

  // Filter records within range
  const filtered = savings.filter(
    s =>
      s.deviceId === deviceId &&
      dayjs(s.timestamp).isAfter(startTime) &&
      dayjs(s.timestamp).isBefore(endTime.add(1, 'day'))
  );

  // Group by month
  const monthlyMap = {};
  filtered.forEach(r => {
    const month = dayjs(r.timestamp).format('YYYY-MM');
    if (!monthlyMap[month]) monthlyMap[month] = [];
    monthlyMap[month].push(r);
  });

  // Monthly average summaries
  const monthly = Object.entries(monthlyMap)
    .sort(([a], [b]) => dayjs(a).diff(dayjs(b)))
    .map(([, records]) => {
      const totalCarbon = records.reduce((sum, r) => sum + r.carbon_saved, 0);
      const totalFuel = records.reduce((sum, r) => sum + r.fuel_saved, 0);
      const avgCarbon = totalCarbon / records.length;
      const avgFuel = totalFuel / records.length;

      return {
        average: {
          carbon_saved: Number(avgCarbon.toFixed(2)),
          fuel_saved: Number(avgFuel.toFixed(2)),
        },
        data: records.map(r => ({
          ...r,
          carbon_saved: Number(r.carbon_saved.toFixed(2)),
          fuel_saved: Number(r.fuel_saved.toFixed(2)),
        })),
      };
    });

  // Total + average monthly summary
  const totalCarbon = filtered.reduce((sum, r) => sum + r.carbon_saved, 0);
  const totalFuel = filtered.reduce((sum, r) => sum + r.fuel_saved, 0);
  const avgMonthlyCarbon = monthly.length ? totalCarbon / monthly.length : 0;
  const avgMonthlyFuel = monthly.length ? totalFuel / monthly.length : 0;

  const summary = {
    total_carbon_saved: Number(totalCarbon.toFixed(2)),
    total_fuel_saved: Number(totalFuel.toFixed(2)),
    average_monthly_carbon_saved: Number(avgMonthlyCarbon.toFixed(2)),
    average_monthly_fuel_saved: Number(avgMonthlyFuel.toFixed(2)),
  };

  res.json({
    device: devices.find(d => d.id === deviceId),
    range: { start: startTime.toISOString(), end: endTime.toISOString() },
    total: filtered.length,
    summary,
    monthly,
  });
});

app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));

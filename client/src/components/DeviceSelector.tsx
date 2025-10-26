import React, { useEffect, useState } from 'react'
import { fetchDevices, Device } from '../services/deviceService'

interface DeviceSelectorProps {
  onFetch: (params: { selectedDevice: string; startDate: string; endDate: string }) => void
}

const DeviceSelector: React.FC<DeviceSelectorProps> = ({ onFetch }) => {
  const [devices, setDevices] = useState<Device[]>([])
  const [selectedDevice, setSelectedDevice] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')  

  useEffect(() => {
    const loadDevices = async () => {
      try {
        const deviceList = await fetchDevices()
        setDevices(deviceList)
      } catch (error) {
        console.error('Error fetching devices:', error)
      }
    }
    loadDevices()
  }, [])

  const handleFetch = () => {
    if (!selectedDevice || !startDate || !endDate) {
      alert('Please select a device, start date, and end date.')
      return
    }
    onFetch({ selectedDevice, startDate, endDate })
  }

  return (
    <div className="flex flex-col md:flex-row md:items-center md:space-x-4 space-y-3 md:space-y-0 mb-6">
      {/* Device Dropdown */}
      <select
        className="border border-gray-300 rounded-xl px-3 py-2 w-full md:w-auto"
        value={selectedDevice}
        onChange={(e) => setSelectedDevice(e.target.value)}
      >
        <option value="">Select Device</option>
        {devices.map((device) => (
          <option key={device.id} value={device.id}>
            {device.name}
          </option>
        ))}
      </select>

      {/* Start Date */}
      <input
        type="date"
        className="border border-gray-300 rounded-xl px-3 py-2 w-full md:w-auto"
        value={startDate}
        onChange={(e) => setStartDate(e.target.value)}
      />

      {/* End Date */}
      <input
        type="date"
        className="border border-gray-300 rounded-xl px-3 py-2 w-full md:w-auto"
        value={endDate}
        onChange={(e) => setEndDate(e.target.value)}
      />

      {/* Button */}
      <button
        onClick={handleFetch}
        className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
      >
        Fetch Savings
      </button>
    </div>
  )
}

export default DeviceSelector

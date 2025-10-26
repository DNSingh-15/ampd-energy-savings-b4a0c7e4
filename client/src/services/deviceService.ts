export interface Device {
  id: number
  name: string
  timezone: string
}

export interface DeviceSavings {
  timestamp: string
  carbon_saved: number
  fuel_saved: number
}

export interface SavingsResponse {
  summary: {
    total_carbon_saved: number
    total_fuel_saved: number
    average_monthly_carbon_saved: number
    average_monthly_fuel_saved: number
  }
  monthly: {
    average: { carbon_saved: number; fuel_saved: number }
    data: DeviceSavings[]
  }[]
}

const BASE_URL = 'http://localhost:8000'

export const fetchDevices = async (): Promise<Device[]> => {
  const res = await fetch(`${BASE_URL}/devices`)
  if (!res.ok) throw new Error(`Failed to load devices: ${res.statusText}`)
  return res.json()
}

export const fetchDeviceSavings = async (
  selectedDevice: string,
  startDate: string,
  endDate: string
): Promise<SavingsResponse> => {
  const res = await fetch(`${BASE_URL}/devices/${selectedDevice}/savings?start=${startDate}&end=${endDate}`)
  if (!res.ok) throw new Error(`Failed to load device savings: ${res.statusText}`)
  return res.json() 
}
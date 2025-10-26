import React, { useEffect, useRef, useState } from 'react'
import * as echarts from 'echarts'
import DeviceSelector from './DeviceSelector'
import { fetchDeviceSavings } from '../services/deviceService'
import dayjs from 'dayjs'

interface DataItem {
  timestamp: string
  carbon_saved: number
  fuel_saved: number
}

interface SavingsResponse {
  summary: {
    total_carbon_saved: number
    total_fuel_saved: number
    average_monthly_carbon_saved: number
    average_monthly_fuel_saved: number
  }
  monthly: {
    average: { carbon_saved: number; fuel_saved: number }
    data: DataItem[]
  }[]
}

const DeviceChart: React.FC = () => {
  const chartRef = useRef<HTMLDivElement>(null)
  const chartInstance = useRef<echarts.ECharts | null>(null)

  const [data, setData] = useState<DataItem[]>([])
  const [totalCarbon, setTotalCarbon] = useState(0)
  const [totalFuel, setTotalFuel] = useState(0)
  const [monthlyCarbon, setMonthlyCarbon] = useState(0)
  const [monthlyFuel, setMonthlyFuel] = useState(0)
  const [range, setRange] = useState<{ startDate: string; endDate: string } | null>(null)

  const handleFetch = async ({
    selectedDevice,
    startDate,
    endDate,
  }: {
    selectedDevice: string
    startDate: string
    endDate: string
  }) => {
    if (!selectedDevice || !startDate || !endDate) return

    try {
      const resData: SavingsResponse = await fetchDeviceSavings(selectedDevice, startDate, endDate)

      // Flatten all monthly data into a single array
      const allData: DataItem[] = resData.monthly.flatMap(m =>
        m.data.map(d => ({
          ...d,
          carbon_saved: Number(d.carbon_saved.toFixed(2)),
          fuel_saved: Number(d.fuel_saved.toFixed(2)),
        }))
      )

      setData(allData)
      setRange({ startDate, endDate })
      setTotalCarbon(Number(resData.summary.total_carbon_saved.toFixed(2)))
      setTotalFuel(Number(resData.summary.total_fuel_saved.toFixed(2)))
      setMonthlyCarbon(Number(resData.summary.average_monthly_carbon_saved.toFixed(2)))
      setMonthlyFuel(Number(resData.summary.average_monthly_fuel_saved.toFixed(2)))

      updateChart(allData)
    } catch (error) {
      console.error(error)
      setData([])
      updateChart([])
    }
  }

  const updateChart = (chartData: DataItem[]) => {
    if (!chartInstance.current || !chartRef.current) return

    // Group data by month
    const groupedByMonth = chartData.reduce((acc: Record<string, { carbon: number; fuel: number }>, item) => {
      const month = dayjs(item.timestamp).format('MMM-YYYY')
      if (!acc[month]) acc[month] = { carbon: 0, fuel: 0 }
      acc[month].carbon += item.carbon_saved
      acc[month].fuel += item.fuel_saved
      return acc
    }, {})

    const months = Object.keys(groupedByMonth)
    const carbon = months.map(m => Number(groupedByMonth[m].carbon.toFixed(2)))
    const fuel = months.map(m => Number(groupedByMonth[m].fuel.toFixed(2)))

    chartInstance.current.setOption({
      tooltip: { trigger: 'axis' },
      legend: { data: ['Carbon Saved', 'Diesel Saved'], top: 10 },
      grid: { left: '3%', right: '4%', bottom: '10%', containLabel: true },
      xAxis: {
        type: 'category',
        data: months,
        axisLabel: { color: '#555', rotate: 45 },
      },
      yAxis: { type: 'value', axisLabel: { color: '#555' } },
      series: [
        {
          name: 'Carbon Saved',
          type: 'bar',
          data: carbon,
          itemStyle: { color: '#34d399' },
          barWidth: '40%',
        },
        {
          name: 'Diesel Saved',
          type: 'bar',
          data: fuel,
          itemStyle: { color: '#3b82f6' },
          barWidth: '40%',
        },
      ],
    })
  }

  // Format date with ordinal (1st, 2nd, 3rd)
  const formatDate = (dateStr: string) => {
    const date = dayjs(dateStr)
    const day = date.date()
    const suffix =
      day % 10 === 1 && day !== 11
        ? 'st'
        : day % 10 === 2 && day !== 12
        ? 'nd'
        : day % 10 === 3 && day !== 13
        ? 'rd'
        : 'th'
    return `${day}${suffix} ${date.format('MMM YYYY')}`
  }

  useEffect(() => {
    if (chartRef.current) {
      chartInstance.current = echarts.init(chartRef.current)
    }
  }, [])

  return (
    <div className="max-w-5xl mx-auto p-6 bg-white rounded-xl shadow-md">
      <h2 className="text-2xl font-semibold mb-6 text-gray-700 text-center">
        Estimated Carbon and Diesel Savings
      </h2>

      <DeviceSelector onFetch={handleFetch} />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-6">
        <div className="bg-green-50 p-6 rounded-xl text-center shadow-sm">
          <div className="text-lg font-medium text-green-700">Estimated Carbon Savings</div>
          <div className="text-3xl md:text-4xl font-bold text-green-800 mt-2">{totalCarbon}</div>
          <div className="text-gray-500 text-sm mb-2">Tonnes</div>
          <div className="text-sm text-gray-600">Monthly Avg: {monthlyCarbon} Tonnes</div>
        </div>

        <div className="bg-blue-50 p-6 rounded-xl text-center shadow-sm">
          <div className="text-lg font-medium text-blue-700">Estimated Diesel Savings</div>
          <div className="text-3xl md:text-4xl font-bold text-blue-800 mt-2">{totalFuel}</div>
          <div className="text-gray-500 text-sm mb-2">Litres</div>
          <div className="text-sm text-gray-600">Monthly Avg: {monthlyFuel} Litres</div>
        </div>
      </div>

      {/* Selected Date Range */}
      {range && (
        <div className="text-center text-gray-600 mb-4">
          Showing data from{' '}
          <span className="font-medium text-gray-800">{formatDate(range.startDate)}</span> to{' '}
          <span className="font-medium text-gray-800">{formatDate(range.endDate)}</span>
        </div>
      )}

      {/* Chart */}
      <div
        ref={chartRef}
        style={{ height: '400px', width: '100%' }}
        className="rounded-xl shadow-inner bg-gray-50"
      ></div>
    </div>
  )
}

export default DeviceChart

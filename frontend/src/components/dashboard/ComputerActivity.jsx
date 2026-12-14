
import { useCallback, useEffect, useState } from 'react'
import {
  Monitor,
  Clock3,
  AppWindow,
  RefreshCw,
  Activity,
} from 'lucide-react'
import api from '../../services/api'

function getDayStart(date) {
  const result = new Date(date)
  result.setHours(0, 0, 0, 0)
  return result
}

function formatDuration(seconds = 0) {
  const totalMinutes = Math.floor(seconds / 60)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60

  if (hours === 0) return `${minutes}m`
  if (minutes === 0) return `${hours}h`
  return `${hours}h ${minutes}m`
}

function getOverlapSeconds(activity, start, end) {
  const activityStart = new Date(activity.startedAt)
  const activityEnd = new Date(activity.endedAt)

  if (
    Number.isNaN(activityStart.getTime()) ||
    Number.isNaN(activityEnd.getTime())
  ) {
    return 0
  }

  const overlapStart = Math.max(activityStart.getTime(), start.getTime())
  const overlapEnd = Math.min(activityEnd.getTime(), end.getTime())

  if (overlapEnd <= overlapStart) return 0

  return Math.floor((overlapEnd - overlapStart) / 1000)
}

function getUsageForPeriod(activities, start, end) {
  return activities.reduce(
    (total, activity) =>
      total + getOverlapSeconds(activity, start, end),
    0
  )
}

export default function ComputerActivity() {
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadActivities = useCallback(async () => {
    try {
      setError('')
      const response = await api.get('/activity-logs')

      setActivities(
        Array.isArray(response.data) ? response.data : []
      )
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load computer activity.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadActivities()

    const interval = window.setInterval(loadActivities, 60000)

    return () => window.clearInterval(interval)
  }, [loadActivities])

  const now = new Date()
  const todayStart = getDayStart(now)
  const todayEnd = new Date(todayStart)
  todayEnd.setDate(todayEnd.getDate() + 1)

  const todayActivities = activities.filter((activity) =>
    getOverlapSeconds(activity, todayStart, todayEnd) > 0
  )

  const todaySeconds = getUsageForPeriod(
    activities,
    todayStart,
    todayEnd
  )

  const appUsage = Object.values(
    todayActivities.reduce((result, activity) => {
      const appName = activity.appName || 'Unknown'

      if (!result[appName]) {
        result[appName] = {
          appName,
          seconds: 0,
        }
      }

      result[appName].seconds += getOverlapSeconds(
        activity,
        todayStart,
        todayEnd
      )

      return result
    }, {})
  ).sort((a, b) => b.seconds - a.seconds)

  const weekStart = getDayStart(now)
  const dayOfWeek = (weekStart.getDay() + 6) % 7
  weekStart.setDate(weekStart.getDate() - dayOfWeek)

  const weeklyUsage = Array.from({ length: 7 }, (_, index) => {
    const dayStart = new Date(weekStart)
    dayStart.setDate(dayStart.getDate() + index)

    const dayEnd = new Date(dayStart)
    dayEnd.setDate(dayEnd.getDate() + 1)

    return {
      label: dayStart.toLocaleDateString('en-IN', {
        weekday: 'short',
      }),
      seconds: getUsageForPeriod(activities, dayStart, dayEnd),
    }
  })

  const maxWeeklySeconds = Math.max(
    ...weeklyUsage.map((day) => day.seconds),
    1
  )

  const recentActivities = [...activities]
    .sort(
      (a, b) =>
        new Date(b.startedAt).getTime() -
        new Date(a.startedAt).getTime()
    )
    .slice(0, 6)

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Monitor size={21} className="text-blue-600" />
            <h2 className="text-xl font-bold text-slate-900">
              Computer Activity
            </h2>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Application usage collected by your Windows monitor.
          </p>
        </div>

        <button
          type="button"
          onClick={loadActivities}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={loading ? 'animate-spin' : ''}
          />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading computer activity...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">
                  Computer time today
                </p>
                <Clock3 size={20} className="text-blue-600" />
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900">
                {formatDuration(todaySeconds)}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Based on recorded application activity
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">
                  Applications used today
                </p>
                <AppWindow size={20} className="text-blue-600" />
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900">
                {appUsage.length}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Distinct applications recorded today
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="font-semibold text-slate-900">
                Application Usage Today
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Time spent in each application.
              </p>

              <div className="mt-5 space-y-5">
                {appUsage.length > 0 ? (
                  appUsage.slice(0, 7).map((app) => {
                    const percentage = todaySeconds > 0
                      ? Math.round(
                          (app.seconds / todaySeconds) * 100
                        )
                      : 0

                    return (
                      <div key={app.appName}>
                        <div className="mb-2 flex items-center justify-between gap-3">
                          <span className="truncate text-sm font-medium text-slate-700">
                            {app.appName}
                          </span>
                          <span className="shrink-0 text-sm font-semibold text-slate-700">
                            {formatDuration(app.seconds)}
                          </span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-blue-600"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    )
                  })
                ) : (
                  <div className="rounded-lg bg-slate-50 p-6 text-center text-sm text-slate-400">
                    No computer activity recorded today.
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="font-semibold text-slate-900">
                Weekly Computer Usage
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Recorded application time this week.
              </p>

              <div className="mt-6 flex h-52 items-end justify-between gap-2">
                {weeklyUsage.map((day) => {
                  const height = Math.max(
                    day.seconds > 0 ? 5 : 0,
                    (day.seconds / maxWeeklySeconds) * 100
                  )

                  return (
                    <div
                      key={day.label}
                      className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                    >
                      <div className="flex h-full w-full items-end">
                        <div
                          className="w-full rounded-t-md bg-blue-500"
                          style={{ height: `${height}%` }}
                          title={formatDuration(day.seconds)}
                        />
                      </div>
                      <span className="text-xs text-slate-500">
                        {day.label}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2">
              <Activity size={19} className="text-blue-600" />
              <h3 className="font-semibold text-slate-900">
                Recent Computer Activity
              </h3>
            </div>

            <div className="mt-5 divide-y divide-slate-100">
              {recentActivities.length > 0 ? (
                recentActivities.map((activity) => (
                  <div
                    key={activity.id}
                    className="flex flex-col justify-between gap-2 py-4 first:pt-0 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800">
                        {activity.appName}
                      </p>
                      <p className="mt-1 truncate text-xs text-slate-500">
                        {activity.windowTitle}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {new Date(activity.startedAt).toLocaleString('en-IN')}
                      </p>
                    </div>

                    <span className="shrink-0 text-sm font-semibold text-blue-600">
                      {formatDuration(activity.durationSeconds)}
                    </span>
                  </div>
                ))
              ) : (
                <div className="py-10 text-center text-sm text-slate-400">
                  No computer activity records found.
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  )
}


import { BookOpen, Clock3, Target, TrendingUp } from 'lucide-react'

const stats = [
  { title: 'Study Time Today', value: '0h 00m', icon: Clock3 },
  { title: 'Sessions Completed', value: '0', icon: Target },
  { title: 'Active Subjects', value: '0', icon: BookOpen },
  { title: 'Weekly Study Time', value: '0h 00m', icon: TrendingUp },
]

export default function Dashboard() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">
          Here's an overview of your study activity.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ title, value, icon: Icon }) => (
          <div key={title} className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">{title}</p>
              <Icon size={20} className="text-blue-600" />
            </div>
            <p className="mt-4 text-2xl font-bold text-slate-900">{value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <section className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-2">
          <h2 className="font-semibold text-slate-900">Weekly Study Activity</h2>
          <p className="mt-1 text-sm text-slate-500">
            Your study activity will appear here.
          </p>
          <div className="mt-6 flex h-56 items-center justify-center rounded-lg bg-slate-50 text-sm text-slate-400">
            Weekly chart will appear here
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="font-semibold text-slate-900">Recent Sessions</h2>
          <p className="mt-1 text-sm text-slate-500">
            Your latest study sessions will appear here.
          </p>
          <div className="mt-6 flex h-56 items-center justify-center rounded-lg bg-slate-50 text-sm text-slate-400">
            No sessions yet
          </div>
        </section>
      </div>
    </div>
  )
}

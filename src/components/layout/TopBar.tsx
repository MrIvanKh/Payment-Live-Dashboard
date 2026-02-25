import { useState, useEffect } from 'react'

function LiveClock() {
  const [time, setTime] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  return (
    <span className="text-muted text-sm font-mono">
      {time.toUTCString().split(' ').slice(4, 5).join('')} UTC
    </span>
  )
}

export function TopBar() {
  return (
    <header className="flex items-center justify-between px-6 py-3 border-b border-subtle bg-card">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-sm">
          D
        </div>
        <div>
          <h1 className="text-primary font-semibold text-base leading-tight">Duna Marketplace</h1>
          <p className="text-muted text-xs">Payment Health Dashboard</p>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-healthy animate-pulse" />
          <span className="text-muted text-xs">LIVE</span>
        </div>
        <LiveClock />
      </div>
    </header>
  )
}

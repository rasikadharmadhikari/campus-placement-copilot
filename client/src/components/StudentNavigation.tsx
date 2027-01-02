import { Link } from 'react-router-dom'

type StudentNavigationProps = {
  currentPage: 'dashboard' | 'profile'
}

function StudentNavigation({ currentPage }: StudentNavigationProps) {
  return (
    <nav
      aria-label="Student navigation"
      className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-4 py-3 sm:px-6"
    >
      <Link
        aria-current={currentPage === 'dashboard' ? 'page' : undefined}
        className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        to="/dashboard"
      >
        Dashboard
      </Link>
      <Link
        aria-current={currentPage === 'profile' ? 'page' : undefined}
        className="rounded-lg px-3 py-2 text-sm font-semibold text-blue-800 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        to="/profile"
      >
        Profile
      </Link>
    </nav>
  )
}

export default StudentNavigation

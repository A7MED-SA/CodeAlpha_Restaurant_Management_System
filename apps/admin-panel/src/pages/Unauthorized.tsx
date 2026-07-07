import { Link } from "react-router-dom";

export function Unauthorized() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center animate-reveal-up">
      <div className="stela-card max-w-sm w-full p-8 text-center">
        <p className="text-6xl font-serif font-bold text-crimson">403</p>
        <p className="text-lg font-serif font-semibold text-secondary-900 mt-4">Access Denied</p>
        <p className="text-sm text-secondary-500 mt-2">
          You do not have the credentials to access this area.
        </p>
        <Link
          to="/dashboard"
          className="btn-ghost mt-6 inline-flex"
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}

import { Link } from "react-router-dom";

export function Unauthorized() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary-50">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-red-600">403</h1>
        <p className="mt-4 text-lg text-secondary-700">Access Denied</p>
        <p className="mt-2 text-sm text-secondary-500">
          You don't have permission to access this page.
        </p>
        <Link
          to="/dashboard"
          className="mt-6 inline-block rounded-md bg-primary-600 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-700"
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}

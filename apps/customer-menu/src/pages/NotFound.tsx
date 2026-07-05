interface NotFoundProps {
  message?: string;
}

export function NotFound({ message }: NotFoundProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary-50">
      <div className="mx-auto max-w-md px-4 text-center">
        <h1 className="text-4xl font-bold text-secondary-900">404</h1>
        <p className="mt-4 text-secondary-600">
          {message ||
            "This table does not exist, or the link is invalid. Please ask a staff member for assistance."}
        </p>
      </div>
    </div>
  );
}
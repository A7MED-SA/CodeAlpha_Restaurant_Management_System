interface NotFoundProps {
  message?: string;
}

export function NotFound({ message }: NotFoundProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-sand-stone bg-hieroglyph-pattern p-6">
      <div className="pharaoh-card-luxury max-w-md w-full p-8 text-center animate-scale-up">
        <h1 className="text-6xl font-serif font-bold text-secondary-900 tracking-widest uppercase">404</h1>
        <div className="h-0.5 w-12 bg-royal-gold mx-auto mt-2 mb-4"></div>
        <p className="text-xs uppercase tracking-widest font-bold text-primary-600 mb-2">Lost in time</p>
        <p className="text-sm font-semibold text-secondary-700 leading-relaxed">
          {message ||
            "This table does not exist, or the link is invalid. Please ask a staff member for assistance."}
        </p>
      </div>
    </div>
  );
}
export default function Card({ children, className = '', padding = 'p-6' }) {
  return (
    <div
      className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm ${padding} ${className}`}
    >
      {children}
    </div>
  );
}

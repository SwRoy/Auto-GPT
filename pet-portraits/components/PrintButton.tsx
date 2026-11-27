'use client';
export default function PrintButton({ label = 'Print card' }: { label?: string }) {
  return <button className="btn secondary" onClick={() => window.print()}>{label}</button>;
}

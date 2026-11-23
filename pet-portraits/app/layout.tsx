import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Keepsake Portraits', description: 'Custom portraits of the companions we love, made from your photos.' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site"><div><a href="/" style={{ textDecoration: 'none', fontFamily: 'Georgia', fontSize: '1.2rem' }}>Keepsake Portraits</a><span className="muted">Made in the US · free re-proof</span></div></header>
        <main>{children}</main>
      </body>
    </html>
  );
}

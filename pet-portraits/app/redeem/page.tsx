import { redirect } from 'next/navigation';
import { lookupCode } from '@/lib/prepaid';

const MESSAGES = { invalid: 'That code does not look right. Codes look like KP-ABCD-EFGH.', unknown: 'We could not find that code. Please check it against your card.', used: 'This code has already been used. If that seems wrong, contact us and we will help.' };

export default async function Redeem({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const raw = (await searchParams).code;
  let error = '';
  if (raw) {
    const s = await lookupCode(raw);
    if (s.ok) redirect(`/create/${s.code.skuId}?code=${encodeURIComponent(s.code.code)}`);
    error = MESSAGES[s.reason];
  }
  return (
    <div className="card" style={{ maxWidth: 480 }}>
      <h1>Redeem your portrait</h1>
      <p className="muted">Your clinic has already paid for this portrait. Enter the code from your card to begin.</p>
      <form method="get">
        <label htmlFor="code">Code</label>
        <input id="code" name="code" type="text" placeholder="KP-ABCD-EFGH" defaultValue={raw ?? ''} autoComplete="off" />
        {error && <p className="warn" role="alert">{error}</p>}
        <p><button className="btn" type="submit">Continue</button></p>
      </form>
    </div>
  );
}

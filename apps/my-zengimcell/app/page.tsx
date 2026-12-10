import { PhoneMenu } from '@/components/PhoneMenu';
import { AiWizard } from '@/components/AiWizard';
import { asset } from '@/lib/client';
import { formatMsisdn } from '@/lib/msisdn';
import { mockOtpEnabled } from '@/lib/otp';
import { nextCreationPrice } from '@/lib/pricing';
import { currentMsisdn } from '@/lib/session';
import { getOrCreateSubscriber } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function AiPage() {
  const m = await currentMsisdn();
  const sub = m ? getOrCreateSubscriber(m) : null;
  const price = m && sub ? nextCreationPrice(m, sub.subscribed) : null;
  return (
    <div className="mz-page">
      <header className="mz-topbar">
        <a className="mz-topbar__brand" href="https://zengim.az" aria-label="ZəngimCELL — ana səhifə">
          <img src={asset('/images/zengimcell-logo.png')} alt="ZəngimCELL" width={168} height={38} />
        </a>
        <nav className="mz-topbar__nav" aria-label="Xidmət">
          <a href="https://zengim.az">Melodiyalar kataloqu</a>
        </nav>
        {m && <PhoneMenu phone={formatMsisdn(m)} />}
      </header>
      <main className="mz-main" id="main">
        <AiWizard
          initialPhone={m ? formatMsisdn(m) : null}
          initialSubscribed={sub?.subscribed ?? true}
          initialFree={price?.free ?? true}
          initialPriceAzn={price?.amountAzn ?? 0}
          testMode={mockOtpEnabled()}
        />
      </main>
    </div>
  );
}

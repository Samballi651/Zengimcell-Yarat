import { YaratWizard } from '@/components/YaratWizard';
import { asset } from '@/lib/client';
import { formatMsisdn } from '@/lib/msisdn';
import { nextYaratPrice } from '@/lib/pricing';
import { currentMsisdn } from '@/lib/session';
import { getOrCreateSubscriber } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function YaratPage() {
  const m = await currentMsisdn();
  const sub = m ? getOrCreateSubscriber(m) : null;
  const price = m && sub ? nextYaratPrice(m, sub.subscribed) : null;
  return (
    <div className="mz-page">
      <header className="mz-topbar">
        <a className="mz-topbar__brand" href="https://zengim.az" aria-label="ZəngimCELL — ana səhifə">
          <img src={asset('/images/zengimcell-logo-transparent.png')} alt="ZəngimCELL" width={168} height={36} />
        </a>
        <span className="mz-topbar__title">Yarat</span>
        <a className="mz-btn mz-btn--ghost mz-btn--sm mz-topbar__right" href="https://zengim.az">Melodiyalar kataloqu</a>
      </header>
      <main className="mz-main" id="main">
        <section className="mz-intro">
          <span className="mz-eyebrow mz-eyebrow--dark">ZəngimCELL Yarat</span>
          <h1 className="mz-h1">Öz gözləmə melodiyanı yarat</h1>
          <p className="mz-lead">Mahnı, şeir və ya zəng edənlər üçün salamlama. Təsvir et, sözləri yoxla, dinlə və nömrənə qoş.</p>
          <ul className="mz-facts">
            <li><strong>Ayda 1 melodiya pulsuz</strong> ZəngimCELL abunəçiləri üçün</li>
            <li><strong>1,80 AZN</strong> hər növbəti melodiya</li>
            <li><strong>~2 dəq</strong> hazırlanma</li>
          </ul>
        </section>
        <YaratWizard
          initialPhone={m ? formatMsisdn(m) : null}
          initialSubscribed={sub?.subscribed ?? true}
          initialFree={price?.free ?? true}
          initialPriceAzn={price?.amountAzn ?? 0}
        />
      </main>
    </div>
  );
}

import { Link } from 'react-router-dom';
import { ArrowRightLeft, Plus, Stethoscope } from 'lucide-react';
import { useData } from '../data/DataContext';
import { formatLong, formatTimestamp, formatWeekday, today } from '@bakim-defteri/domain/dates';
import { STOCK_UNIT } from '@bakim-defteri/domain/labels';
import {
  criticalItems,
  formatQty,
  pendingCare,
  recentEvents,
  upcomingCare,
} from '@bakim-defteri/domain/ops';
import { CareRow } from '../components/CareRow';
import { Empty, Section } from '../components/ui';

const UPCOMING_DAYS = 14;

export function Today() {
  const { data } = useData();
  const t = today();
  const pending = pendingCare(data, t);
  const upcoming = upcomingCare(data, UPCOMING_DAYS, t);
  const critical = criticalItems(data);
  const recent = recentEvents(data, 6);
  const overdueCount = pending.filter((c) => c.date < t).length;

  return (
    <div className="page today">
      <header className="page-header today-head">
        <div>
          <p className="eyebrow">{formatWeekday(t)}</p>
          <h1>{formatLong(t)}</h1>
          <p className="page-sub">
            {pending.length === 0
              ? 'Bugün için bekleyen işlem yok.'
              : `${pending.length} bekleyen işlem${overdueCount ? `, ${overdueCount} tanesi gecikmiş` : ''}.`}
          </p>
        </div>
      </header>

      <div className="quick" role="group" aria-label="Hızlı kayıt">
        <Link className="quick-btn" to="/hayvanlar/yeni">
          <Plus size={18} aria-hidden />
          Yeni hayvan
        </Link>
        <Link className="quick-btn" to="/bakim/yeni">
          <Stethoscope size={18} aria-hidden />
          Bakım kaydı
        </Link>
        <Link className="quick-btn" to="/stok/hareket">
          <ArrowRightLeft size={18} aria-hidden />
          Stok girişi / çıkışı
        </Link>
      </div>

      <div className="today-grid">
        <div className="today-col">
          <Section title="Bekleyen bakım işlemleri" id="s-bekleyen">
            {pending.length === 0 ? (
              <Empty title="Bekleyen işlem yok">
                Planlanan tarihi bugün ya da geçmiş olan tüm işlemler tamamlanmış.
              </Empty>
            ) : (
              <ul className="care-list">
                {pending.map((c) => (
                  <CareRow key={c.id} rec={c} />
                ))}
              </ul>
            )}
          </Section>

          <Section
            title="Yaklaşan kontroller"
            id="s-yaklasan"
            aside={<span className="section-note">Önümüzdeki {UPCOMING_DAYS} gün</span>}
          >
            {upcoming.length === 0 ? (
              <Empty title="Yaklaşan planlı işlem yok" />
            ) : (
              <ul className="care-list">
                {upcoming.map((c) => (
                  <CareRow key={c.id} rec={c} />
                ))}
              </ul>
            )}
          </Section>
        </div>

        <div className="today-col">
          <Section
            title="Kritik stok"
            id="s-stok"
            aside={
              <Link className="section-link" to="/stok">
                Tüm stok
              </Link>
            }
          >
            {critical.length === 0 ? (
              <Empty title="Minimum seviyenin altında ürün yok" />
            ) : (
              <ul className="plain-list">
                {critical.map(({ item, qty }) => (
                  <li key={item.id} className="stock-line">
                    <Link to={`/stok/${item.id}`}>{item.name}</Link>
                    <span className="num">
                      <strong className="text-clay">{formatQty(qty)}</strong>
                      <span className="muted">
                        {' '}
                        / en az {formatQty(item.minLevel)} {STOCK_UNIT[item.unit]}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Son kayıtlar" id="s-son">
            {recent.length === 0 ? (
              <Empty title="Henüz kayıt yok" />
            ) : (
              <ol className="log">
                {recent.map((e) => {
                  const animal = e.animalId
                    ? data.animals.find((a) => a.id === e.animalId)
                    : undefined;
                  const item = e.itemId
                    ? data.stockItems.find((i) => i.id === e.itemId)
                    : undefined;
                  return (
                    <li key={e.id}>
                      <time dateTime={e.at}>{formatTimestamp(e.at)}</time>
                      <p>
                        {animal && (
                          <>
                            <Link to={`/hayvanlar/${animal.id}`}>{animal.name}</Link>:{' '}
                          </>
                        )}
                        {item && !animal ? <Link to={`/stok/${item.id}`}>{e.text}</Link> : e.text}
                        {e.enteredBy && <span className="muted"> — {e.enteredBy}</span>}
                      </p>
                    </li>
                  );
                })}
              </ol>
            )}
          </Section>
        </div>
      </div>
    </div>
  );
}

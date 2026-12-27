import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../data/DataContext';
import { SHELTER_TIME_ZONE } from '../lib/clock';
import { ageText, formatShort } from '../lib/format';
import { isoDateIn } from '@bakim-defteri/domain/dates';
import { ADOPTION, SPECIES } from '../lib/labels';
import { ADOPTION_VALUES, type HistoryEvent } from '@bakim-defteri/domain/types';
import { AnimalPortrait } from '../components/AnimalArt';
import { AdoptionChanger } from '../components/AdoptionChanger';
import { Empty, HealthBadge, PageHeader } from '../components/ui';

function lastChange(events: readonly HistoryEvent[], animalId: string): string | null {
  const e = events
    .filter(
      (x) =>
        (x.kind === 'adoption-changed' || x.kind === 'adoption-reverted') &&
        x.animalId === animalId,
    )
    .sort((a, b) => b.at.localeCompare(a.at))[0];
  return e ? isoDateIn(SHELTER_TIME_ZONE, new Date(e.at)) : null;
}

export function Adoption() {
  const { data } = useData();
  const [editing, setEditing] = useState<string | null>(null);
  const open = data.animals.filter((a) => !a.closed);

  return (
    <div className="page">
      <PageHeader
        title="Sahiplendirme"
        sub="Durum değişiklikleri hayvanın işlem geçmişine yazılır. Başvuru ve kişisel bilgi bu prototipte tutulmaz."
      />
      <div className="board">
        {ADOPTION_VALUES.map((status) => {
          const list = open
            .filter((a) => a.adoptionStatus === status)
            .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
          return (
            <section key={status} className="board-col" aria-labelledby={`col-${status}`}>
              <h2 id={`col-${status}`}>
                {ADOPTION[status]} <span className="count">{list.length}</span>
              </h2>
              {list.length === 0 ? (
                <Empty title="Bu durumda hayvan yok" />
              ) : (
                <ul>
                  {list.map((a) => {
                    const since = lastChange(data.events, a.id);
                    return (
                      <li key={a.id} className="board-card">
                        <div className="board-card-main">
                          <Link
                            to={`/hayvanlar/${a.id}`}
                            className="board-thumb"
                            tabIndex={-1}
                            aria-hidden
                          >
                            <AnimalPortrait animal={a} />
                          </Link>
                          <div>
                            <Link to={`/hayvanlar/${a.id}`} className="strong">
                              {a.name}
                            </Link>
                            <p className="muted small">
                              {SPECIES[a.species]} · {ageText(a.estimatedBirth)}
                            </p>
                            <p className="muted small">
                              {since
                                ? `${formatShort(since)} itibarıyla`
                                : `${formatShort(a.intakeDate)} kaydından beri`}
                            </p>
                            <HealthBadge s={a.healthStatus} />
                          </div>
                        </div>
                        {editing === a.id ? (
                          <AdoptionChanger animal={a} onDone={() => setEditing(null)} />
                        ) : (
                          <button className="btn btn-ghost btn-sm" onClick={() => setEditing(a.id)}>
                            Durumu değiştir
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

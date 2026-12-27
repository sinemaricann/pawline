import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../data/DataContext';
import { ageText, formatShort, toISODate } from '@bakim-defteri/domain/dates';
import { ADOPTION, ADOPTION_ORDER, SPECIES } from '@bakim-defteri/domain/labels';
import type { AppData } from '@bakim-defteri/domain/types';
import { AnimalPortrait } from '../components/AnimalArt';
import { AdoptionChanger } from '../components/AdoptionChanger';
import { Empty, HealthBadge, PageHeader } from '../components/ui';

function lastChange(data: AppData, animalId: string): string | null {
  const e = data.events
    .filter((x) => x.animalId === animalId && x.kind === 'sahiplendirme-durumu')
    .sort((a, b) => b.at.localeCompare(a.at))[0];
  return e ? toISODate(new Date(e.at)) : null;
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
        {ADOPTION_ORDER.map((status) => {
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
                    const since = lastChange(data, a.id);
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

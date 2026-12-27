import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArchiveRestore, Archive, ChevronLeft, HeartHandshake, Pencil, Plus } from 'lucide-react';
import { useData } from '../data/DataContext';
import { eventText } from '../lib/eventText';
import { ageText, formatLong, formatShort, formatTimestamp } from '../lib/format';
import { today } from '../lib/clock';
import { closeAnimal, reopenAnimal } from '../data/commands';
import { CARE_TYPE, CLOSE_REASON, SEX, SPECIES, YESNO, options } from '../lib/labels';
import type { Animal, CloseReason } from '@bakim-defteri/domain/types';
import { AnimalPortrait } from '../components/AnimalArt';
import { AdoptionChanger } from '../components/AdoptionChanger';
import { CareRow } from '../components/CareRow';
import {
  AdoptionBadge,
  Empty,
  EnteredByField,
  FormError,
  HealthBadge,
  Section,
  SelectField,
  TextField,
  useEnteredBy,
  useFormErrors,
} from '../components/ui';
import { NotFound } from './NotFound';
import { rememberedName } from '../data/storage';

function CloseForm({ animal, onDone }: { animal: Animal; onDone: () => void }) {
  const { apply } = useData();
  const [reason, setReason] = useState<CloseReason>('transfer');
  const [date, setDate] = useState(today());
  const [note, setNote] = useState('');
  const { by, setBy, remember } = useEnteredBy();
  const { errors, formError, run } = useFormErrors();

  function submit(e: FormEvent) {
    e.preventDefault();
    run(() => {
      const ok = apply(
        (d) => closeAnimal(d, animal.id, { reason, date, note }, by),
        `${animal.name} kaydı kapatıldı.`,
        { undo: (d) => reopenAnimal(d, animal.id, by) },
      );
      if (ok) {
        remember();
        onDone();
      }
      return ok;
    });
  }

  return (
    <form className="panel form" onSubmit={submit} noValidate>
      <p className="field-hint">
        Kayıt silinmez; geçmişiyle birlikte “Kapalı kayıtlar” altında saklanır ve istenirse yeniden
        açılabilir.
      </p>
      <FormError message={formError} />
      <div className="grid-2">
        <SelectField
          label="Neden"
          options={options(CLOSE_REASON)}
          value={reason}
          onValue={setReason}
        />
        <TextField
          label="Tarih"
          type="date"
          max={today()}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          error={errors.date}
        />
      </div>
      <TextField
        label="Not (isteğe bağlı)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={300}
      />
      <EnteredByField value={by} onChange={setBy} error={errors.enteredBy} />
      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={onDone}>
          Vazgeç
        </button>
        <button type="submit" className="btn btn-danger">
          Kaydı kapat
        </button>
      </div>
    </form>
  );
}

export function AnimalDetail() {
  const { id } = useParams();
  const { data, apply, notify } = useData();
  const [panel, setPanel] = useState<'none' | 'adoption' | 'close'>('none');
  const animal = data.animals.find((a) => a.id === id);
  if (!animal) return <NotFound what="Hayvan kaydı" />;

  const care = data.care.filter((c) => c.animalId === animal.id);
  const planned = care
    .filter((c) => c.status === 'planned')
    .sort((a, b) => a.date.localeCompare(b.date));
  const done = care
    .filter((c) => c.status === 'completed')
    .sort((a, b) => (b.completedAt ?? b.date).localeCompare(a.completedAt ?? a.date));
  const events = data.events
    .filter((e) => 'animalId' in e && e.animalId === animal.id)
    .sort((a, b) => b.at.localeCompare(a.at));

  function reopen() {
    const by = rememberedName.get();
    if (!by) {
      notify(
        'Kaydı yeniden açmak için önce herhangi bir formda “Kaydı giren” adını girin.',
        'error',
      );
      return;
    }
    if (!animal?.closed) return;
    const { id: animalId, name, closed } = animal;
    apply((d) => reopenAnimal(d, animalId, by), `${name} kaydı yeniden açıldı.`, {
      undo: (d) => closeAnimal(d, animalId, closed, by),
    });
  }

  return (
    <div className="page">
      <Link className="back" to="/hayvanlar">
        <ChevronLeft size={16} aria-hidden />
        Hayvanlar
      </Link>

      <article className="profile">
        <AnimalPortrait animal={animal} className="profile-portrait" />
        <div className="profile-body">
          <p className="code">{animal.code}</p>
          <h1>{animal.name}</h1>
          <div className="badges">
            {animal.closed ? (
              <span className="badge tone-neutral">
                Kayıt kapalı — {CLOSE_REASON[animal.closed.reason]},{' '}
                {formatShort(animal.closed.date)}
              </span>
            ) : (
              <>
                <HealthBadge s={animal.healthStatus} />
                <AdoptionBadge s={animal.adoptionStatus} />
              </>
            )}
          </div>

          <dl className="facts">
            <div>
              <dt>Tür</dt>
              <dd>{SPECIES[animal.species]}</dd>
            </div>
            <div>
              <dt>Cinsiyet</dt>
              <dd>{SEX[animal.sex]}</dd>
            </div>
            <div>
              <dt>Tahmini yaş</dt>
              <dd>{ageText(animal.estimatedBirth)}</dd>
            </div>
            <div>
              <dt>Geliş tarihi</dt>
              <dd>{formatLong(animal.intakeDate)}</dd>
            </div>
            <div>
              <dt>Bulunduğu alan</dt>
              <dd>{animal.location || '—'}</dd>
            </div>
            <div>
              <dt>Kısırlaştırma</dt>
              <dd>{YESNO[animal.sterilized]}</dd>
            </div>
            <div className="wide">
              <dt>Mikroçip</dt>
              <dd className="num">{animal.microchip || 'Kayıtlı değil'}</dd>
            </div>
          </dl>

          <div className="profile-actions">
            {!animal.closed && (
              <>
                <Link className="btn btn-primary" to={`/bakim/yeni?hayvan=${animal.id}`}>
                  <Plus size={16} aria-hidden />
                  Bakım kaydı
                </Link>
                <button
                  className="btn btn-secondary"
                  onClick={() => setPanel(panel === 'adoption' ? 'none' : 'adoption')}
                  aria-expanded={panel === 'adoption'}
                >
                  <HeartHandshake size={16} aria-hidden />
                  Sahiplendirme durumu
                </button>
              </>
            )}
            <Link className="btn btn-ghost" to={`/hayvanlar/${animal.id}/duzenle`}>
              <Pencil size={16} aria-hidden />
              Düzenle
            </Link>
            {animal.closed ? (
              <button className="btn btn-ghost" onClick={reopen}>
                <ArchiveRestore size={16} aria-hidden />
                Kaydı yeniden aç
              </button>
            ) : (
              <button
                className="btn btn-ghost"
                onClick={() => setPanel(panel === 'close' ? 'none' : 'close')}
                aria-expanded={panel === 'close'}
              >
                <Archive size={16} aria-hidden />
                Kaydı kapat
              </button>
            )}
          </div>
          {panel === 'adoption' && (
            <AdoptionChanger animal={animal} onDone={() => setPanel('none')} />
          )}
          {panel === 'close' && <CloseForm animal={animal} onDone={() => setPanel('none')} />}
        </div>
      </article>

      <div className="detail-grid">
        <div>
          <Section title="Bakım notları" id="d-notlar">
            {animal.notes ? (
              <p className="prose">{animal.notes}</p>
            ) : (
              <Empty title="Not eklenmemiş" />
            )}
          </Section>

          <Section title="Planlanan işlemler" id="d-plan">
            {planned.length === 0 ? (
              <Empty title="Planlanmış işlem yok" />
            ) : (
              <ul className="care-list">
                {planned.map((c) => (
                  <CareRow key={c.id} rec={c} showAnimal={false} />
                ))}
              </ul>
            )}
          </Section>

          <Section title="Sağlık ve bakım geçmişi" id="d-gecmis">
            {done.length === 0 ? (
              <Empty title="Tamamlanmış kayıt yok" />
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th scope="col">Tarih</th>
                      <th scope="col">Tür</th>
                      <th scope="col">İşlem</th>
                      <th scope="col">Kaydı giren</th>
                    </tr>
                  </thead>
                  <tbody>
                    {done.map((c) => (
                      <tr key={c.id}>
                        <td className="nowrap">{formatShort(c.completedAt ?? c.date)}</td>
                        <td>{CARE_TYPE[c.type]}</td>
                        <td>
                          {c.title}
                          {c.notes && <span className="cell-note">{c.notes}</span>}
                        </td>
                        <td>{(c.completedBy ?? c.createdBy).name}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        </div>

        <Section title="İşlem geçmişi" id="d-log">
          {events.length === 0 ? (
            <Empty title="Kayıtlı işlem yok" />
          ) : (
            <ol className="log">
              {events.map((e) => (
                <li key={e.id}>
                  <time dateTime={e.at}>{formatTimestamp(e.at)}</time>
                  <p>
                    {eventText(e)}
                    <span className="muted"> — {e.by.name}</span>
                  </p>
                </li>
              ))}
            </ol>
          )}
        </Section>
      </div>
    </div>
  );
}

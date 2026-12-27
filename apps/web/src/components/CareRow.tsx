import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useData } from '../data/DataContext';
import { errorText } from '../lib/errorText';
import { rememberedName } from '../data/storage';
import { formatShort, relativeDay } from '../lib/format';
import { today } from '../lib/clock';
import { completeCare, reopenCare } from '../data/commands';
import { CARE_TYPE } from '../lib/labels';
import type { CareRecord } from '@bakim-defteri/domain/types';
import { AnimalPortrait } from './AnimalArt';

/** Completes planned care in one tap; asks for a name first if none is remembered. */
function CompleteControl({ rec, name }: { rec: CareRecord; name: string }) {
  const { apply } = useData();
  const [asking, setAsking] = useState(false);
  const [by, setBy] = useState('');
  const [err, setErr] = useState('');

  function complete(enteredBy: string) {
    try {
      apply((d) => completeCare(d, rec.id, enteredBy), `${name}: “${rec.title}” tamamlandı.`, {
        undo: (d) => reopenCare(d, rec.id, enteredBy),
      });
      rememberedName.set(enteredBy);
      setAsking(false);
    } catch (e) {
      const text = errorText(e);
      if (!text) throw e;
      setErr(text.fields.enteredBy ?? text.message);
    }
  }

  if (asking) {
    return (
      <form
        className="inline-ask"
        onSubmit={(e) => {
          e.preventDefault();
          complete(by);
        }}
      >
        <label className="sr-only" htmlFor={`by-${rec.id}`}>
          Kaydı giren
        </label>
        <input
          id={`by-${rec.id}`}
          placeholder="Adınız"
          value={by}
          onChange={(e) => setBy(e.target.value)}
          aria-invalid={Boolean(err)}
          autoFocus
          maxLength={40}
        />
        <button className="btn btn-primary btn-sm" type="submit">
          Kaydet
        </button>
        <button className="btn btn-ghost btn-sm" type="button" onClick={() => setAsking(false)}>
          Vazgeç
        </button>
        {err && <p className="field-error">{err}</p>}
      </form>
    );
  }

  return (
    <button
      className="btn btn-secondary btn-sm"
      onClick={() => {
        const remembered = rememberedName.get();
        if (remembered) complete(remembered);
        else setAsking(true);
      }}
    >
      <Check size={16} aria-hidden />
      Tamamlandı
    </button>
  );
}

export function CareRow({ rec, showAnimal = true }: { rec: CareRecord; showAnimal?: boolean }) {
  const { data } = useData();
  const animal = data.animals.find((a) => a.id === rec.animalId);
  const planned = rec.status === 'planned';
  const overdue = planned && rec.date < today();
  const name = animal?.name ?? 'Bilinmeyen kayıt';
  return (
    <li className={`care-row ${overdue ? 'is-overdue' : ''}`}>
      {showAnimal && animal && (
        <Link to={`/hayvanlar/${animal.id}`} className="care-thumb" tabIndex={-1} aria-hidden>
          <AnimalPortrait animal={animal} />
        </Link>
      )}
      <div className="care-main">
        <p className="care-title">
          {showAnimal && animal && (
            <>
              <Link to={`/hayvanlar/${animal.id}`}>{animal.name}</Link>
              <span className="sep" aria-hidden>
                ·
              </span>
            </>
          )}
          {rec.title}
        </p>
        <p className="care-meta">
          <span>{CARE_TYPE[rec.type]}</span>
          <span className={overdue ? 'text-clay' : ''}>
            {planned
              ? `${relativeDay(rec.date)} (${formatShort(rec.date)})`
              : formatShort(rec.completedAt ?? rec.date)}
          </span>
          {!planned && <span>{(rec.completedBy ?? rec.createdBy).name}</span>}
        </p>
        {rec.notes && !showAnimal && <p className="care-notes">{rec.notes}</p>}
      </div>
      {planned && !animal?.closed && (
        <div className="care-action">
          <CompleteControl rec={rec} name={name} />
        </div>
      )}
    </li>
  );
}

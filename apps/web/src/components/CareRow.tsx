import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useData } from '../data/DataContext';
import { rememberedName } from '../data/storage';
import { formatShort, relativeDay, today } from '@bakim-defteri/domain/dates';
import { CARE_TYPE } from '@bakim-defteri/domain/labels';
import { completeCare, ValidationError } from '@bakim-defteri/domain/ops';
import type { CareRecord } from '@bakim-defteri/domain/types';
import { AnimalPortrait } from './AnimalArt';

/** Planlı bir işlemi tek dokunuşla tamamlar; ad bilinmiyorsa önce sorar. */
function CompleteControl({ rec, name }: { rec: CareRecord; name: string }) {
  const { apply } = useData();
  const [asking, setAsking] = useState(false);
  const [by, setBy] = useState('');
  const [err, setErr] = useState('');

  function complete(enteredBy: string) {
    try {
      apply((d) => completeCare(d, rec.id, enteredBy), `${name}: “${rec.title}” tamamlandı.`, {
        undoable: true,
      });
      rememberedName.set(enteredBy);
      setAsking(false);
    } catch (e) {
      if (e instanceof ValidationError) setErr(e.fields.enteredBy ?? e.message);
      else throw e;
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
  const planned = rec.status === 'planlandi';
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
          {!planned && <span>{rec.completedBy ?? rec.enteredBy}</span>}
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

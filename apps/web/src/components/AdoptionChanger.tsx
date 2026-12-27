import { useState, type FormEvent } from 'react';
import { useData } from '../data/DataContext';
import { ADOPTION, options } from '../lib/labels';
import { revertAdoptionStatus, setAdoptionStatus } from '../data/commands';
import type { AdoptionStatus, Animal } from '@bakim-defteri/domain/types';
import {
  EnteredByField,
  FormError,
  SelectField,
  TextField,
  useEnteredBy,
  useFormErrors,
} from './ui';

/** Changes the adoption status with an optional note. */
export function AdoptionChanger({ animal, onDone }: { animal: Animal; onDone: () => void }) {
  const { apply } = useData();
  const [status, setStatus] = useState<AdoptionStatus>(animal.adoptionStatus);
  const [note, setNote] = useState('');
  const { by, setBy, remember } = useEnteredBy();
  const { errors, formError, run } = useFormErrors();
  const isReturn = animal.adoptionStatus === 'adopted' && status !== 'adopted';

  function submit(e: FormEvent) {
    e.preventDefault();
    if (status === animal.adoptionStatus) return onDone();
    run(() => {
      const ok = apply(
        (d) => setAdoptionStatus(d, animal.id, { status, note }, by),
        `${animal.name}: ${ADOPTION[status]}.`,
        {
          undo: (d) =>
            revertAdoptionStatus(
              d,
              animal.id,
              { previous: animal.adoptionStatus, current: status },
              by,
            ),
        },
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
      <FormError message={formError} />
      <SelectField
        label="Yeni durum"
        options={options(ADOPTION)}
        value={status}
        onValue={setStatus}
      />
      {isReturn && (
        <p className="field-hint">
          Bu değişiklik işlem geçmişine “sahiplendirmeden iade” olarak yazılır.
        </p>
      )}
      <TextField
        label="Not (isteğe bağlı)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        error={errors.note}
        placeholder="ör. Tanışma ziyareti yapıldı"
        maxLength={500}
        hint="Kişisel bilgi (ad, telefon, adres) yazmayın."
      />
      <EnteredByField value={by} onChange={setBy} error={errors.enteredBy} />
      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={onDone}>
          Vazgeç
        </button>
        <button
          type="submit"
          className="btn btn-primary"
          disabled={status === animal.adoptionStatus}
        >
          Durumu kaydet
        </button>
      </div>
    </form>
  );
}

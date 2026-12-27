import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Download, Plus } from 'lucide-react';
import { useData } from '../data/DataContext';
import type { CareInput } from '@bakim-defteri/domain/schemas';
import { openAnimalIds } from '@bakim-defteri/domain/selectors';
import { formatShort } from '../lib/format';
import { today } from '../lib/clock';
import { addCare } from '../data/commands';
import { CARE_TYPE, options } from '../lib/labels';
import type { CareStatus, CareType } from '@bakim-defteri/domain/types';
import { CareRow } from '../components/CareRow';
import {
  Empty,
  EnteredByField,
  Field,
  FormError,
  PageHeader,
  SelectField,
  TextArea,
  TextField,
  useEnteredBy,
  useFormErrors,
} from '../components/ui';
import { exportCare } from '../lib/exports';

export function CareList() {
  const { data } = useData();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('durum') as CareStatus | null) ?? 'planned';
  const type = (params.get('tur') as CareType | null) ?? '';
  const animalId = params.get('hayvan') ?? '';

  function set(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  const active = openAnimalIds(data.animals);
  const list = useMemo(() => {
    return data.care
      .filter((c) => c.status === tab)
      .filter((c) => !type || c.type === type)
      .filter((c) => !animalId || c.animalId === animalId)
      .filter((c) => tab === 'completed' || active.has(c.animalId))
      .sort((a, b) =>
        tab === 'planned'
          ? a.date.localeCompare(b.date)
          : (b.completedAt ?? b.date).localeCompare(a.completedAt ?? a.date),
      );
  }, [data.care, tab, type, animalId, active]);

  const animalsSorted = [...data.animals].sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  const t = today();

  return (
    <div className="page">
      <PageHeader
        title="Sağlık ve bakım"
        sub="Muayene, aşı, tedavi notu, bakım işlemi ve kontroller. Sistem yalnızca girilen bilgiyi kaydeder."
        actions={
          <>
            <button
              className="btn btn-ghost"
              onClick={() => exportCare(data, list)}
              disabled={list.length === 0}
            >
              <Download size={16} aria-hidden />
              CSV
            </button>
            <Link
              className="btn btn-primary"
              to={`/bakim/yeni${animalId ? `?hayvan=${animalId}` : ''}`}
            >
              <Plus size={16} aria-hidden />
              Yeni kayıt
            </Link>
          </>
        }
      />

      <div className="filters">
        <div className="seg" role="radiogroup" aria-label="Durum">
          {(['planned', 'completed'] as CareStatus[]).map((s) => (
            <button
              key={s}
              role="radio"
              aria-checked={tab === s}
              className={tab === s ? 'is-on' : ''}
              onClick={() => set('durum', s === 'planned' ? '' : s)}
            >
              {s === 'planned' ? 'Planlanan' : 'Tamamlanan'}
            </button>
          ))}
        </div>
        <div className="filter-selects">
          <label>
            <span className="sr-only">Kayıt türü</span>
            <select value={type} onChange={(e) => set('tur', e.target.value)}>
              <option value="">Tüm kayıt türleri</option>
              {options(CARE_TYPE).map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Hayvan</span>
            <select value={animalId} onChange={(e) => set('hayvan', e.target.value)}>
              <option value="">Tüm hayvanlar</option>
              {animalsSorted.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.code})
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {list.length === 0 ? (
        <Empty title={tab === 'planned' ? 'Planlanmış işlem yok' : 'Tamamlanmış kayıt yok'}>
          Filtreleri değiştirin ya da <Link to="/bakim/yeni">yeni bir kayıt ekleyin</Link>.
        </Empty>
      ) : tab === 'planned' ? (
        <ul className="care-list">
          {list.map((c) => (
            <CareRow key={c.id} rec={c} />
          ))}
        </ul>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Tarih</th>
                <th scope="col">Hayvan</th>
                <th scope="col">Tür</th>
                <th scope="col">İşlem</th>
                <th scope="col">Kaydı giren</th>
              </tr>
            </thead>
            <tbody>
              {list.map((c) => {
                const a = data.animals.find((x) => x.id === c.animalId);
                return (
                  <tr key={c.id}>
                    <td className="nowrap">{formatShort(c.completedAt ?? c.date)}</td>
                    <td>{a ? <Link to={`/hayvanlar/${a.id}`}>{a.name}</Link> : '—'}</td>
                    <td>{CARE_TYPE[c.type]}</td>
                    <td>
                      {c.title}
                      {c.notes && <span className="cell-note">{c.notes}</span>}
                    </td>
                    <td>{(c.completedBy ?? c.createdBy).name}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {tab === 'planned' && list.some((c) => c.date < t) && (
        <p className="field-hint">Kırmızı kenarlı satırların planlanan tarihi geçmiş.</p>
      )}
    </div>
  );
}

type CareForm = CareInput & { animalId: string };

export function CareForm() {
  const { data, apply } = useData();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const preset = params.get('hayvan') ?? '';
  const candidates = data.animals
    .filter((a) => !a.closed)
    .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  const [form, setForm] = useState<CareForm>({
    animalId: candidates.some((a) => a.id === preset) ? preset : '',
    type: 'exam',
    title: '',
    date: today(),
    status: 'completed',
    notes: '',
  });
  const { by, setBy, remember } = useEnteredBy();
  const { errors, formError, run } = useFormErrors();
  const set = <K extends keyof CareForm>(k: K, v: CareForm[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  function submit(e: FormEvent) {
    e.preventDefault();
    run(() => {
      const ok = apply(
        (d) => addCare(d, form, by),
        form.status === 'planned' ? 'İşlem planlandı.' : 'Bakım kaydı eklendi.',
      );
      if (ok) {
        remember();
        navigate(`/hayvanlar/${form.animalId}`);
      }
      return ok;
    });
  }

  if (candidates.length === 0) {
    return (
      <div className="page narrow">
        <PageHeader title="Yeni bakım kaydı" />
        <Empty title="Kayıt eklenebilecek hayvan yok">
          Önce <Link to="/hayvanlar/yeni">bir hayvan kaydı oluşturun</Link>.
        </Empty>
      </div>
    );
  }

  const planned = form.status === 'planned';

  return (
    <div className="page narrow">
      <PageHeader title="Yeni bakım kaydı" sub="Kayıt seçilen hayvanın geçmişine eklenir." />
      <form className="form" onSubmit={submit} noValidate>
        <FormError message={formError} />
        <fieldset>
          <Field label="Hayvan" error={errors.animalId}>
            {(id, d) => (
              <select
                id={id}
                value={form.animalId}
                onChange={(e) => set('animalId', e.target.value)}
                aria-invalid={Boolean(errors.animalId)}
                aria-describedby={d}
              >
                <option value="">Seçin…</option>
                {candidates.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.code})
                  </option>
                ))}
              </select>
            )}
          </Field>
          <div className="seg seg-full" role="radiogroup" aria-label="Kayıt durumu">
            <button
              type="button"
              role="radio"
              aria-checked={!planned}
              className={!planned ? 'is-on' : ''}
              onClick={() => set('status', 'completed')}
            >
              Yapıldı
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={planned}
              className={planned ? 'is-on' : ''}
              onClick={() =>
                setForm((f) => ({
                  ...f,
                  status: 'planned',
                  date: f.date <= today() ? '' : f.date,
                }))
              }
            >
              İleri tarihe planla
            </button>
          </div>
          <div className="grid-2">
            <SelectField
              label="Kayıt türü"
              options={options(CARE_TYPE)}
              value={form.type}
              onValue={(v) => set('type', v)}
            />
            <TextField
              label={planned ? 'Planlanan tarih' : 'İşlem tarihi'}
              type="date"
              value={form.date}
              max={planned ? undefined : today()}
              onChange={(e) => set('date', e.target.value)}
              error={errors.date}
            />
          </div>
          <TextField
            label="Başlık"
            value={form.title}
            onChange={(e) => set('title', e.target.value)}
            error={errors.title}
            placeholder="ör. Kuduz aşısı, pansuman değişimi"
            maxLength={80}
          />
          <TextArea
            label="Notlar (isteğe bağlı)"
            value={form.notes}
            onChange={(e) => set('notes', e.target.value)}
            error={errors.notes}
            hint="Veteriner hekimin talimatını ya da yapılan işlemi olduğu gibi yazın. Sistem öneri üretmez."
            maxLength={2000}
          />
          <EnteredByField value={by} onChange={setBy} error={errors.enteredBy} />
        </fieldset>
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={() => navigate(-1)}>
            Vazgeç
          </button>
          <button className="btn btn-primary" type="submit">
            {planned ? 'Planla' : 'Kaydet'}
          </button>
        </div>
      </form>
    </div>
  );
}

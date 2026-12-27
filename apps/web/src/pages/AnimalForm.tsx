import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ImagePlus, Trash2 } from 'lucide-react';
import { useData } from '../data/DataContext';
import type { NewAnimalInput } from '@bakim-defteri/domain/schemas';
import { BACKGROUNDS, COATS, coatKeyOf, makeArt, type CoatKey } from '../data/seed';
import { ageParts, birthFromAge } from '@bakim-defteri/domain/dates';
import { today } from '../lib/clock';
import { createAnimal, updateAnimal } from '../data/commands';
import { ADOPTION, EARS, HEALTH, MARKINGS, SEX, SPECIES, YESNO, options } from '../lib/labels';
import type { Animal, AnimalArt } from '@bakim-defteri/domain/types';
import { ArtSvg } from '../components/AnimalArt';
import {
  EnteredByField,
  FormError,
  PageHeader,
  SelectField,
  TextArea,
  TextField,
  useEnteredBy,
  useFormErrors,
} from '../components/ui';
import { compressImage, ImageError } from '../lib/image';
import { NotFound } from './NotFound';

/** A new animal cannot start out adopted. */
const { adopted: _adopted, ...INITIAL_ADOPTION } = ADOPTION;

/** The form asks for an age; the record stores a birth month. */
type FormState = Omit<NewAnimalInput, 'estimatedBirth'> & { ageYears: number; ageMonths: number };

function blankForm(): FormState {
  return {
    name: '',
    species: 'dog',
    sex: 'unknown',
    ageYears: 1,
    ageMonths: 0,
    intakeDate: today(),
    location: '',
    microchip: '',
    sterilized: 'unknown',
    healthStatus: 'observation',
    adoptionStatus: 'not-ready',
    notes: '',
    art: makeArt('kum', 'upright', 'none', Math.floor(Math.random() * BACKGROUNDS.length)),
  };
}

function fromAnimal(a: Animal): FormState {
  const { years, months } = ageParts(a.estimatedBirth, today());
  // Adoption status is not edited here, so its value is never submitted.
  return { ...a, adoptionStatus: 'not-ready', ageYears: years, ageMonths: months };
}

export function AnimalFormPage() {
  const { id } = useParams();
  const { data } = useData();
  if (!id) return <AnimalForm />;
  const animal = data.animals.find((a) => a.id === id);
  if (!animal) return <NotFound what="Hayvan kaydı" />;
  return <AnimalForm animal={animal} />;
}

function AnimalForm({ animal }: { animal?: Animal }) {
  const { apply } = useData();
  const navigate = useNavigate();
  // The version the user started from. If a colleague saves first, ours is refused.
  const [opened] = useState(animal);
  const [form, setForm] = useState<FormState>(() => (animal ? fromAnimal(animal) : blankForm()));
  const [ageTouched, setAgeTouched] = useState(false);
  const [photoErr, setPhotoErr] = useState('');
  const [busy, setBusy] = useState(false);
  const { by, setBy, remember } = useEnteredBy();
  const { errors, formError, run } = useFormErrors();

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((f) => ({ ...f, [k]: v }));
  const setArt = (patch: Partial<AnimalArt>) =>
    setForm((f) => ({ ...f, art: { ...f.art, ...patch } }));

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    setPhotoErr('');
    setBusy(true);
    try {
      set('photo', await compressImage(file));
    } catch (e) {
      setPhotoErr(e instanceof ImageError ? e.message : 'Fotoğraf eklenemedi.');
    } finally {
      setBusy(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const { ageYears, ageMonths, adoptionStatus, ...rest } = form;
    // Keep the stored birth month unless the age was changed, or rounding would shift it.
    const estimatedBirth =
      opened && !ageTouched ? opened.estimatedBirth : birthFromAge(ageYears, ageMonths, today());
    const input = { ...rest, estimatedBirth };
    run(() => {
      if (opened) {
        const ok = apply(
          (d) => updateAnimal(d, opened.id, input, opened.version, by),
          'Kayıt güncellendi.',
        );
        if (ok) {
          remember();
          navigate(`/hayvanlar/${opened.id}`);
        }
        return ok;
      }
      let newId = '';
      const ok = apply((d) => {
        const created = createAnimal(d, { ...input, adoptionStatus }, by);
        newId = created.id;
        return created.data;
      }, `${input.name.trim()} kaydedildi.`);
      if (ok) {
        remember();
        navigate(`/hayvanlar/${newId}`);
      }
      return ok;
    });
  }

  const coatKey = coatKeyOf(form.art);

  return (
    <div className="page narrow">
      <PageHeader
        title={animal ? `${animal.name} — düzenle` : 'Yeni hayvan kaydı'}
        sub={animal ? animal.code : 'Kayıt numarası kaydettiğinizde otomatik verilir.'}
      />
      <form className="form" onSubmit={submit} noValidate>
        <FormError message={formError} />

        <fieldset>
          <legend>Kimlik</legend>
          <div className="grid-2">
            <TextField
              label="İsim"
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              error={errors.name}
              maxLength={40}
              required
            />
            <SelectField
              label="Tür"
              options={options(SPECIES)}
              value={form.species}
              onValue={(v) => set('species', v)}
            />
            <SelectField
              label="Cinsiyet"
              options={options(SEX)}
              value={form.sex}
              onValue={(v) => set('sex', v)}
            />
            <div className={`field ${errors.estimatedBirth ? 'has-error' : ''}`}>
              <span className="label" id="age-label">
                Tahmini yaş
              </span>
              <div className="age-inputs" role="group" aria-labelledby="age-label">
                <label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={30}
                    value={Number.isNaN(form.ageYears) ? '' : form.ageYears}
                    onChange={(e) => (
                      setAgeTouched(true),
                      set('ageYears', e.target.value === '' ? NaN : Number(e.target.value))
                    )}
                    aria-invalid={Boolean(errors.estimatedBirth)}
                  />
                  <span>yıl</span>
                </label>
                <label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={11}
                    value={Number.isNaN(form.ageMonths) ? '' : form.ageMonths}
                    onChange={(e) => (
                      setAgeTouched(true),
                      set('ageMonths', e.target.value === '' ? NaN : Number(e.target.value))
                    )}
                    aria-invalid={Boolean(errors.estimatedBirth)}
                  />
                  <span>ay</span>
                </label>
              </div>
              {errors.estimatedBirth && <p className="field-error">{errors.estimatedBirth}</p>}
            </div>
            <TextField
              label="Geliş tarihi"
              type="date"
              max={today()}
              value={form.intakeDate}
              onChange={(e) => set('intakeDate', e.target.value)}
              error={errors.intakeDate}
            />
            <TextField
              label="Bulunduğu alan"
              value={form.location}
              onChange={(e) => set('location', e.target.value)}
              placeholder="ör. B bölümü, revir"
              maxLength={40}
            />
            <TextField
              label="Mikroçip numarası"
              value={form.microchip}
              onChange={(e) => set('microchip', e.target.value)}
              error={errors.microchip}
              inputMode="numeric"
              hint="Yoksa boş bırakın. 15 hane."
              maxLength={19}
            />
            <SelectField
              label="Kısırlaştırma"
              options={options(YESNO)}
              value={form.sterilized}
              onValue={(v) => set('sterilized', v)}
            />
          </div>
        </fieldset>

        <fieldset>
          <legend>Durum</legend>
          <div className="grid-2">
            <SelectField
              label="Sağlık durumu"
              options={options(HEALTH)}
              value={form.healthStatus}
              onValue={(v) => set('healthStatus', v)}
            />
            {!animal && (
              <SelectField
                label="Sahiplendirme durumu"
                options={options(INITIAL_ADOPTION)}
                value={form.adoptionStatus}
                onValue={(v) => set('adoptionStatus', v)}
              />
            )}
          </div>
          {animal && (
            <p className="field-hint">
              Sahiplendirme durumu, not eklenebilmesi için kayıt sayfasından değiştirilir.
            </p>
          )}
          <TextArea
            label="Bakım notları"
            value={form.notes}
            onChange={(e) => set('notes', e.target.value)}
            error={errors.notes}
            hint="Davranış, beslenme, dikkat edilmesi gerekenler. Teşhis ya da tedavi kararı yerine hekimin talimatına atıf yapın."
            maxLength={2000}
          />
        </fieldset>

        <fieldset>
          <legend>Görsel</legend>
          <div className="art-editor">
            <div className="art-preview">
              {form.photo ? (
                <img src={form.photo} alt="Seçilen fotoğraf" />
              ) : (
                <ArtSvg art={form.art} species={form.species} title="Çizim önizlemesi" />
              )}
            </div>
            <div className="art-controls">
              {form.photo ? (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => set('photo', undefined)}
                >
                  <Trash2 size={16} aria-hidden />
                  Fotoğrafı kaldır, çizimi kullan
                </button>
              ) : (
                <>
                  <div className="field">
                    <span className="label" id="coat-label">
                      Tüy rengi
                    </span>
                    <div className="swatches" role="radiogroup" aria-labelledby="coat-label">
                      {(Object.keys(COATS) as CoatKey[]).map((k) => (
                        <button
                          type="button"
                          key={k}
                          role="radio"
                          aria-checked={coatKey === k}
                          aria-label={COATS[k].label}
                          title={COATS[k].label}
                          className="swatch"
                          style={{ background: COATS[k].coat }}
                          onClick={() =>
                            setArt({
                              coat: COATS[k].coat,
                              accent: COATS[k].accent,
                              muzzle: COATS[k].muzzle,
                            })
                          }
                        />
                      ))}
                    </div>
                  </div>
                  <div className="grid-2">
                    {form.species === 'dog' && (
                      <SelectField
                        label="Kulaklar"
                        options={options(EARS)}
                        value={form.art.ears}
                        onValue={(v) => setArt({ ears: v })}
                      />
                    )}
                    <SelectField
                      label="Belirgin işaret"
                      options={options(MARKINGS).filter(
                        (o) => form.species === 'dog' || o.value !== 'forehead',
                      )}
                      value={form.art.marking}
                      onValue={(v) => setArt({ marking: v })}
                    />
                  </div>
                </>
              )}
              <label className="btn btn-secondary file-btn">
                <ImagePlus size={16} aria-hidden />
                {form.photo ? 'Başka fotoğraf seç' : 'Fotoğraf ekle'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => onPhoto(e.target.files?.[0])}
                  disabled={busy}
                />
              </label>
              <p className="field-hint">Fotoğraf bu cihazda küçültülerek saklanır.</p>
              {photoErr && <p className="field-error">{photoErr}</p>}
            </div>
          </div>
        </fieldset>

        <fieldset>
          <EnteredByField value={by} onChange={setBy} error={errors.enteredBy} />
        </fieldset>

        <div className="form-actions">
          <Link className="btn btn-ghost" to={animal ? `/hayvanlar/${animal.id}` : '/hayvanlar'}>
            Vazgeç
          </Link>
          <button className="btn btn-primary" type="submit" disabled={busy}>
            {animal ? 'Değişiklikleri kaydet' : 'Kaydı oluştur'}
          </button>
        </div>
      </form>
    </div>
  );
}

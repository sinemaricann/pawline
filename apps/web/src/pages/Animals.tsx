import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Download, Plus, Search } from 'lucide-react';
import { useData } from '../data/DataContext';
import { ageText, formatShort } from '@bakim-defteri/domain/dates';
import { ADOPTION, HEALTH, SPECIES, options } from '@bakim-defteri/domain/labels';
import { isInShelter } from '@bakim-defteri/domain/ops';
import type { AdoptionStatus, Animal, HealthStatus, Species } from '@bakim-defteri/domain/types';
import { AnimalPortrait } from '../components/AnimalArt';
import { AdoptionBadge, Empty, HealthBadge, PageHeader } from '../components/ui';
import { exportAnimals } from '../lib/exports';

type Scope = 'barinakta' | 'sahiplendirildi' | 'kapali' | 'tumu';
const SCOPES: Record<Scope, string> = {
  barinakta: 'Barınakta',
  sahiplendirildi: 'Sahiplendirilen',
  kapali: 'Kapalı kayıtlar',
  tumu: 'Tümü',
};

function inScope(a: Animal, s: Scope) {
  if (s === 'tumu') return true;
  if (s === 'kapali') return Boolean(a.closed);
  if (s === 'sahiplendirildi') return !a.closed && a.adoptionStatus === 'sahiplendirildi';
  return isInShelter(a);
}

const norm = (s: string) => s.toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu, '');

export function Animals() {
  const { data } = useData();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const scope = (params.get('kapsam') as Scope) || 'barinakta';
  const species = (params.get('tur') as Species | null) ?? '';
  const health = (params.get('saglik') as HealthStatus | null) ?? '';
  const adoption = (params.get('sahiplendirme') as AdoptionStatus | null) ?? '';

  function set(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  const list = useMemo(() => {
    const nq = norm(q.trim());
    return data.animals
      .filter((a) => inScope(a, scope))
      .filter((a) => !species || a.species === species)
      .filter((a) => !health || a.healthStatus === health)
      .filter((a) => !adoption || a.adoptionStatus === adoption)
      .filter(
        (a) => !nq || [a.name, a.code, a.microchip, a.location].some((f) => norm(f).includes(nq)),
      )
      .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  }, [data.animals, q, scope, species, health, adoption]);

  const filtersActive = Boolean(q || species || health || adoption || scope !== 'barinakta');

  return (
    <div className="page">
      <PageHeader
        title="Hayvanlar"
        sub={`${list.length} kayıt gösteriliyor`}
        actions={
          <>
            <button
              className="btn btn-ghost"
              onClick={() => exportAnimals(data, list)}
              disabled={list.length === 0}
            >
              <Download size={16} aria-hidden />
              CSV
            </button>
            <Link className="btn btn-primary" to="/hayvanlar/yeni">
              <Plus size={16} aria-hidden />
              Yeni kayıt
            </Link>
          </>
        }
      />

      <div className="filters" role="search">
        <div className="search">
          <Search size={18} aria-hidden />
          <label className="sr-only" htmlFor="q">
            Ara
          </label>
          <input
            id="q"
            type="search"
            placeholder="İsim, kayıt no, mikroçip ya da alan"
            value={q}
            onChange={(e) => set('q', e.target.value)}
          />
        </div>
        <div className="seg" role="radiogroup" aria-label="Kapsam">
          {(Object.keys(SCOPES) as Scope[]).map((s) => (
            <button
              key={s}
              role="radio"
              aria-checked={scope === s}
              className={scope === s ? 'is-on' : ''}
              onClick={() => set('kapsam', s === 'barinakta' ? '' : s)}
            >
              {SCOPES[s]}
            </button>
          ))}
        </div>
        <div className="filter-selects">
          <label>
            <span className="sr-only">Tür</span>
            <select value={species} onChange={(e) => set('tur', e.target.value)}>
              <option value="">Tüm türler</option>
              {options(SPECIES).map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Sağlık durumu</span>
            <select value={health} onChange={(e) => set('saglik', e.target.value)}>
              <option value="">Tüm sağlık durumları</option>
              {options(HEALTH).map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Sahiplendirme durumu</span>
            <select value={adoption} onChange={(e) => set('sahiplendirme', e.target.value)}>
              <option value="">Tüm sahiplendirme durumları</option>
              {options(ADOPTION).map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          {filtersActive && (
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setParams(new URLSearchParams(), { replace: true })}
            >
              Filtreleri temizle
            </button>
          )}
        </div>
      </div>

      {list.length === 0 ? (
        <Empty
          title={
            data.animals.length === 0 ? 'Henüz hayvan kaydı yok' : 'Bu filtrelere uyan kayıt yok'
          }
        >
          {data.animals.length === 0 ? (
            <Link to="/hayvanlar/yeni">İlk kaydı oluşturun</Link>
          ) : (
            'Aramayı değiştirmeyi ya da filtreleri temizlemeyi deneyin.'
          )}
        </Empty>
      ) : (
        <ul className="animal-grid">
          {list.map((a) => (
            <li key={a.id}>
              <Link
                to={`/hayvanlar/${a.id}`}
                className={`animal-card ${a.closed ? 'is-closed' : ''}`}
              >
                <AnimalPortrait animal={a} />
                <div className="animal-card-body">
                  <div className="animal-card-top">
                    <h2>{a.name}</h2>
                    <span className="code">{a.code}</span>
                  </div>
                  <p className="muted small">
                    {SPECIES[a.species]} · {ageText(a.estimatedBirth)} · {formatShort(a.intakeDate)}{' '}
                    geldi
                  </p>
                  <div className="badges">
                    {a.closed ? (
                      <span className="badge tone-neutral">Kayıt kapalı</span>
                    ) : (
                      <>
                        <HealthBadge s={a.healthStatus} />
                        <AdoptionBadge s={a.adoptionStatus} />
                      </>
                    )}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

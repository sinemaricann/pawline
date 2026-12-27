import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ChevronLeft,
  Download,
  Pencil,
  Plus,
} from 'lucide-react';
import { useData } from '../data/DataContext';
import { formatShort, today } from '@bakim-defteri/domain/dates';
import { MOVEMENT, STOCK_CATEGORY, STOCK_UNIT, options } from '@bakim-defteri/domain/labels';
import {
  addMovement,
  addStockItem,
  formatQty,
  stockQuantity,
  updateStockItem,
  type StockItemInput,
} from '@bakim-defteri/domain/ops';
import type { MovementType, StockCategory, StockItem } from '@bakim-defteri/domain/types';
import {
  Empty,
  EnteredByField,
  Field,
  FormError,
  PageHeader,
  Section,
  SelectField,
  TextField,
  useEnteredBy,
  useFormErrors,
} from '../components/ui';
import { exportMovements, exportStock } from '../lib/exports';
import { NotFound } from './NotFound';

function Level({ qty, item }: { qty: number; item: StockItem }) {
  const critical = qty <= item.minLevel;
  const ratio = item.minLevel > 0 ? Math.min(1, qty / (item.minLevel * 3)) : 1;
  return (
    <span className={`level ${critical ? 'is-critical' : ''}`} aria-hidden>
      <span style={{ width: `${Math.max(ratio * 100, qty > 0 ? 4 : 0)}%` }} />
    </span>
  );
}

export function StockList() {
  const { data } = useData();
  const [cat, setCat] = useState<StockCategory | ''>('');
  const rows = data.stockItems
    .filter((i) => !cat || i.category === cat)
    .map((item) => ({ item, qty: stockQuantity(data, item.id) }))
    .sort(
      (a, b) =>
        Number(b.qty <= b.item.minLevel) - Number(a.qty <= a.item.minLevel) ||
        a.item.name.localeCompare(b.item.name, 'tr'),
    );

  return (
    <div className="page">
      <PageHeader
        title="Mama ve malzeme"
        sub="Miktarlar giriş ve çıkış hareketlerinden hesaplanır."
        actions={
          <>
            <Link className="btn btn-secondary" to="/stok/hareket">
              Giriş / çıkış
            </Link>
            <Link className="btn btn-primary" to="/stok/yeni">
              <Plus size={16} aria-hidden />
              Yeni ürün
            </Link>
          </>
        }
      />
      <div className="filters">
        <div className="seg" role="radiogroup" aria-label="Kategori">
          <button
            role="radio"
            aria-checked={cat === ''}
            className={cat === '' ? 'is-on' : ''}
            onClick={() => setCat('')}
          >
            Tümü
          </button>
          {options(STOCK_CATEGORY).map((o) => (
            <button
              key={o.value}
              role="radio"
              aria-checked={cat === o.value}
              className={cat === o.value ? 'is-on' : ''}
              onClick={() => setCat(o.value)}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <Empty title="Bu kategoride ürün yok">
          <Link to="/stok/yeni">Yeni ürün ekleyin</Link>
        </Empty>
      ) : (
        <ul className="stock-list">
          {rows.map(({ item, qty }) => {
            const critical = qty <= item.minLevel;
            return (
              <li key={item.id}>
                <Link to={`/stok/${item.id}`} className="stock-row">
                  <div className="stock-name">
                    <span>{item.name}</span>
                    <span className="muted small">{STOCK_CATEGORY[item.category]}</span>
                  </div>
                  <div className="stock-qty num">
                    <span className={critical ? 'text-clay strong' : 'strong'}>
                      {formatQty(qty)} {STOCK_UNIT[item.unit]}
                    </span>
                    <span className="muted small">
                      en az {formatQty(item.minLevel)}
                      {critical && <span className="text-clay"> · kritik</span>}
                    </span>
                  </div>
                  <Level qty={qty} item={item} />
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <div className="export-row">
        <button
          className="btn btn-ghost"
          onClick={() => exportStock(data)}
          disabled={data.stockItems.length === 0}
        >
          <Download size={16} aria-hidden />
          Stok durumu (CSV)
        </button>
        <button
          className="btn btn-ghost"
          onClick={() => exportMovements(data)}
          disabled={data.movements.length === 0}
        >
          <Download size={16} aria-hidden />
          Tüm hareketler (CSV)
        </button>
      </div>
    </div>
  );
}

function MovementForm({
  fixedItemId,
  onSaved,
}: {
  fixedItemId?: string;
  onSaved?: (itemId: string) => void;
}) {
  const { data, apply } = useData();
  const [params] = useSearchParams();
  const items = [...data.stockItems].sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  const [itemId, setItemId] = useState(fixedItemId ?? params.get('urun') ?? '');
  const [type, setType] = useState<MovementType>('giris');
  const [qty, setQty] = useState('');
  const [date, setDate] = useState(today());
  const [note, setNote] = useState('');
  const { by, setBy, remember } = useEnteredBy();
  const { errors, formError, run } = useFormErrors();
  const item = data.stockItems.find((i) => i.id === itemId);
  const current = item ? stockQuantity(data, item.id) : 0;

  function submit(e: FormEvent) {
    e.preventDefault();
    const n = Number(qty.replace(',', '.'));
    run(() => {
      const ok = apply(
        (d) => addMovement(d, itemId, type, qty.trim() === '' ? NaN : n, date, note, by),
        item
          ? `${MOVEMENT[type]} kaydedildi: ${formatQty(n)} ${STOCK_UNIT[item.unit]} ${item.name}.`
          : undefined,
        { undoable: true },
      );
      if (ok) {
        remember();
        setQty('');
        setNote('');
        onSaved?.(itemId);
      }
      return ok;
    });
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <FormError message={formError} />
      <div className="seg seg-full" role="radiogroup" aria-label="Hareket türü">
        <button
          type="button"
          role="radio"
          aria-checked={type === 'giris'}
          className={type === 'giris' ? 'is-on' : ''}
          onClick={() => setType('giris')}
        >
          <ArrowDownToLine size={16} aria-hidden />
          Giriş
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={type === 'cikis'}
          className={type === 'cikis' ? 'is-on' : ''}
          onClick={() => setType('cikis')}
        >
          <ArrowUpFromLine size={16} aria-hidden />
          Çıkış
        </button>
      </div>
      {!fixedItemId && (
        <Field label="Ürün" error={errors.itemId}>
          {(id, d) => (
            <select
              id={id}
              value={itemId}
              onChange={(e) => setItemId(e.target.value)}
              aria-invalid={Boolean(errors.itemId)}
              aria-describedby={d}
            >
              <option value="">Seçin…</option>
              {items.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
            </select>
          )}
        </Field>
      )}
      <div className="grid-2">
        <TextField
          label={`Miktar${item ? ` (${STOCK_UNIT[item.unit]})` : ''}`}
          inputMode="decimal"
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          error={errors.quantity}
          hint={item ? `Mevcut: ${formatQty(current)} ${STOCK_UNIT[item.unit]}` : undefined}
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
        label="Açıklama (isteğe bağlı)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder={type === 'giris' ? 'ör. Bağış teslimatı' : 'ör. Haftalık kullanım'}
        maxLength={120}
      />
      <EnteredByField value={by} onChange={setBy} error={errors.enteredBy} />
      <div className="form-actions">
        <button className="btn btn-primary" type="submit">
          {MOVEMENT[type]} kaydet
        </button>
      </div>
    </form>
  );
}

export function MovementPage() {
  const { data } = useData();
  const navigate = useNavigate();
  if (data.stockItems.length === 0) {
    return (
      <div className="page narrow">
        <PageHeader title="Stok girişi / çıkışı" />
        <Empty title="Henüz ürün yok">
          <Link to="/stok/yeni">Önce bir ürün ekleyin</Link>
        </Empty>
      </div>
    );
  }
  return (
    <div className="page narrow">
      <Link className="back" to="/stok">
        <ChevronLeft size={16} aria-hidden />
        Stok
      </Link>
      <PageHeader title="Stok girişi / çıkışı" sub="Mevcut miktardan fazla çıkış yapılamaz." />
      <MovementForm onSaved={(id) => navigate(`/stok/${id}`)} />
    </div>
  );
}

export function StockItemPage() {
  const { id } = useParams();
  const { data } = useData();
  const item = data.stockItems.find((i) => i.id === id);
  if (!item) return <NotFound what="Ürün" />;
  const qty = stockQuantity(data, item.id);
  const critical = qty <= item.minLevel;
  const moves = data.movements
    .filter((m) => m.itemId === item.id)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="page">
      <Link className="back" to="/stok">
        <ChevronLeft size={16} aria-hidden />
        Stok
      </Link>
      <PageHeader
        title={item.name}
        sub={STOCK_CATEGORY[item.category]}
        actions={
          <Link className="btn btn-ghost" to={`/stok/${item.id}/duzenle`}>
            <Pencil size={16} aria-hidden />
            Düzenle
          </Link>
        }
      />
      <div className="detail-grid">
        <div>
          <div className={`qty-box ${critical ? 'is-critical' : ''}`}>
            <p className="qty-label">Mevcut miktar</p>
            <p className="qty-value num">
              {formatQty(qty)} <span>{STOCK_UNIT[item.unit]}</span>
            </p>
            <p className="muted small">
              Minimum seviye {formatQty(item.minLevel)} {STOCK_UNIT[item.unit]}
              {critical && <strong className="text-clay"> · minimum seviyede ya da altında</strong>}
            </p>
            <Level qty={qty} item={item} />
          </div>
          <Section title="Hareket ekle" id="s-hareket">
            <MovementForm fixedItemId={item.id} />
          </Section>
        </div>
        <Section
          title="Hareket geçmişi"
          id="s-gecmis"
          aside={
            moves.length > 0 && (
              <button className="btn btn-ghost btn-sm" onClick={() => exportMovements(data, moves)}>
                <Download size={14} aria-hidden />
                CSV
              </button>
            )
          }
        >
          {moves.length === 0 ? (
            <Empty title="Henüz hareket yok" />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">Tarih</th>
                    <th scope="col">Hareket</th>
                    <th scope="col" className="r">
                      Miktar
                    </th>
                    <th scope="col">Açıklama</th>
                  </tr>
                </thead>
                <tbody>
                  {moves.map((m) => (
                    <tr key={m.id}>
                      <td className="nowrap">{formatShort(m.date)}</td>
                      <td>{MOVEMENT[m.type]}</td>
                      <td
                        className={`r num nowrap ${m.type === 'cikis' ? 'text-clay' : 'text-green'}`}
                      >
                        {m.type === 'giris' ? '+' : '−'}
                        {formatQty(m.quantity)} {STOCK_UNIT[item.unit]}
                      </td>
                      <td>
                        {m.note || '—'}
                        <span className="cell-note">{m.enteredBy}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
      </div>
    </div>
  );
}

export function StockItemFormPage() {
  const { id } = useParams();
  const { data } = useData();
  if (!id) return <StockItemForm />;
  const item = data.stockItems.find((i) => i.id === id);
  if (!item) return <NotFound what="Ürün" />;
  return <StockItemForm item={item} />;
}

function StockItemForm({ item }: { item?: StockItem }) {
  const { data, apply } = useData();
  const navigate = useNavigate();
  const [form, setForm] = useState<StockItemInput>(
    item
      ? { name: item.name, category: item.category, unit: item.unit, minLevel: item.minLevel }
      : { name: '', category: 'mama', unit: 'kg', minLevel: 0 },
  );
  const [minText, setMinText] = useState(item ? String(item.minLevel).replace('.', ',') : '');
  const [initial, setInitial] = useState('');
  const { by, setBy, remember } = useEnteredBy();
  const { errors, formError, run } = useFormErrors();
  const hasMoves = item ? data.movements.some((m) => m.itemId === item.id) : false;

  function submit(e: FormEvent) {
    e.preventDefault();
    const input = {
      ...form,
      minLevel: minText.trim() === '' ? NaN : Number(minText.replace(',', '.')),
    };
    const init = initial.trim() === '' ? 0 : Number(initial.replace(',', '.'));
    run(() => {
      if (item) {
        const ok = apply((d) => updateStockItem(d, item.id, input, by), 'Ürün güncellendi.');
        if (ok) {
          remember();
          navigate(`/stok/${item.id}`);
        }
        return ok;
      }
      let newId = '';
      const ok = apply((d) => {
        const r = addStockItem(d, input, init, by);
        newId = r.id;
        return r.data;
      }, 'Ürün eklendi.');
      if (ok) {
        remember();
        navigate(`/stok/${newId}`);
      }
      return ok;
    });
  }

  return (
    <div className="page narrow">
      <PageHeader title={item ? `${item.name} — düzenle` : 'Yeni stok ürünü'} />
      <form className="form" onSubmit={submit} noValidate>
        <FormError message={formError} />
        <fieldset>
          <TextField
            label="Ürün adı"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            error={errors.name}
            maxLength={60}
          />
          <div className="grid-2">
            <SelectField
              label="Kategori"
              options={options(STOCK_CATEGORY)}
              value={form.category}
              onValue={(v) => setForm({ ...form, category: v })}
            />
            <SelectField
              label="Ölçü birimi"
              options={options(STOCK_UNIT)}
              value={form.unit}
              onValue={(v) => setForm({ ...form, unit: v })}
              error={errors.unit}
              disabled={hasMoves}
              hint={hasMoves ? 'Hareket kaydı olduğu için birim değiştirilemez.' : undefined}
            />
            <TextField
              label="Minimum stok seviyesi"
              inputMode="decimal"
              value={minText}
              onChange={(e) => setMinText(e.target.value)}
              error={errors.minLevel}
              hint="Bu seviyeye inince “Bugün” ekranında kritik olarak görünür."
            />
            {!item && (
              <TextField
                label="Başlangıç miktarı (isteğe bağlı)"
                inputMode="decimal"
                value={initial}
                onChange={(e) => setInitial(e.target.value)}
                error={errors.initialQty}
                hint="Giriş hareketi olarak kaydedilir."
              />
            )}
          </div>
          <EnteredByField value={by} onChange={setBy} error={errors.enteredBy} />
        </fieldset>
        <div className="form-actions">
          <Link className="btn btn-ghost" to={item ? `/stok/${item.id}` : '/stok'}>
            Vazgeç
          </Link>
          <button className="btn btn-primary" type="submit">
            {item ? 'Kaydet' : 'Ürünü ekle'}
          </button>
        </div>
      </form>
    </div>
  );
}

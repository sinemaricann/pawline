import {
  useId,
  useState,
  type ReactNode,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { ADOPTION, HEALTH } from '@bakim-defteri/domain/labels';
import type { AdoptionStatus, HealthStatus } from '@bakim-defteri/domain/types';
import { ValidationError } from '@bakim-defteri/domain/ops';
import { rememberedName } from '../data/storage';

export function PageHeader({
  title,
  sub,
  actions,
}: {
  title: string;
  sub?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        {sub && <p className="page-sub">{sub}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
}

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
  children: (id: string, describedBy: string | undefined) => ReactNode;
  className?: string;
}

export function Field({ label, error, hint, children, className }: FieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errId = error ? `${id}-err` : undefined;
  const describedBy = [hintId, errId].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`field ${error ? 'has-error' : ''} ${className ?? ''}`}>
      <label htmlFor={id}>{label}</label>
      {children(id, describedBy)}
      {hint && !error && (
        <p className="field-hint" id={hintId}>
          {hint}
        </p>
      )}
      {error && (
        <p className="field-error" id={errId} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

type Opt<V extends string> = { value: V; label: string };

export function TextField(
  props: {
    label: string;
    error?: string;
    hint?: string;
    className?: string;
  } & InputHTMLAttributes<HTMLInputElement>,
) {
  const { label, error, hint, className, ...rest } = props;
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {(id, d) => <input id={id} aria-invalid={Boolean(error)} aria-describedby={d} {...rest} />}
    </Field>
  );
}

export function TextArea(
  props: {
    label: string;
    error?: string;
    hint?: string;
    className?: string;
  } & TextareaHTMLAttributes<HTMLTextAreaElement>,
) {
  const { label, error, hint, className, ...rest } = props;
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {(id, d) => (
        <textarea id={id} aria-invalid={Boolean(error)} aria-describedby={d} rows={4} {...rest} />
      )}
    </Field>
  );
}

export function SelectField<V extends string>(
  props: {
    label: string;
    error?: string;
    hint?: string;
    options: Opt<V>[];
    value: V;
    onValue: (v: V) => void;
    className?: string;
  } & Omit<SelectHTMLAttributes<HTMLSelectElement>, 'value' | 'onChange'>,
) {
  const { label, error, hint, options, value, onValue, className, ...rest } = props;
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {(id, d) => (
        <select
          id={id}
          value={value}
          onChange={(e) => onValue(e.target.value as V)}
          aria-invalid={Boolean(error)}
          aria-describedby={d}
          {...rest}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

/** "Kaydı giren" alanı: hesap sistemi yok, bu cihazda son yazılan adı hatırlar. */
export function useEnteredBy() {
  const [by, setBy] = useState(rememberedName.get);
  return { by, setBy, remember: () => rememberedName.set(by) };
}

export function EnteredByField({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  return (
    <TextField
      label="Kaydı giren"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      error={error}
      hint="Hesap sistemi yok; bu cihazda son yazılan ad hatırlanır."
      autoComplete="name"
      maxLength={40}
    />
  );
}

/** Form gönderiminde ValidationError'ı alan hatalarına çevirir. */
export function useFormErrors() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  function run(fn: () => boolean | void): boolean {
    try {
      const ok = fn();
      setErrors({});
      setFormError('');
      return ok !== false;
    } catch (e) {
      if (e instanceof ValidationError) {
        setErrors(e.fields);
        setFormError(e.message);
        requestAnimationFrame(() => {
          const el = document.querySelector<HTMLElement>('[aria-invalid="true"]');
          el?.focus();
        });
        return false;
      }
      throw e;
    }
  }
  return { errors, formError, run, clear: () => (setErrors({}), setFormError('')) };
}

export function FormError({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p className="form-error" role="alert">
      {message}
    </p>
  );
}

const HEALTH_TONE: Record<HealthStatus, string> = {
  saglikli: 'tone-green',
  gozlemde: 'tone-ochre',
  tedavide: 'tone-clay',
  kronik: 'tone-slate',
};
const ADOPTION_TONE: Record<AdoptionStatus, string> = {
  'hazir-degil': 'tone-neutral',
  hazir: 'tone-green',
  degerlendirme: 'tone-ochre',
  sahiplendirildi: 'tone-ink',
};

export const HealthBadge = ({ s }: { s: HealthStatus }) => (
  <span className={`badge ${HEALTH_TONE[s]}`}>{HEALTH[s]}</span>
);
export const AdoptionBadge = ({ s }: { s: AdoptionStatus }) => (
  <span className={`badge ${ADOPTION_TONE[s]}`}>{ADOPTION[s]}</span>
);

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <p className="empty-title">{title}</p>
      {children && <div className="empty-body">{children}</div>}
    </div>
  );
}

export function Section({
  title,
  aside,
  children,
  id,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section className="section" aria-labelledby={id}>
      <div className="section-head">
        <h2 id={id}>{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

import { useState, type FormEvent } from 'react'
import { CheckIcon, EditIcon, PlusIcon } from '../components/ui/Icons'
import { Modal } from '../components/ui/Modal'
import { PageHeader } from '../components/ui/PageHeader'
import { QueryBoundary } from '../components/ui/QueryBoundary'
import { Badge } from '../components/ui/StatusBadge'
import { cardClass, dangerButtonClass, inputClass, primaryButtonClass, secondaryButtonClass } from '../components/ui/styles'
import { errorMessage } from '../lib/api'
import { formatMoney } from '../lib/format'
import { useDeletePlan, usePlans, useSavePlan } from '../lib/queries'
import type { Plan, PlanInput } from '../lib/types'

const EMPTY_PLAN: PlanInput = {
  codigo: '',
  nombre: '',
  descripcion: '',
  precio_mensual: '',
  descuento_anual: 20,
  caracteristicas: [],
  activo: true,
  destacado: false,
  orden: 0,
}

/** Código a partir del nombre: "Plan Básico" → "plan-basico". */
function slugify(value: string) {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 20)
}

function PlanModal({ plan, onClose }: { plan: Plan | null; onClose: () => void }) {
  const save = useSavePlan()
  const remove = useDeletePlan()
  const [values, setValues] = useState<PlanInput>(plan ?? EMPTY_PLAN)
  const [features, setFeatures] = useState((plan?.caracteristicas ?? []).join('\n'))
  const set = (patch: Partial<PlanInput>) => setValues((current) => ({ ...current, ...patch }))

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const caracteristicas = features
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
    save.mutate({ codigo: values.codigo, values: { ...values, caracteristicas }, isNew: plan === null }, { onSuccess: onClose })
  }

  const error = save.error ?? remove.error

  return (
    <Modal
      title={plan ? `Editar ${plan.nombre}` : 'Nuevo plan'}
      subtitle="Los precios nuevos aplican a las próximas suscripciones y a los cambios de plan."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-slate-700">
            Nombre
            <input
              required
              maxLength={80}
              value={values.nombre}
              onChange={(event) =>
                set({ nombre: event.target.value, ...(plan ? {} : { codigo: slugify(event.target.value) }) })
              }
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Código
            <input
              required
              disabled={plan !== null}
              pattern="[a-z0-9\-]+"
              title="Minúsculas, números y guiones"
              maxLength={20}
              value={values.codigo}
              onChange={(event) => set({ codigo: event.target.value })}
              className={`${inputClass} disabled:bg-slate-50 disabled:text-slate-500`}
            />
          </label>
        </div>
        <label className="block text-sm font-medium text-slate-700">
          Descripción
          <input
            maxLength={255}
            value={values.descripcion}
            onChange={(event) => set({ descripcion: event.target.value })}
            className={inputClass}
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block text-sm font-medium text-slate-700">
            Precio mensual (S/)
            <input
              required
              type="number"
              min="1"
              step="0.01"
              value={values.precio_mensual}
              onChange={(event) => set({ precio_mensual: event.target.value })}
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Descuento anual (%)
            <input
              required
              type="number"
              min="0"
              max="90"
              value={values.descuento_anual}
              onChange={(event) => set({ descuento_anual: Number(event.target.value) })}
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Orden
            <input
              type="number"
              min="0"
              value={values.orden}
              onChange={(event) => set({ orden: Number(event.target.value) })}
              className={inputClass}
            />
          </label>
        </div>
        <label className="block text-sm font-medium text-slate-700">
          Características <span className="font-normal text-slate-400">(una por línea)</span>
          <textarea rows={4} value={features} onChange={(event) => setFeatures(event.target.value)} className={inputClass} />
        </label>
        <div className="flex flex-wrap gap-5 text-sm font-medium text-slate-700">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={values.activo}
              onChange={(event) => set({ activo: event.target.checked })}
              className="size-4 accent-brand"
            />
            Disponible para vender
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={values.destacado}
              onChange={(event) => set({ destacado: event.target.checked })}
              className="size-4 accent-brand"
            />
            Destacado
          </label>
        </div>

        {error && (
          <p role="alert" className="text-sm font-medium text-brand-dark">
            {errorMessage(error)}
          </p>
        )}

        <div className="flex items-center justify-between gap-3 pt-2">
          {plan ? (
            <button
              type="button"
              className={dangerButtonClass}
              disabled={remove.isPending}
              onClick={() =>
                window.confirm(`¿Eliminar el plan "${plan.nombre}"?`) && remove.mutate(plan.codigo, { onSuccess: onClose })
              }
            >
              Eliminar
            </button>
          ) : (
            <span />
          )}
          <button type="submit" disabled={save.isPending} className={primaryButtonClass}>
            {save.isPending ? 'Guardando…' : 'Guardar plan'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function PlanCard({ plan, onEdit }: { plan: Plan; onEdit: () => void }) {
  const save = useSavePlan()

  return (
    <article className={`flex flex-col p-6 ${cardClass} ${plan.activo ? '' : 'opacity-70'}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{plan.nombre}</h2>
          <p className="mt-0.5 font-mono text-xs text-slate-400">{plan.codigo}</p>
        </div>
        <div className="flex flex-wrap justify-end gap-1.5">
          {plan.destacado && <Badge tone="red">Destacado</Badge>}
          <Badge tone={plan.activo ? 'green' : 'gray'}>{plan.activo ? 'Activo' : 'Inactivo'}</Badge>
        </div>
      </div>

      <p className="mt-5 font-heading text-3xl font-extrabold tracking-tight text-slate-900">
        {formatMoney(plan.precio_mensual)}
        <span className="ml-1 font-sans text-sm font-normal text-slate-500">/ mes</span>
      </p>
      <p className="mt-1 text-xs text-slate-500">
        Anual: {formatMoney(plan.precio_anual)} ({plan.descuento_anual}% menos)
      </p>
      {plan.descripcion && <p className="mt-4 text-sm text-slate-600">{plan.descripcion}</p>}

      <ul className="mt-4 flex-1 space-y-2 text-sm text-slate-600">
        {plan.caracteristicas.map((feature) => (
          <li key={feature} className="flex gap-2">
            <CheckIcon className="mt-0.5 size-4 shrink-0 text-brand" />
            {feature}
          </li>
        ))}
      </ul>

      <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <span className="text-sm text-slate-500">
          <span className="font-bold text-slate-900">{plan.suscriptores}</span> clientes activos
        </span>
        <span className="flex gap-2">
          <button
            type="button"
            disabled={save.isPending}
            onClick={() => save.mutate({ codigo: plan.codigo, values: { activo: !plan.activo }, isNew: false })}
            className={`${secondaryButtonClass} px-3 py-2`}
          >
            {plan.activo ? 'Desactivar' : 'Activar'}
          </button>
          <button
            type="button"
            onClick={onEdit}
            className={`${secondaryButtonClass} px-3 py-2`}
            aria-label={`Editar ${plan.nombre}`}
          >
            <EditIcon />
          </button>
        </span>
      </div>
    </article>
  )
}

export function PlansPage() {
  const plans = usePlans()
  // undefined: sin modal; null: plan nuevo.
  const [editing, setEditing] = useState<Plan | null | undefined>(undefined)

  return (
    <>
      <PageHeader
        eyebrow="Planes"
        title="Planes"
        subtitle="Precios y características que ven los clientes."
        actions={
          <button type="button" className={primaryButtonClass} onClick={() => setEditing(null)}>
            <PlusIcon /> Nuevo plan
          </button>
        }
      />
      <QueryBoundary query={plans}>
        {(data) => (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {data.map((plan) => (
              <PlanCard key={plan.codigo} plan={plan} onEdit={() => setEditing(plan)} />
            ))}
          </div>
        )}
      </QueryBoundary>
      {editing !== undefined && <PlanModal plan={editing} onClose={() => setEditing(undefined)} />}
    </>
  )
}

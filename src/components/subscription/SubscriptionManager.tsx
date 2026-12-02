import { useState } from 'react'
import type { UseMutationResult } from '@tanstack/react-query'
import { errorMessage } from '../../lib/api'
import { formatDate, formatMoney } from '../../lib/format'
import { usePlans, type SubscriptionAction } from '../../lib/queries'
import type { BillingCycle, PlanId } from '../../lib/types'
import { CheckIcon } from '../ui/Icons'
import { dangerButtonClass, primaryButtonClass, secondaryButtonClass } from '../ui/styles'

type SubscriptionManagerProps = {
  currentPlan: PlanId
  currentCycle: BillingCycle
  /** Fecha hasta la que el cliente conserva el servicio si cancela. */
  periodEnd: string | null
  cancelScheduled: boolean
  /** Sin suscripción de Stripe no hay nada que cambiar en el cobro. */
  hasSubscription: boolean
  mutation: UseMutationResult<unknown, Error, SubscriptionAction>
  /** Solo el superusuario puede cortar el acceso en el acto. */
  allowImmediateCancel?: boolean
}

export function SubscriptionManager({
  currentPlan,
  currentCycle,
  periodEnd,
  cancelScheduled,
  hasSubscription,
  mutation,
  allowImmediateCancel = false,
}: SubscriptionManagerProps) {
  const plans = usePlans()
  const [planId, setPlanId] = useState(currentPlan)
  const [cycle, setCycle] = useState<BillingCycle>(currentCycle)
  const [done, setDone] = useState<string | null>(null)
  const available = (plans.data ?? []).filter((plan) => plan.activo || plan.codigo === currentPlan)
  const unchanged = planId === currentPlan && cycle === currentCycle

  function run(action: SubscriptionAction, message: string, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return
    setDone(null)
    mutation.mutate(action, { onSuccess: () => setDone(message) })
  }

  if (!hasSubscription) {
    return (
      <p className="rounded-xl bg-canvas px-4 py-3 text-sm text-slate-600">
        Esta cuenta no tiene una suscripción activa en Stripe, así que no hay un cobro que cambiar o cancelar.
      </p>
    )
  }

  return (
    <div className="space-y-5">
      <div className="inline-flex rounded-xl bg-canvas p-1 text-sm font-semibold" role="tablist" aria-label="Ciclo de cobro">
        {(['monthly', 'annual'] as const).map((option) => (
          <button
            key={option}
            type="button"
            role="tab"
            aria-selected={cycle === option}
            onClick={() => setCycle(option)}
            className={`rounded-lg px-4 py-1.5 ${cycle === option ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}
          >
            {option === 'monthly' ? 'Mensual' : 'Anual'}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {available.map((plan) => {
          const selected = plan.codigo === planId
          const current = plan.codigo === currentPlan && cycle === currentCycle
          return (
            <button
              key={plan.codigo}
              type="button"
              onClick={() => setPlanId(plan.codigo)}
              aria-pressed={selected}
              className={`relative rounded-2xl border-2 p-4 text-left transition-colors ${
                selected ? 'border-brand bg-brand-soft/40' : 'border-slate-100 bg-white hover:border-slate-100'
              }`}
            >
              {selected && (
                <span className="absolute top-3 right-3 flex size-5 items-center justify-center rounded-full bg-brand text-white">
                  <CheckIcon className="size-3" />
                </span>
              )}
              <span className="block text-sm font-bold text-slate-900">{plan.nombre}</span>
              <span className="mt-2 block font-heading text-xl font-extrabold text-slate-900">
                {formatMoney(cycle === 'annual' ? plan.precio_anual : plan.precio_mensual)}
              </span>
              <span className="text-xs text-slate-500">{cycle === 'annual' ? 'al año' : 'al mes'}</span>
              {current && <span className="mt-2 block text-xs font-semibold text-brand">Tu plan actual</span>}
            </button>
          )
        })}
      </div>

      <p className="text-xs text-slate-500">
        Si subes de plan, Stripe cobra la diferencia proporcional en el momento. Si bajas, el saldo queda a favor para tu
        próxima factura.
      </p>

      {mutation.isError && (
        <p role="alert" className="text-sm font-medium text-brand-dark">
          {errorMessage(mutation.error)}
        </p>
      )}
      {done && (
        <p role="status" className="text-sm font-medium text-emerald-700">
          {done}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
        <button
          type="button"
          disabled={unchanged || mutation.isPending}
          onClick={() => run({ kind: 'change', plan_id: planId, billing_cycle: cycle }, 'Listo, tu plan se actualizó.')}
          className={primaryButtonClass}
        >
          {mutation.isPending ? 'Procesando…' : 'Cambiar plan'}
        </button>

        {cancelScheduled ? (
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={() => run({ kind: 'resume' }, 'La suscripción seguirá renovándose.')}
            className={secondaryButtonClass}
          >
            Mantener suscripción
          </button>
        ) : (
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={() =>
              run(
                { kind: 'cancel' },
                'Cancelación programada.',
                `¿Cancelar la suscripción? El servicio sigue activo${periodEnd ? ` hasta el ${formatDate(periodEnd)}` : ''} y no se volverá a cobrar.`,
              )
            }
            className={dangerButtonClass}
          >
            Cancelar suscripción
          </button>
        )}

        {allowImmediateCancel && (
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={() =>
              run(
                { kind: 'cancel', inmediato: true },
                'Suscripción cancelada.',
                '¿Cancelar ahora mismo? El restaurante pierde el acceso de inmediato.',
              )
            }
            className={dangerButtonClass}
          >
            Cancelar de inmediato
          </button>
        )}
      </div>

      {cancelScheduled && periodEnd && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          La suscripción terminará el {formatDate(periodEnd)}. Hasta entonces el servicio sigue activo.
        </p>
      )}
    </div>
  )
}

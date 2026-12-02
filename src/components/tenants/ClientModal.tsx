import { formatDate, formatDateTime, formatMoney } from '../../lib/format'
import { usePlans, useTenantDetail, useTenantSubscription } from '../../lib/queries'
import type { Tenant, TenantDetail } from '../../lib/types'
import { SubscriptionManager } from '../subscription/SubscriptionManager'
import { Modal } from '../ui/Modal'
import { QueryBoundary } from '../ui/QueryBoundary'
import { Badge, StatusBadge } from '../ui/StatusBadge'

function Item({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-sm font-semibold break-all text-slate-900">{value}</dd>
    </div>
  )
}

function ClientContent({ detail }: { detail: TenantDetail }) {
  const subscription = useTenantSubscription(detail.restaurante.id)
  const plans = usePlans()
  const { restaurante, dueno, licencias, pagos } = detail
  const current = licencias.find((license) => license.estado !== 'cancelada') ?? licencias[0] ?? null
  const planName = (code: string) => plans.data?.find((plan) => plan.codigo === code)?.nombre ?? code

  return (
    <div className="space-y-6">
      <dl className="grid gap-4 rounded-2xl bg-canvas p-4 sm:grid-cols-3">
        <Item label="Dueño" value={dueno?.nombre ?? 'Sin usuario'} />
        <Item label="Correo" value={dueno?.email || restaurante.email_admin || '-'} />
        <Item label="Último acceso" value={dueno?.ultimo_acceso ? formatDateTime(dueno.ultimo_acceso) : 'Nunca'} />
        <Item label="Plan" value={`${planName(restaurante.plan_id)} · ${restaurante.billing_cycle === 'annual' ? 'anual' : 'mensual'}`} />
        <Item label="Estado" value={<StatusBadge status={restaurante.estado} />} />
        <Item label="Cliente de Stripe" value={<span className="font-mono text-xs">{detail.stripe_customer_id || '-'}</span>} />
      </dl>

      <section>
        <h3 className="mb-3 text-sm font-bold text-slate-900">Suscripción</h3>
        <SubscriptionManager
          currentPlan={restaurante.plan_id}
          currentCycle={restaurante.billing_cycle}
          periodEnd={current?.fecha_vencimiento ?? null}
          cancelScheduled={current?.cancelar_al_vencer ?? false}
          hasSubscription={Boolean(current?.stripe_subscription_id) && current?.estado !== 'cancelada'}
          mutation={subscription}
          allowImmediateCancel
        />
      </section>

      <section>
        <h3 className="mb-3 text-sm font-bold text-slate-900">Historial de licencias</h3>
        {licencias.length === 0 ? (
          <p className="text-sm text-slate-500">Sin licencias.</p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-100">
            {licencias.map((license) => (
              <li key={license.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <span className="font-semibold text-slate-900">{planName(license.plan)}</span>
                <span className="text-slate-500">
                  {formatDate(license.fecha_inicio)} – {formatDate(license.fecha_vencimiento)}
                </span>
                <span className="flex items-center gap-1.5">
                  {license.cancelar_al_vencer && <Badge tone="amber">Cancela al vencer</Badge>}
                  <StatusBadge status={license.estado} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className="mb-3 text-sm font-bold text-slate-900">Pagos</h3>
        {pagos.length === 0 ? (
          <p className="text-sm text-slate-500">Aún no hay pagos.</p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-100">
            {pagos.map((payment) => (
              <li key={payment.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span className="text-slate-500">{formatDateTime(payment.fecha_pago)}</span>
                <span className="font-semibold text-slate-900">{formatMoney(payment.monto, payment.moneda)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

/** Ficha del cliente para el superusuario: dueño, suscripción, licencias y pagos. */
export function ClientModal({ tenant, onClose }: { tenant: Tenant; onClose: () => void }) {
  const detail = useTenantDetail(tenant.id)
  return (
    <Modal title={tenant.nombre} subtitle={`${tenant.subdominio} · cliente desde ${formatDate(tenant.fecha_creacion)}`} onClose={onClose} size="lg">
      <QueryBoundary query={detail}>{(data) => <ClientContent detail={data} />}</QueryBoundary>
    </Modal>
  )
}

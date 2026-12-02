import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AreaChart, BarChart } from '../components/ui/Charts'
import { DataTable, type Column } from '../components/ui/DataTable'
import { AlertIcon, ArrowRightIcon, BagIcon, CardIcon, StoreIcon, TrendUpIcon } from '../components/ui/Icons'
import { PageHeader } from '../components/ui/PageHeader'
import { QueryBoundary } from '../components/ui/QueryBoundary'
import { Badge, StatusBadge } from '../components/ui/StatusBadge'
import { cardClass, cardTitleClass, primaryButtonClass } from '../components/ui/styles'
import { formatDate, formatDateTime, formatMoney, monthLabel, tenantUrl } from '../lib/format'
import { useMetrics, usePlans } from '../lib/queries'
import type { License, Metrics, Payment, Tenant } from '../lib/types'

const CRITICAL_DAYS = 3

const TONES = {
  neutral: 'bg-canvas text-slate-600',
  brand: 'bg-brand-soft text-brand',
  success: 'bg-emerald-50 text-emerald-600',
  warning: 'bg-amber-50 text-amber-600',
}

type StatCardProps = {
  label: string
  value: string | number
  note: string
  icon: ReactNode
  tone?: keyof typeof TONES
}

function StatCard({ label, value, note, icon, tone = 'neutral' }: StatCardProps) {
  return (
    <article className={`flex items-center gap-4 p-5 ${cardClass}`}>
      <span className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${TONES[tone]}`}>{icon}</span>
      <div className="min-w-0">
        <p className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">{value}</p>
        <p className="text-sm font-medium text-slate-600">{label}</p>
        <p className="truncate text-xs text-slate-400">{note}</p>
      </div>
    </article>
  )
}

function expiringTone(licenses: License[]) {
  if (licenses.length === 0) return 'success'
  return licenses.some((license) => license.dias_restantes <= CRITICAL_DAYS) ? 'brand' : 'warning'
}

function recentColumns(planName: (code: string) => string): Column<Tenant>[] {
  return [
    {
      header: 'Cliente',
      cell: (tenant) => (
        <>
          <span className="block font-semibold text-slate-900">{tenant.nombre}</span>
          <a
            href={tenantUrl(tenant.subdominio)}
            target="_blank"
            rel="noreferrer"
            className="text-xs font-medium text-brand hover:text-brand-dark"
          >
            {tenant.subdominio}
          </a>
        </>
      ),
    },
    { header: 'Plan', cell: (tenant) => planName(tenant.licencia?.plan ?? tenant.plan_id) },
    {
      header: 'Licencia',
      cell: (tenant) =>
        tenant.licencia ? (
          <>
            <StatusBadge status={tenant.licencia.estado} />
            <span className="mt-1 block text-xs text-slate-500">Vence {formatDate(tenant.licencia.fecha_vencimiento)}</span>
          </>
        ) : (
          'Sin licencia'
        ),
    },
    { header: 'Estado', cell: (tenant) => <StatusBadge status={tenant.estado} /> },
  ]
}

const PAYMENT_COLUMNS: Column<Payment>[] = [
  {
    header: 'Cliente',
    cell: (payment) => (
      <>
        <span className="block font-semibold text-slate-900">{payment.restaurante_nombre}</span>
        <span className="text-xs text-slate-500">{payment.restaurante_subdominio}</span>
      </>
    ),
  },
  { header: 'Fecha', cell: (payment) => formatDateTime(payment.fecha_pago) },
  {
    header: 'Monto',
    align: 'right',
    cell: (payment) => (
      <span className="font-semibold text-slate-900">{formatMoney(payment.monto, payment.moneda)}</span>
    ),
  },
]

function ExpiringList({ licenses }: { licenses: License[] }) {
  if (licenses.length === 0) {
    return <p className="px-6 py-12 text-center text-sm text-slate-500">Ninguna licencia vence esta semana.</p>
  }
  return (
    <ul className="divide-y divide-slate-100">
      {licenses.map((license) => (
        <li key={license.id} className="flex items-center justify-between gap-3 px-6 py-3.5">
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-slate-900">{license.restaurante_nombre}</span>
            <span className="text-xs text-slate-500">Vence {formatDate(license.fecha_vencimiento)}</span>
          </span>
          <Badge tone={license.dias_restantes <= CRITICAL_DAYS ? 'red' : 'amber'}>
            {license.dias_restantes === 0 ? 'Hoy' : `${license.dias_restantes} d`}
          </Badge>
        </li>
      ))}
    </ul>
  )
}

function CardHeader({ title, to, action }: { title: string; to: string; action: string }) {
  return (
    <div className="flex items-center justify-between gap-4 px-6 pt-6 pb-3">
      <h2 className={cardTitleClass}>{title}</h2>
      <Link to={to} className="text-sm font-semibold text-brand hover:text-brand-dark">
        {action}
      </Link>
    </div>
  )
}

function DashboardContent({ metrics }: { metrics: Metrics }) {
  const plans = usePlans()
  const planName = (code: string) => plans.data?.find((plan) => plan.codigo === code)?.nombre ?? code
  const expiring = metrics.licencias_por_vencer
  const income = (metrics.ingresos_mensuales ?? []).map((row) => ({ label: monthLabel(row.mes), value: Number(row.valor) }))
  const signups = (metrics.altas_mensuales ?? []).map((row) => ({ label: monthLabel(row.mes), value: row.valor }))
  const byPlan = metrics.restaurantes_por_plan ?? []
  const totalByPlan = byPlan.reduce((sum, row) => sum + row.total, 0)

  return (
    <>
      <section
        aria-label="Ingresos"
        className={`grid gap-6 p-6 lg:grid-cols-[1.3fr_1fr_1fr_auto] lg:items-center ${cardClass}`}
      >
        <div>
          <p className="text-sm text-slate-500">Total de ingresos</p>
          <p className="mt-1 font-heading text-4xl font-extrabold tracking-tight text-brand">
            {formatMoney(metrics.ingresos_totales)}
          </p>
        </div>
        <div className="lg:border-l lg:border-slate-100 lg:pl-6">
          <p className="text-sm font-semibold text-emerald-600">MRR</p>
          <p className="mt-1 text-xl font-bold text-slate-900">{formatMoney(metrics.mrr)}</p>
          <p className="text-xs text-slate-500">Suscripciones vigentes al mes</p>
        </div>
        <div>
          <p className="text-sm font-semibold text-brand">Cancelación</p>
          <p className="mt-1 text-xl font-bold text-slate-900">{metrics.ratio_cancelacion}%</p>
          <p className="text-xs text-slate-500">Sobre las licencias del mes</p>
        </div>
        <Link to="/pagos" className={primaryButtonClass}>
          Ver pagos <ArrowRightIcon />
        </Link>
      </section>

      <section aria-label="Indicadores principales" className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Clientes activos"
          value={metrics.restaurantes_activos}
          note={`${metrics.nuevas_suscripciones_mes} nuevos este mes`}
          icon={<StoreIcon />}
          tone="success"
        />
        <StatCard
          label="Por vencer"
          value={expiring.length}
          note="En los próximos 7 días"
          icon={<AlertIcon />}
          tone={expiringTone(expiring)}
        />
        <StatCard label="Planes" value={byPlan.length} note="En el catálogo" icon={<BagIcon />} tone="brand" />
        <StatCard
          label="Pedidos globales"
          value={metrics.pedidos_globales ?? '—'}
          note="Desde los paneles de pollería"
          icon={<CardIcon />}
        />
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className={`min-w-0 p-6 xl:col-span-2 ${cardClass}`}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className={cardTitleClass}>Ingresos por mes</h2>
              <p className="text-xs text-slate-500">Pagos confirmados por Stripe, últimos 6 meses</p>
            </div>
            <TrendUpIcon className="size-5 text-brand" />
          </div>
          <div className="mt-4">
            <AreaChart points={income} label="Ingresos por mes" format={(value) => formatMoney(value)} />
          </div>
        </div>

        <div className="rounded-2xl bg-brand p-6 text-white shadow-lg shadow-brand/20">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">Clientes por plan</h2>
            <span className="font-heading text-3xl font-extrabold">{totalByPlan}</span>
          </div>
          <ul className="mt-5 divide-y divide-white/20">
            {byPlan.map((row) => (
              <li key={row.plan} className="flex items-center justify-between py-3 text-sm">
                <span>
                  {row.nombre}
                  {totalByPlan > 0 && (
                    <span className="text-white/70"> ({Math.round((row.total / totalByPlan) * 100)}%)</span>
                  )}
                </span>
                <span className="font-bold">{row.total}</span>
              </li>
            ))}
          </ul>
          <Link
            to="/planes"
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-white/90 hover:text-white"
          >
            Gestionar planes <ArrowRightIcon />
          </Link>
        </div>
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className={`min-w-0 p-6 ${cardClass}`}>
          <h2 className={cardTitleClass}>Nuevas suscripciones</h2>
          <p className="text-xs text-slate-500">Licencias iniciadas por mes</p>
          <div className="mt-4">
            <BarChart points={signups} label="Nuevas suscripciones por mes" />
          </div>
        </div>
        <div className={`min-w-0 xl:col-span-2 ${cardClass}`}>
          <CardHeader title="Últimos clientes" to="/tenants" action="Ver todos" />
          <DataTable
            columns={recentColumns(planName)}
            rows={metrics.ultimos_restaurantes}
            rowKey={(tenant) => tenant.id}
            emptyMessage="Aún no hay clientes registrados."
          />
        </div>
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className={`min-w-0 ${cardClass}`}>
          <CardHeader title="Por vencer" to="/licencias" action="Gestionar" />
          <ExpiringList licenses={expiring} />
        </div>
        <div className={`min-w-0 xl:col-span-2 ${cardClass}`}>
          <CardHeader title="Últimos pagos" to="/pagos" action="Ver todos" />
          <DataTable
            columns={PAYMENT_COLUMNS}
            rows={metrics.ultimos_pagos}
            rowKey={(payment) => payment.id}
            emptyMessage="Aún no hay pagos registrados."
          />
        </div>
      </section>
    </>
  )
}

export function DashboardPage() {
  const metrics = useMetrics()
  return (
    <>
      <PageHeader eyebrow="Dashboard" title="Dashboard" subtitle="El estado de toda la plataforma DeliSmart." />
      <QueryBoundary
        query={metrics}
        skeleton={
          <div aria-label="Cargando" className="grid animate-pulse gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((card) => (
              <div key={card} className="h-28 rounded-2xl bg-white/70" />
            ))}
          </div>
        }
      >
        {(data) => <DashboardContent metrics={data} />}
      </QueryBoundary>
    </>
  )
}

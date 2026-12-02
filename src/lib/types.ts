export type Page<T> = {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export type TenantStatus = 'activo' | 'suspendido' | 'pendiente'
export type LicenseStatus = 'activa' | 'vencida' | 'cancelada'
/** Código del plan (expreso, pro, cadenas o los que cree el superusuario). */
export type PlanId = string

export type Tenant = {
  id: number
  nombre: string
  subdominio: string
  ruc: string
  telefono: string
  email_admin: string
  fecha_creacion: string
  estado: TenantStatus
  plan_id: PlanId
  billing_cycle: 'monthly' | 'annual'
  licencia: {
    id: number
    plan: PlanId
    estado: LicenseStatus
    fecha_vencimiento: string
    cancelar_al_vencer: boolean
    con_stripe: boolean
  } | null
}

export type License = {
  id: number
  restaurante: number
  restaurante_nombre: string
  restaurante_subdominio: string
  plan: PlanId
  fecha_inicio: string
  fecha_vencimiento: string
  dias_restantes: number
  monto_pagado: string
  estado: LicenseStatus
  fecha_cancelacion: string | null
  stripe_subscription_id: string
  cancelar_al_vencer: boolean
}

export type Payment = {
  id: number
  restaurante: number
  restaurante_nombre: string
  restaurante_subdominio: string
  stripe_checkout_id: string
  monto: string
  moneda: string
  fecha_pago: string
}

export type Metrics = {
  restaurantes_activos: number
  mrr: string
  nuevas_suscripciones_mes: number
  ratio_cancelacion: number
  ingresos_totales: string
  pedidos_globales: number | null
  licencias_por_vencer: License[]
  ultimos_restaurantes: Tenant[]
  ultimos_pagos: Payment[]
  ingresos_mensuales: { mes: string; valor: string | number }[]
  altas_mensuales: { mes: string; valor: number }[]
  restaurantes_por_plan: { plan: PlanId; nombre: string; total: number }[]
}

export type Plan = {
  id: number
  codigo: PlanId
  nombre: string
  descripcion: string
  precio_mensual: string
  precio_anual: string
  descuento_anual: number
  caracteristicas: string[]
  activo: boolean
  destacado: boolean
  orden: number
  suscriptores: number
}

export type PlanInput = Omit<Plan, 'id' | 'precio_anual' | 'suscriptores'>

export type BillingCycle = 'monthly' | 'annual'

export type TenantDetail = {
  restaurante: Tenant
  dueno: { nombre: string; email: string; activo: boolean; ultimo_acceso: string | null } | null
  stripe_customer_id: string
  licencias: License[]
  pagos: Payment[]
}

export type Role = 'superusuario' | 'cliente'

export type Profile = {
  id: number
  username: string
  email: string
  nombre: string
  rol: Role
}

export type MyPlan = {
  restaurante: Pick<
    Tenant,
    'nombre' | 'subdominio' | 'ruc' | 'telefono' | 'email_admin' | 'estado' | 'plan_id' | 'billing_cycle'
  >
  licencia: License | null
  pagos: Payment[]
  tiene_cliente_stripe: boolean
}

import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { initials } from '../../lib/format'
import { useHealth } from '../../lib/queries'
import { LogoutIcon, MenuIcon, SearchIcon } from '../ui/Icons'
import { Badge } from '../ui/StatusBadge'

function ServerBadge() {
  const health = useHealth()
  if (health.isPending) return <Badge tone="gray">Conectando</Badge>
  if (health.isError) return <Badge tone="red">Servidor caído</Badge>
  return <Badge tone="green">Servidor activo</Badge>
}

export function Header({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { profile, logout } = useAuth()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const name = profile?.nombre ?? ''
  const isSuperuser = profile?.rol === 'superusuario'

  function handleSearch(event: FormEvent) {
    event.preventDefault()
    const query = search.trim()
    if (query) navigate(`/tenants?q=${encodeURIComponent(query)}`)
  }

  return (
    <header className="sticky top-0 z-20 flex h-20 items-center gap-3 bg-canvas/90 px-4 backdrop-blur sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onOpenMenu}
        aria-label="Abrir menú"
        className="rounded-lg p-1.5 text-slate-600 hover:bg-canvas lg:hidden"
      >
        <MenuIcon />
      </button>

      {isSuperuser && (
        <form role="search" onSubmit={handleSearch} className="relative hidden max-w-sm flex-1 sm:block">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Buscar restaurantes"
            placeholder="Buscar restaurante o subdominio"
            className="w-full rounded-full border border-transparent bg-white py-2.5 pr-4 pl-10 shadow-sm text-sm text-slate-900 outline-none focus:border-brand/40 focus:ring-4 focus:ring-brand/10"
          />
        </form>
      )}

      <div className="ml-auto flex items-center gap-3">
        {isSuperuser && <ServerBadge />}
        {isSuperuser && <span className="hidden h-8 w-px bg-slate-300/60 sm:block" />}
        <span className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand">
            {initials(name)}
          </span>
          <span className="hidden leading-tight md:block">
            <span className="block text-sm font-semibold text-slate-900">{name}</span>
            <span className="block text-xs text-slate-500">{isSuperuser ? 'Superusuario' : 'Cliente'}</span>
          </span>
        </span>
        <button
          type="button"
          onClick={logout}
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
          className="rounded-full bg-white p-2.5 text-slate-500 shadow-sm hover:text-brand"
        >
          <LogoutIcon />
        </button>
      </div>
    </header>
  )
}

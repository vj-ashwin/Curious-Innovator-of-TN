import { Outlet } from 'react-router'
import { useAuth } from '../../auth.jsx'

export default function PrivateOnly() {
  const { can } = useAuth()
  return can('private') ? <Outlet /> : <p role="alert">You cannot open private data.</p>
}

import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { CarFront, LayoutDashboard, LogOut, UserRound, ClipboardList } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
export default function Layout() {
  const { user, logout } = useAuth(); const navigate = useNavigate();
  const links = user?.role === 'admin' ? [['/admin','Dashboard',LayoutDashboard],['/admin/rides','All rides',ClipboardList]] :
    user?.role === 'driver' ? [['/driver','My rides',ClipboardList]] :
    [['/','Book a ride',CarFront],['/my-rides','My rides',ClipboardList]];
  return <div className="app-shell"><header className="topbar"><Link to="/" className="brand"><span className="brand-mark"><CarFront size={22}/></span>RideFlow</Link><nav>{links.map(([to,label,Icon])=><NavLink key={to} to={to} end={to==='/'}><Icon size={17}/>{label}</NavLink>)}</nav><div className="profile"><span><UserRound size={16}/>{user?.name} <small>{user?.role}</small></span><button className="icon-button" onClick={()=>{logout();navigate('/login')}} title="Sign out"><LogOut size={18}/></button></div></header><main className="main"><Outlet/></main><footer>RideFlow · Smart mobility management</footer></div>;
}

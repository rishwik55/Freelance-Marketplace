import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, PlusCircle, FolderKanban, Search, ShoppingBag, 
  FileText, MessageSquare, ShieldAlert, Handshake
} from 'lucide-react';

const Sidebar = () => {
  const { user } = useAuth();
  const role = user?.role;

  const getLinks = () => {
    switch (role) {
      case 'client':
        return [
          { to: '/client/dashboard', label: 'Overview', icon: <LayoutDashboard size={18} /> },
          { to: '/client/projects/new', label: 'Post Project', icon: <PlusCircle size={18} /> },
          { to: '/client/projects', label: 'My Projects', icon: <FolderKanban size={18} /> },
          { to: '/client/gigs', label: 'Browse Gigs', icon: <Search size={18} /> },
          { to: '/client/agreements', label: 'My Agreements', icon: <Handshake size={18} /> },
          { to: '/client/orders', label: 'Active Orders', icon: <ShoppingBag size={18} /> },
          { to: '/messages', label: 'Inbox', icon: <MessageSquare size={18} /> },
        ];
      case 'freelancer':
        return [
          { to: '/freelancer/dashboard', label: 'Overview', icon: <LayoutDashboard size={18} /> },
          { to: '/freelancer/projects', label: 'Browse Projects', icon: <Search size={18} /> },
          { to: '/freelancer/gigs', label: 'My Gigs', icon: <FolderKanban size={18} /> },
          { to: '/freelancer/offers', label: 'My Offers', icon: <FileText size={18} /> },
          { to: '/freelancer/agreements', label: 'My Agreements', icon: <Handshake size={18} /> },
          { to: '/freelancer/orders', label: 'Active Orders', icon: <ShoppingBag size={18} /> },
          { to: '/messages', label: 'Inbox', icon: <MessageSquare size={18} /> },
        ];
      case 'admin':
        return [
          { to: '/admin/dashboard', label: 'Dispute Control', icon: <ShieldAlert size={18} /> },
        ];
      default:
        return [];
    }
  };

  const links = getLinks();

  return (
    <aside className="sidebar">
      {links.map((link, idx) => (
        <NavLink 
          key={idx} 
          to={link.to} 
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
        >
          {link.icon}
          <span>{link.label}</span>
        </NavLink>
      ))}
    </aside>
  );
};

export default Sidebar;

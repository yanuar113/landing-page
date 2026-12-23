import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useKopung } from '../context/KopungContext';
import { AdminSidebar } from '../components/admin/AdminSidebar';

export const AdminLayout: React.FC = () => {
  const { isAuthenticated } = useKopung();

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  return (
    <div className="min-h-screen bg-[#EEF0FB] text-[#111218] flex flex-col lg:flex-row">
      <AdminSidebar />
      <main className="flex-1 min-w-0 p-5 sm:p-8 lg:px-10 lg:py-8">
        <div className="max-w-[1040px] mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

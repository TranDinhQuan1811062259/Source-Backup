import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { Bell } from 'lucide-react';

const MainLayout = ({ role }) => {
  return (
    <div className="flex min-h-screen bg-[#F8F9FD]">
      <aside className="w-64 fixed h-full z-20">
        <Sidebar role={role} />
      </aside>

      <div className="ml-64 flex-1">
        <header className="h-16 bg-white border-b border-gray-100 flex items-center justify-between px-8 sticky top-0 z-10">
          <div className="font-semibold text-gray-400 text-sm">HỆ THỐNG QUẢN LÝ ĐÀO TẠO</div>
          <div className="flex items-center gap-5">
            <div className="relative p-2 bg-gray-50 rounded-full cursor-pointer">
              <Bell size={18} className="text-gray-500" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border border-white"></span>
            </div>
            <div className="flex items-center gap-3 pl-4 border-l border-gray-100">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-bold text-gray-700">Nguyễn Thế Hiển</p>
                <p className="text-[10px] text-gray-400 font-medium">Quản trị viên</p>
              </div>
              <div className="w-9 h-9 bg-indigo-600 rounded-full flex items-center justify-center text-white text-sm font-bold shadow-md shadow-indigo-100">
                NH
              </div>
            </div>
          </div>
        </header>

        <main className="p-8">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
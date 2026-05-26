import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, UserSquare2, School, BookOpen, ChevronRight, ShieldCheck, GraduationCap } from 'lucide-react';

const Sidebar = ({ role }) => {
  const location = useLocation();
  
  // State quản lý việc đóng/mở sub-menu (mặc định mở cụm Giảng viên nếu đang ở trong các trang con của nó)
  const [isOpenGv, setIsOpenGv] = useState(
    location.pathname.startsWith('/pdt/quan-ly-gv') || location.pathname.startsWith('/pdt/quan-ly-truong-khoa')
  );

  const menuData = {
    pdt: [
      { name: 'Dashboard', path: '/pdt', icon: <LayoutDashboard size={18} /> },
      
      // GỘP "Giảng viên" và "Trưởng khoa" thành cấu trúc Cha - Con
      { 
        name: 'Giảng viên', 
        icon: <UserSquare2 size={18} />, 
        hasSub: true,
        isOpen: isOpenGv,
        onToggle: () => setIsOpenGv(!isOpenGv),
        // Kiểm tra xem trang hiện tại có thuộc cụm menu này không
        isParentActive: location.pathname.startsWith('/pdt/quan-ly-gv') || location.pathname.startsWith('/pdt/quan-ly-truong-khoa'),
        children: [
          { name: 'Danh sách giảng viên', path: '/pdt/quan-ly-gv', icon: <UserSquare2 size={16} /> },
          { name: 'Quản lý trưởng khoa', path: '/pdt/quan-ly-truong-khoa', icon: <ShieldCheck size={16} /> },
        ]
      },
      
      { name: 'Sinh viên', path: '/pdt/quan-ly-sv', icon: <Users size={18} /> },
      // --- THÊM MỚI MỤC QUẢN LÝ LỚP Ở ĐÂY ---
      { name: 'Lớp học', path: '/pdt/quan-ly-lop', icon: <GraduationCap size={18} /> },
      { name: 'Khoa', path: '/pdt/quan-ly-khoa', icon: <School size={18} /> },
      { name: 'Học phần', path: '/pdt/quan-ly-hoc-phan', icon: <BookOpen size={18} /> },
    ],
  };

  const menu = menuData[role] || [];

  return (
    <div className="w-full h-full bg-white flex flex-col border-r border-gray-100">
      {/* LOGO EDUMIN */}
      <div className="p-6 mb-4 flex items-center gap-3">
        <div className="w-9 h-9 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-100">
          <School className="text-white" size={20} />
        </div>
        <span className="text-xl font-bold tracking-tight text-gray-800">EDUMIN</span>
      </div>

      {/* NAVIGATION MENU */}
      <nav className="flex-1 px-4 space-y-1">
        <p className="text-[10px] font-bold text-gray-400 uppercase px-3 mb-4 tracking-widest">Main Menu</p>
        
        {menu.map((item, index) => {
          // Xử lý nút thông thường (Không có sub-menu)
          if (!item.hasSub) {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={index}
                to={item.path}
                className={`flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 group ${
                  isActive ? 'bg-indigo-50 text-indigo-600' : 'text-gray-500 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className={isActive ? 'text-indigo-600' : 'text-gray-400 group-hover:text-gray-600'}>{item.icon}</span>
                  <span className="text-sm font-medium">{item.name}</span>
                </div>
              </Link>
            );
          }

          // Xử lý nút CHA (Có sub-menu như cụm Giảng Viên)
          return (
            <div key={index} className="space-y-1">
              <button
                onClick={item.onToggle}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 group ${
                  item.isParentActive ? 'bg-indigo-50/50 text-indigo-600' : 'text-gray-500 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className={item.isParentActive ? 'text-indigo-600' : 'text-gray-400 group-hover:text-gray-600'}>
                    {item.icon}
                  </span>
                  <span className="text-sm font-semibold">{item.name}</span>
                </div>
                <ChevronRight 
                  size={14} 
                  className={`transition-transform duration-200 ${item.isOpen ? 'rotate-90 text-indigo-600' : 'opacity-40'}`} 
                />
              </button>

              {/* RENDER CÁC MỤC CON (CHILDREN) */}
              {item.isOpen && (
                <div className="pl-6 space-y-1 ml-2 border-l border-gray-100 animate-in fade-in slide-in-from-top-1 duration-200">
                  {item.children.map((subItem, subIndex) => {
                    const isSubActive = location.pathname === subItem.path;
                    return (
                      <Link
                        key={subIndex}
                        to={subItem.path}
                        className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-medium transition-all ${
                          isSubActive 
                            ? 'text-indigo-600 font-bold bg-indigo-50/70' 
                            : 'text-gray-400 hover:text-gray-600 hover:bg-gray-50/60'
                        }`}
                      >
                        <span>{subItem.icon}</span>
                        <span>{subItem.name}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </div>
  );
};

export default Sidebar;
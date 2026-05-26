import React, { useState, useEffect, useRef } from 'react';
import { Bell, Check, Trash2, Info, AlertTriangle, UserPlus } from 'lucide-react';

// Helper function: Bạn có thể import hoặc gọi hàm này ở BẤT KỲ FILE NÀO trong dự án để bắn thông báo lên chuông
export const sendSystemNotification = (title, content, type = 'info') => {
  const savedNotifs = localStorage.getItem('edumin_notifications');
  const notifications = savedNotifs ? JSON.parse(savedNotifs) : [];
  
  const newNotif = {
    id: Date.now(), // Dùng timestamp làm ID để không bao giờ bị trùng
    title,
    content,
    time: "Vừa xong",
    type,
    isRead: false
  };

  localStorage.setItem('edumin_notifications', JSON.stringify([newNotif, ...notifications]));
  // Kích hoạt event để chuông nhận biết ngay lập tức
  window.dispatchEvent(new Event('local-notifications-update'));
};

const NotificationBell = () => {
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Hàm tải dữ liệu thông báo từ LocalStorage
  const loadNotifications = () => {
    const savedNotifs = localStorage.getItem('edumin_notifications');
    if (savedNotifs) {
      setNotifications(JSON.parse(savedNotifs));
    } else {
      const defaultNotifs = [
        {
          id: 1,
          title: "Hệ thống ổn định",
          content: "Chào mừng bạn đến với hệ thống quản lý đào tạo EDUMIN.",
          time: "Vừa xong",
          type: "info",
          isRead: false
        },
        {
          id: 2,
          title: "Cập nhật dữ liệu",
          content: "Hệ thống đã đồng bộ hóa thành công các danh mục LocalStorage.",
          time: "10 phút trước",
          type: "user",
          isRead: false
        }
      ];
      setNotifications(defaultNotifs);
      localStorage.setItem('edumin_notifications', JSON.stringify(defaultNotifs));
    }
  };

  // Nạp dữ liệu lần đầu tiên khi render component
  useEffect(() => {
    loadNotifications();
  }, []);

  // Lắng nghe sự kiện thay đổi từ mọi nơi trong ứng dụng
  useEffect(() => {
    const handleStorageUpdate = () => {
      loadNotifications();
    };

    window.addEventListener('storage', handleStorageUpdate);
    window.addEventListener('local-notifications-update', handleStorageUpdate);
    
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);

    // --- ĐOẠN CODE TEST: Tự động tạo thông báo ngẫu nhiên sau mỗi 45 giây để test tính năng "chạy luôn" ---
    const autoNotifInterval = setInterval(() => {
      const types = ['info', 'warning', 'user'];
      const randomType = types[Math.floor(Math.random() * types.length)];
      sendSystemNotification(
        `Thông báo tự động (${randomType.toUpperCase()})`,
        "Hệ thống vừa phát hiện một thao tác test kiểm tra tính năng đồng bộ của chuông.",
        randomType
      );
    }, 45000); // 45 giây chạy 1 lần. Bạn có thể xóa đoạn setInterval này khi nộp bài/deploy.

    return () => {
      window.removeEventListener('storage', handleStorageUpdate);
      window.removeEventListener('local-notifications-update', handleStorageUpdate);
      document.removeEventListener('mousedown', handleClickOutside);
      clearInterval(autoNotifInterval);
    };
  }, []);

  const saveToStorage = (updatedNotifs) => {
    setNotifications(updatedNotifs);
    localStorage.setItem('edumin_notifications', JSON.stringify(updatedNotifs));
    // Bắn event để đồng bộ nội bộ nếu có nhiều component chuông cùng hiển thị
    window.dispatchEvent(new Event('local-notifications-update'));
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const markAsRead = (id) => {
    const updated = notifications.map(n => n.id === id ? { ...n, isRead: true } : n);
    saveToStorage(updated);
  };

  const markAllAsRead = () => {
    const updated = notifications.map(n => ({ ...n, isRead: true }));
    saveToStorage(updated);
  };

  const deleteNotif = (id) => {
    const updated = notifications.filter(n => n.id !== id);
    saveToStorage(updated);
  };

  const getIcon = (type) => {
    switch (type) {
      case 'warning': return <AlertTriangle size={16} className="text-amber-500" />;
      case 'user': return <UserPlus size={16} className="text-blue-500" />;
      default: return <Info size={16} className="text-indigo-500" />;
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* NÚT BẤM HÌNH CÁI CHUÔNG */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2.5 text-gray-500 hover:text-indigo-600 hover:bg-gray-50 rounded-xl transition-all outline-none"
      >
        <Bell size={22} />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-5 h-5 bg-red-500 text-white text-[10px] font-bold flex items-center justify-center rounded-full border-2 border-white animate-pulse">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* DROPDOWN DANH SÁCH THÔNG BÁO TỪ CHUÔNG */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl border border-gray-100 shadow-xl z-50 overflow-hidden">
          {/* Header */}
          <div className="p-4 border-b border-gray-50 flex justify-between items-center bg-gray-50/50">
            <span className="font-bold text-gray-800 text-sm">Thông báo</span>
            {unreadCount > 0 && (
              <button 
                onClick={markAllAsRead}
                className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1.5 selection:bg-transparent"
              >
                <Check size={14} /> Đọc tất cả
              </button>
            )}
          </div>

          {/* List nội dung */}
          <div className="max-h-64 overflow-y-auto divide-y divide-gray-50">
            {notifications.length > 0 ? (
              notifications.map((n) => (
                <div 
                  key={n.id} 
                  onClick={() => markAsRead(n.id)}
                  className={`p-4 flex gap-3 transition-colors relative group cursor-pointer ${!n.isRead ? 'bg-indigo-50/30' : 'hover:bg-gray-50/50'}`}
                >
                  <div className={`p-2 h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${!n.isRead ? 'bg-indigo-50' : 'bg-gray-100'}`}>
                    {getIcon(n.type)}
                  </div>

                  <div className="flex-1 space-y-0.5 pr-5">
                    <div className="flex justify-between items-baseline gap-2">
                      <p className={`text-xs ${!n.isRead ? 'font-bold text-gray-800' : 'font-medium text-gray-600'} line-clamp-1`}>{n.title}</p>
                      <span className="text-[10px] text-gray-400 shrink-0">{n.time}</span>
                    </div>
                    <p className="text-[11px] text-gray-500 leading-relaxed line-clamp-2">{n.content}</p>
                  </div>

                  {/* Nút xóa được bọc chuẩn để chống bọt sự kiện (event bubbling) */}
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteNotif(n.id);
                      }}
                      className="p-1.5 text-gray-400 hover:text-red-500 rounded-md bg-white border border-gray-100 shadow-sm transition-colors"
                      title="Xóa thông báo"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-xs text-gray-400 italic">
                Không có thông báo nào.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
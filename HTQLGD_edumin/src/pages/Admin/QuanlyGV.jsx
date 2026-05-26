import React, { useState, useEffect } from 'react';
import { Search, Plus, Edit, Trash2, X, Save } from 'lucide-react';

const QuanlyGV = () => {
  // Cấu hình chuẩn Base URL và API Key theo Mockup Server mới
  const API_BASE_URL = 'https://mindx-mockup-server.vercel.app/api/resources';
  const API_KEY = '6a0b709f73e514bff7af8484';

  const [khoaList, setKhoaList] = useState([]);
  const [gvData, setGvData] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);

  // State quản lý Modal và Form
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGv, setEditingGv] = useState(null);
  const [formData, setFormData] = useState({ id: '', name: '', email: '', phone: '', khoaId: '' });

  // Helper kích hoạt đồng bộ hóa sự kiện chuông trên toàn hệ thống ứng dụng
  const triggerNotificationUpdate = () => {
    window.dispatchEvent(new Event('storage'));
    window.dispatchEvent(new Event('local-notifications-update'));
  };

  // 1. Tải dữ liệu ban đầu từ API (Khoa và Giảng viên)
  const fetchData = async () => {
    try {
      setLoading(true);
      const [resKhoa, resGv] = await Promise.all([
        fetch(`${API_BASE_URL}/khoa?apiKey=${API_KEY}`),
        fetch(`${API_BASE_URL}/giangvien?apiKey=${API_KEY}`)
      ]);

      // Trích xuất dữ liệu an toàn cho Khoa
      let finalKhoa = [];
      if (resKhoa.ok) {
        const resultKhoa = await resKhoa.json();
        if (resultKhoa && resultKhoa.data && Array.isArray(resultKhoa.data.data)) {
          finalKhoa = resultKhoa.data.data;
        } else if (resultKhoa && Array.isArray(resultKhoa.data)) {
          finalKhoa = resultKhoa.data;
        } else if (Array.isArray(resultKhoa)) {
          finalKhoa = resultKhoa;
        }
      }

      // Trích xuất dữ liệu an toàn cho Giảng Viên
      let finalGv = [];
      if (resGv.ok) {
        const resultGv = await resGv.json();
        if (resultGv && resultGv.data && Array.isArray(resultGv.data.data)) {
          finalGv = resultGv.data.data;
        } else if (resultGv && Array.isArray(resultGv.data)) {
          finalGv = resultGv.data;
        } else if (Array.isArray(resultGv)) {
          finalGv = resultGv;
        }
      }

      // Chuẩn hóa mảng Khoa khớp React định danh
      const formattedKhoa = finalKhoa.map((k, index) => ({
        id: k._id || k.id || `khoa-temp-${index}`,
        name: k.name || "Khoa không tên"
      }));

      // Chuẩn hóa mảng Giảng Viên khớp React định danh
      const formattedGv = finalGv.map((gv, index) => ({
        id: gv._id || gv.id || `gv-temp-${index}`,
        name: gv.name || "Chưa nhập tên",
        email: gv.email || "---",
        phone: gv.phone || "---",
        khoaId: gv.khoaId || ""
      }));

      setKhoaList(formattedKhoa);
      setGvData(formattedGv);
    } catch (error) {
      console.error("Lỗi khi tải dữ liệu giảng viên:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Tìm tên khoa dựa vào khoaId
  const getKhoaName = (khoaId) => {
    const khoa = khoaList.find(k => k.id === khoaId);
    return khoa ? khoa.name : "Chưa phân khoa / Khoa trống";
  };

  // 2. Xử lý Xóa qua API (Đã tích hợp bắn thông báo vào chuông)
  const handleDelete = async (apiId) => {
    if (!apiId) {
      alert("Không tìm thấy ID định danh để xóa!");
      return;
    }
    const targetGv = gvData.find(g => g.id === apiId);
    const gvName = targetGv ? targetGv.name : "Giảng viên";

    if (window.confirm(`Bạn có chắc chắn muốn xóa giảng viên ${gvName}?`)) {
      try {
        const response = await fetch(`${API_BASE_URL}/giangvien/${apiId}?apiKey=${API_KEY}`, {
          method: 'DELETE'
        });
        if (response.ok) {
          alert("Xóa giảng viên thành công!");
          
          // Ghi nhận thông báo XÓA
          const currentNotifs = JSON.parse(localStorage.getItem('edumin_notifications') || '[]');
          const deleteNotification = {
            id: Date.now(),
            title: "Xóa giảng viên",
            content: `Tài khoản và hồ sơ của giảng viên ${gvName} đã bị xóa khỏi cơ sở dữ liệu hệ thống.`,
            time: "Vừa xong",
            type: "warning",
            isRead: false
          };
          localStorage.setItem('edumin_notifications', JSON.stringify([deleteNotification, ...currentNotifs]));
          triggerNotificationUpdate();

          fetchData(); // Gọi lại để đồng bộ danh sách mới nhất từ server
        } else {
          alert("Không thể xóa giảng viên này trên Server.");
        }
      } catch (error) {
        console.error("Lỗi khi xóa giảng viên:", error);
      }
    }
  };

  const openModal = (gv = null) => {
    const defaultKhoaId = khoaList.length > 0 ? khoaList[0].id : '';

    if (gv) {
      setEditingGv(gv);
      setFormData({
        id: gv.id,
        name: gv.name,
        email: gv.email,
        phone: gv.phone,
        khoaId: gv.khoaId || defaultKhoaId
      });
    } else {
      setEditingGv(null);
      setFormData({ 
        id: '',
        name: '', 
        email: '', 
        phone: '', 
        khoaId: defaultKhoaId 
      });
    }
    setIsModalOpen(true);
  };

  // 3. Xử lý Thêm mới / Cập nhật qua API
  const handleSave = async (e) => {
    e.preventDefault();
    const currentNotifs = JSON.parse(localStorage.getItem('edumin_notifications') || '[]');

    try {
      const payload = {
        name: formData.name,
        phone: formData.phone,
        khoaId: formData.khoaId,
        email: formData.email
      };

      if (editingGv) {
        // TRƯỜNG HỢP: CẬP NHẬT GIẢNG VIÊN (PUT)
        const response = await fetch(`${API_BASE_URL}/giangvien/${formData.id}?apiKey=${API_KEY}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (response.ok) {
          alert("Cập nhật thông tin giảng viên thành công!");
          const updateNotification = {
            id: Date.now(),
            title: "Cập nhật thông tin",
            content: `Thông tin của giảng viên ${formData.name} đã được thay đổi trên hệ thống.`,
            time: "Vừa xong",
            type: "info",
            isRead: false
          };
          localStorage.setItem('edumin_notifications', JSON.stringify([updateNotification, ...currentNotifs]));
          triggerNotificationUpdate();
          fetchData();
        } else {
          alert("Cập nhật thất bại từ phía Server.");
        }
      } else {
        // TRƯỜNG HỢP: THÊM GIẢNG VIÊN MỚI (POST)
        const autoEmail = `${formData.name.toLowerCase().replace(/\s/g, '')}@edumin.edu.vn`;
        payload.email = autoEmail;

        const response = await fetch(`${API_BASE_URL}/giangvien?apiKey=${API_KEY}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (response.ok) {
          alert("Thêm giảng viên mới thành công!");
          const newNotification = {
            id: Date.now(),
            title: "Giảng viên mới",
            content: `Hệ thống vừa tiếp nhận giảng viên mới: ${formData.name} trực thuộc khoa ${getKhoaName(formData.khoaId)}.`,
            time: "Vừa xong",
            type: "user",
            isRead: false
          };
          localStorage.setItem('edumin_notifications', JSON.stringify([newNotification, ...currentNotifs]));
          triggerNotificationUpdate();
          fetchData();
        } else {
          alert("Thêm mới thất bại từ phía Server.");
        }
      }

      setIsModalOpen(false);
    } catch (error) {
      console.error("Lỗi khi lưu thông tin giảng viên:", error);
      alert("Đã xảy ra lỗi hệ thống, không thể lưu dữ liệu.");
    }
  };

  const filteredGv = (Array.isArray(gvData) ? gvData : []).filter(gv => {
    if (!gv) return false;
    const gvName = gv.name ? String(gv.name).toLowerCase() : "";
    const gvId = gv.id ? String(gv.id).toLowerCase() : "";
    const search = searchTerm.toLowerCase().trim();
    return gvName.includes(search) || gvId.includes(search);
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Quản lý Giảng viên</h2>
          <p className="text-sm text-gray-500">Mọi thay đổi sẽ được đồng bộ trực tiếp lên API Server</p>
        </div>
        <div className="flex items-center gap-4">
          <NotificationBell /> {/* <-- Thêm nút Chuông thông báo hiển thị tại đây */}
          <button 
            onClick={() => openModal()}
            className="flex items-center gap-2 bg-[#5E5AE0] text-white px-5 py-2.5 rounded-xl font-semibold hover:bg-[#4e4abf] transition-all shadow-lg shadow-indigo-100"
          >
            <Plus size={20} />
            Thêm giảng viên mới
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
        <div className="p-5 border-b border-gray-50 flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm tên hoặc mã giảng viên..." 
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-indigo-100 outline-none"
            />
          </div>
        </div>

        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50/50">
              <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Mã Hệ Thống</th>
              <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Họ và tên</th>
              <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Khoa</th>
              <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Liên hệ</th>
              <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {loading ? (
              <tr>
                <td colSpan="5" className="px-6 py-10 text-center text-gray-400 text-sm animate-pulse">
                  Đang tải danh sách giảng viên từ Server...
                </td>
              </tr>
            ) : filteredGv.map((gv) => (
              <tr key={gv.id} className="hover:bg-gray-50/50 transition-colors">
                <td className="px-6 py-4 text-xs font-bold text-indigo-600 truncate max-w-30">{gv.id}</td>
                <td className="px-6 py-4">
                  <p className="text-sm font-semibold text-gray-700">{gv.name}</p>
                  <p className="text-xs text-gray-400">{gv.email}</p>
                </td>
                <td className="px-6 py-4 text-sm font-medium text-gray-600">
                  <span className="px-2.5 py-1 bg-gray-100 rounded-md text-xs">
                    {getKhoaName(gv.khoaId)}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-600">{gv.phone}</td>
                <td className="px-6 py-4 text-right">
                  <div className="flex justify-end gap-2">
                    <button 
                      onClick={() => openModal(gv)}
                      className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                    >
                      <Edit size={16} />
                    </button>
                    <button 
                      onClick={() => handleDelete(gv.id)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!loading && filteredGv.length === 0 && (
              <tr>
                <td colSpan="5" className="px-6 py-10 text-center text-gray-400 text-sm italic">
                  Không tìm thấy giảng viên nào phù hợp.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* --- MODAL FORM --- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-8 shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-800">
                {editingGv ? 'Cập nhật giảng viên' : 'Thêm giảng viên mới'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>
            
            <form onSubmit={handleSave} className="space-y-4">
              {editingGv && (
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Mã hệ thống</label>
                  <input 
                    disabled
                    type="text" 
                    value={formData.id}
                    className="w-full px-4 py-2.5 bg-gray-100 border-none rounded-xl text-gray-500 text-sm font-semibold outline-none cursor-not-allowed"
                  />
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Họ và tên</label>
                <input 
                  required
                  type="text" 
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full px-4 py-2.5 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none text-sm"
                  placeholder="Ví dụ: Nguyễn Văn A"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Số điện thoại</label>
                <input 
                  type="text" 
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  className="w-full px-4 py-2.5 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none text-sm"
                  placeholder="0901 234 567"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Khoa trực thuộc</label>
                <select 
                  value={formData.khoaId}
                  onChange={(e) => setFormData({...formData, khoaId: e.target.value})}
                  className="w-full px-4 py-2.5 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none text-sm cursor-pointer"
                >
                  {khoaList.map(k => (
                    <option key={k.id} value={k.id}>{k.name}</option>
                  ))}
                  {khoaList.length === 0 && <option value="">Chưa có khoa nào trong hệ thống</option>}
                </select>
              </div>
              <button 
                type="submit" 
                className="w-full bg-[#5E5AE0] text-white py-3 rounded-xl font-bold hover:bg-[#4e4abf] transition-all flex items-center justify-center gap-2 mt-4"
              >
                <Save size={18} />
                {editingGv ? 'Lưu thay đổi' : 'Xác nhận thêm giảng viên'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuanlyGV;
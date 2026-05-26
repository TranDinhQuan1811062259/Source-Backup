import React, { useState, useEffect } from 'react';
import { Search, Plus, BookOpen, Edit, Trash2, Layers, X, Save } from 'lucide-react';

const QuanlyHocPhan = () => {
  // Cấu hình Base URL và API Key đồng bộ hệ thống Cloud
  const API_BASE_URL = 'https://mindx-mockup-server.vercel.app/api/resources';
  const API_KEY = '6a0b709f73e514bff7af8484';

  const [hocPhanData, setHocPhanData] = useState([]);
  const [khoaList, setKhoaList] = useState([]); // State lưu danh sách Khoa lấy từ Server
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);

  // State quản lý Modal và Form
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingHP, setEditingHP] = useState(null);
  const [formData, setFormData] = useState({ id: '', name: '', tinChi: 3, loai: 'Bắt buộc', khoa: '' });

  // Helper kích hoạt sự kiện đồng bộ chuông
  const triggerNotificationUpdate = () => {
    window.dispatchEvent(new Event('storage'));
    window.dispatchEvent(new Event('local-notifications-update'));
  };

  // 1. TẢI DANH SÁCH KHOA TỪ SERVER
  const fetchKhoaList = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/khoa?apiKey=${API_KEY}`);
      if (response.ok) {
        const result = await response.json();
        let actualKhoa = [];
        
        if (result && result.data && Array.isArray(result.data.data)) actualKhoa = result.data.data;
        else if (result && Array.isArray(result.data)) actualKhoa = result.data;
        else if (Array.isArray(result)) actualKhoa = result;

        const formattedKhoa = actualKhoa
          .map(k => k.name || k.tenKhoa)
          .filter(name => typeof name === 'string' && name.trim() !== "");

        const uniqueKhoa = [...new Set(formattedKhoa)];
        setKhoaList(uniqueKhoa);
        return uniqueKhoa;
      }
    } catch (error) {
      console.error("Lỗi kết nối API danh sách khoa:", error);
    }
    return [];
  };

  // 2. TẢI DANH SÁCH HỌC PHẦN TỪ SERVER
  const fetchHocPhan = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/hocphan?apiKey=${API_KEY}`);
      
      if (response.ok) {
        const result = await response.json();
        let actualData = [];
        
        if (result && result.data && Array.isArray(result.data.data)) actualData = result.data.data;
        else if (result && Array.isArray(result.data)) actualData = result.data;
        else if (Array.isArray(result)) actualData = result;

        const formattedData = actualData.map((hp, idx) => ({
          _dbId: hp._id || hp.id || `hp-db-${idx}`, 
          id: hp.id || `HP${100 + idx}`,           
          name: hp.name || "Chưa đặt tên học phần",
          tinChi: Number(hp.tinChi) || 3,
          loai: hp.loai || "Bắt buộc",
          khoa: hp.khoa || "Công nghệ thông tin"
        }));

        setHocPhanData(formattedData);
      }
    } catch (error) {
      console.error("Lỗi kết nối API học phần:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initData = async () => {
      await fetchKhoaList();
      await fetchHocPhan();
    };
    initData();
  }, []);

  // 3. CHỨC NĂNG XÓA HỌC PHẦN (Đã tích hợp chuông báo)
  const handleDelete = async (dbId) => {
    if (!dbId) return;
    const targetHp = hocPhanData.find(h => h._dbId === dbId);
    const hpName = targetHp ? targetHp.name : "Học phần";

    if (window.confirm(`Bạn có chắc chắn muốn xóa học phần [ ${hpName} ] này? Hành động này không thể hoàn tác.`)) {
      try {
        const response = await fetch(`${API_BASE_URL}/hocphan/${dbId}?apiKey=${API_KEY}`, {
          method: 'DELETE'
        });
        if (response.ok) {
          alert("Xóa học phần thành công!");

          // Ghi nhận thông báo vào chuông
          const currentNotifs = JSON.parse(localStorage.getItem('edumin_notifications') || '[]');
          const deleteNotification = {
            id: Date.now(),
            title: "Xóa học phần",
            content: `Học phần môn [ ${hpName} ] đã bị gỡ khỏi cấu trúc chương trình đào tạo.`,
            time: "Vừa xong",
            type: "warning",
            isRead: false
          };
          localStorage.setItem('edumin_notifications', JSON.stringify([deleteNotification, ...currentNotifs]));
          triggerNotificationUpdate();

          fetchHocPhan();
        } else {
          alert("Lỗi từ Server! Không thể xóa học phần này.");
        }
      } catch (error) {
        console.error("Lỗi hệ thống khi xóa học phần:", error);
      }
    }
  };

  const openModal = (hp = null) => {
    const defaultKhoa = khoaList.length > 0 ? khoaList[0] : 'Công nghệ thông tin';

    if (hp) {
      setEditingHP(hp);
      setFormData({
        id: hp.id,
        name: hp.name,
        tinChi: hp.tinChi,
        loai: hp.loai,
        khoa: hp.khoa || defaultKhoa
      });
    } else {
      setEditingHP(null);
      const autoCode = "HP" + Math.floor(100 + Math.random() * 900);
      setFormData({ 
        id: autoCode, 
        name: '', 
        tinChi: 3, 
        loai: 'Bắt buộc', 
        khoa: defaultKhoa
      });
    }
    setIsModalOpen(true);
  };

  // 5. CHỨC NĂNG LƯU DỮ LIỆU (POST / PUT)
  const handleSave = async (e) => {
    e.preventDefault();
    const currentNotifs = JSON.parse(localStorage.getItem('edumin_notifications') || '[]');

    const payload = {
      id: formData.id,
      name: formData.name,
      tinChi: Number(formData.tinChi),
      loai: formData.loai,
      khoa: formData.khoa
    };

    try {
      if (editingHP) {
        // TRƯỜNG HỢP: PUT (SỬA)
        const response = await fetch(`${API_BASE_URL}/hocphan/${editingHP._dbId}?apiKey=${API_KEY}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (response.ok) {
          alert("Cập nhật thông tin học phần thành công!");

          const updateNotification = {
            id: Date.now(),
            title: "Cập nhật học phần",
            content: `Học phần môn [ ${formData.name} ] vừa được điều chỉnh nội dung / số tín chỉ.`,
            time: "Vừa xong",
            type: "info",
            isRead: false
          };
          localStorage.setItem('edumin_notifications', JSON.stringify([updateNotification, ...currentNotifs]));
          triggerNotificationUpdate();

          fetchHocPhan();
        } else {
          alert("Không thể cập nhật học phần lên Server.");
        }
      } else {
        // TRƯỜNG HỢP: POST (THÊM MỚI)
        const response = await fetch(`${API_BASE_URL}/hocphan?apiKey=${API_KEY}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (response.ok) {
          alert("Thêm học phần mới thành công!");

          const newNotification = {
            id: Date.now(),
            title: "Môn học mới",
            content: `Môn học mới [ ${formData.name} ] (${formData.tinChi} tín chỉ) đã được thêm vào hệ thống quản lý.`,
            time: "Vừa xong",
            type: "user",
            isRead: false
          };
          localStorage.setItem('edumin_notifications', JSON.stringify([newNotification, ...currentNotifs]));
          triggerNotificationUpdate();

          fetchHocPhan();
        } else {
          alert("Thêm học phần mới thất bại.");
        }
      }
      setIsModalOpen(false);
    } catch (error) {
      console.error("Lỗi xử lý API lưu học phần:", error);
      alert("Mất kết nối tới Cloud Server.");
    }
  };

  const filteredHocPhan = hocPhanData.filter(hp => 
    hp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    hp.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Quản lý Học phần</h2>
          <p className="text-sm text-gray-500">Dữ liệu học phần trực tuyến liên thông dữ liệu hệ thống</p>
        </div>
        <div className="flex items-center gap-4">
          <NotificationBell /> {/* <-- Thêm nút Chuông thông báo hiển thị tại đây */}
          <button 
            onClick={() => openModal()}
            className="flex items-center gap-2 bg-[#5E5AE0] text-white px-5 py-2.5 rounded-xl font-semibold hover:bg-[#4e4abf] transition-all shadow-lg shadow-indigo-100"
          >
            <Plus size={20} />
            Thêm học phần mới
          </button>
        </div>
      </div>

      {/* Table Content */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
        <div className="p-5 border-b border-gray-50 flex gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Tìm tên học phần, mã môn..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-indigo-100 outline-none"
            />
          </div>
        </div>

        <table className="w-full text-left">
          <thead>
            <tr className="bg-gray-50/50">
              <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Mã HP</th>
              <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Tên Học Phần</th>
              <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Số Tín Chỉ</th>
              <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Loại HP</th>
              <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {loading ? (
              <tr>
                <td colSpan="5" className="px-6 py-10 text-center text-gray-400 text-sm animate-pulse">
                  Đang đồng bộ danh sách học phần từ Cloud Server...
                </td>
              </tr>
            ) : filteredHocPhan.map((hp) => (
              <tr key={hp._dbId} className="hover:bg-gray-50/50 transition-all group">
                <td className="px-6 py-4 text-sm font-bold text-indigo-600">{hp.id}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-orange-50 text-orange-500 rounded-lg flex items-center justify-center group-hover:bg-orange-500 group-hover:text-white transition-colors">
                      <BookOpen size={16} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-700">{hp.name}</p>
                      <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wide mt-0.5">{hp.khoa}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-1.5">
                    <Layers size={14} className="text-gray-400" />
                    <span className="text-sm font-bold text-gray-700">{hp.tinChi}</span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase ${
                    hp.loai === 'Bắt buộc' 
                    ? 'bg-blue-50 text-blue-600' 
                    : 'bg-purple-50 text-purple-600'
                  }`}>
                    {hp.loai}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex justify-end gap-2">
                    <button onClick={() => openModal(hp)} className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors">
                      <Edit size={16} />
                    </button>
                    <button onClick={() => handleDelete(hp._dbId)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!loading && filteredHocPhan.length === 0 && (
              <tr>
                <td colSpan="5" className="px-6 py-10 text-center text-gray-400 text-sm italic">
                  Không tìm thấy học phần nào phù hợp.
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
                {editingHP ? 'Sửa thông tin học phần' : 'Thêm học phần mới'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>
            
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Mã Học Phần</label>
                <input 
                  required
                  disabled={editingHP ? true : false}
                  type="text" 
                  value={formData.id}
                  onChange={(e) => setFormData({...formData, id: e.target.value})}
                  className={`w-full px-4 py-2.5 border-none rounded-xl text-sm font-semibold outline-none ${
                    editingHP ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : 'bg-gray-50 focus:ring-2 focus:ring-indigo-100 text-gray-700'
                  }`}
                  placeholder="Ví dụ: HP101"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Tên học phần</label>
                <input 
                  required
                  type="text" 
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full px-4 py-2.5 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none text-sm font-medium"
                  placeholder="Nhập tên môn học..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Số tín chỉ</label>
                  <input 
                    required
                    type="number" 
                    min="1"
                    max="10"
                    value={formData.grid} // sửa lại từ tinChi cho đúng state hoặc dùng formData.tinChi
                    value={formData.tinChi}
                    onChange={(e) => setFormData({...formData, tinChi: parseInt(e.target.value) || 0})}
                    className="w-full px-4 py-2.5 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none text-sm font-semibold text-gray-700"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Loại HP</label>
                  <select 
                    value={formData.loai}
                    onChange={(e) => setFormData({...formData, loai: e.target.value})}
                    className="w-full px-4 py-2.5 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none text-sm font-medium cursor-pointer"
                  >
                    <option value="Bắt buộc">Bắt buộc</option>
                    <option value="Tự chọn">Tự chọn</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Khoa quản lý</label>
                <select 
                  value={formData.khoa}
                  onChange={(e) => setFormData({...formData, khoa: e.target.value})}
                  className="w-full px-4 py-2.5 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none text-sm font-medium cursor-pointer text-gray-700"
                >
                  {khoaList.length > 0 ? (
                    khoaList.map((tenKhoa, idx) => (
                      <option key={idx} value={tenKhoa}>
                        {tenKhoa}
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="Công nghệ thông tin">Công nghệ thông tin</option>
                      <option value="Kinh tế">Kinh tế</option>
                      <option value="Ngôn ngữ Anh">Ngôn ngữ Anh</option>
                    </>
                  )}
                </select>
              </div>

              <button 
                type="submit" 
                className="w-full bg-[#5E5AE0] text-white py-3 rounded-xl font-bold hover:bg-[#4e4abf] transition-all flex items-center justify-center gap-2 mt-4"
              >
                <Save size={18} />
                {editingHP ? 'Lưu thay đổi' : 'Xác nhận tạo môn'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuanlyHocPhan;
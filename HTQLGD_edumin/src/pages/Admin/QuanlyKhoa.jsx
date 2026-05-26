import React, { useState, useEffect } from 'react';
import { Search, Plus, School, Edit3, Trash2, Calendar, X, Save, Award } from 'lucide-react';

const QuanlyKhoa = () => {
  // Cấu hình Base URL và API Key đồng bộ với hệ thống dữ liệu chung
  const API_BASE_URL = 'https://mindx-mockup-server.vercel.app/api/resources';
  const API_KEY = '6a0b709f73e514bff7af8484';

  const [khoaData, setKhoaData] = useState([]);
  const [gvList, setGvList] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingKhoa, setEditingKhoa] = useState(null);
  
  // Form dữ liệu cốt lõi phục vụ API
  const [formData, setFormData] = useState({ id: '', name: '', ngayThanhLap: '' });

  // 1. Tải dữ liệu ban đầu từ API (Khoa và Giảng viên) để map quan hệ chéo
  const fetchAllData = async () => {
    try {
      setLoading(true);
      const [resKhoa, resGv] = await Promise.all([
        fetch(`${API_BASE_URL}/khoa?apiKey=${API_KEY}`),
        fetch(`${API_BASE_URL}/giangvien?apiKey=${API_KEY}`)
      ]);

      // Trích xuất dữ liệu an toàn cho Khoa (Chống sập dữ liệu 3 lớp)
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

      // Trích xuất dữ liệu an toàn cho Giảng viên 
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

      // Định dạng chuẩn cấu trúc mảng Khoa khớp React render định danh
      const formattedKhoa = finalKhoa.map((k, index) => ({
        id: k._id || k.id || `khoa-id-${index}`,
        name: k.name || "Khoa chưa đặt tên",
        truongKhoaId: k.truongKhoaId || "",
        ngayThanhLap: k.ngayThanhLap || "Chưa thiết lập"
      }));

      // Định dạng chuẩn cấu trúc mảng Giảng viên
      const formattedGv = finalGv.map((gv, index) => ({
        id: gv._id || gv.id || `gv-id-${index}`,
        name: gv.name || "Chưa rõ danh tính"
      }));

      setKhoaData(formattedKhoa);
      setGvList(formattedGv);
    } catch (error) {
      console.error("Lỗi khi kết nối dữ liệu Khoa & Giảng viên:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // Hàm tìm tên Trưởng khoa động dựa trên ID giảng viên để hiển thị lên bảng
  const getTruongKhoaName = (truongKhoaId) => {
    if (!truongKhoaId) return "Chưa bổ nhiệm";
    const gv = gvList.find(g => g.id === truongKhoaId);
    return gv ? gv.name : "Chưa bổ nhiệm (Mã lỗi hoặc GV bị xóa)";
  };

  // 2. Xử lý Xóa Khoa qua API
  const handleDelete = async (apiId) => {
    if (!apiId) {
      alert("Không tìm thấy ID định danh của khoa để xóa!");
      return;
    }
    if (window.confirm("Bạn có chắc chắn muốn xóa khoa này? Toàn bộ dữ liệu phân bổ lớp và nhân sự liên quan có thể bị ảnh hưởng trên Server.")) {
      try {
        const response = await fetch(`${API_BASE_URL}/khoa/${apiId}?apiKey=${API_KEY}`, {
          method: 'DELETE'
        });
        if (response.ok) {
          alert("Xóa khoa thành công khỏi hệ thống!");
          fetchAllData(); // Đồng bộ ngay lập tức danh sách mới nhất từ server
        } else {
          alert("Không thể xóa khoa này trên Server.");
        }
      } catch (error) {
        console.error("Lỗi khi gửi yêu cầu xóa khoa:", error);
      }
    }
  };

  const openModal = (khoa = null) => {
    if (khoa) {
      setEditingKhoa(khoa);
      setFormData({
        id: khoa.id,
        name: khoa.name,
        ngayThanhLap: khoa.ngayThanhLap
      });
    } else {
      setEditingKhoa(null);
      // Khi thêm mới, mã hệ thống thật sẽ do server tự sinh ngẫu nhiên
      setFormData({ 
        id: '', 
        name: '', 
        ngayThanhLap: new Date().toLocaleDateString('vi-VN') 
      });
    }
    setIsModalOpen(true);
  };

  // 3. Xử lý Thêm mới / Cập nhật Khoa qua API
  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingKhoa) {
        // TRƯỜNG HỢP: CẬP NHẬT KHOA CŨ (PUT)
        const payload = {
          name: formData.name,
          ngayThanhLap: formData.ngayThanhLap,
          truongKhoaId: editingKhoa.truongKhoaId || "" // Giữ nguyên ID Trưởng khoa cũ
        };

        const response = await fetch(`${API_BASE_URL}/khoa/${formData.id}?apiKey=${API_KEY}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (response.ok) {
          alert("Cập nhật thông tin khoa thành công!");
          fetchAllData();
        } else {
          alert("Cập nhật thất bại từ phía API Server.");
        }
      } else {
        // TRƯỜNG HỢP: THÊM KHOA MỚI TOÀN BỘ (POST)
        const payload = {
          name: formData.name,
          ngayThanhLap: formData.ngayThanhLap,
          truongKhoaId: "" // Khoa mới khởi tạo chưa chỉ định ai làm trưởng khoa
        };

        const response = await fetch(`${API_BASE_URL}/khoa?apiKey=${API_KEY}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (response.ok) {
          alert("Thêm khoa mới lên server thành công!");
          fetchAllData();
        } else {
          alert("Thêm khoa mới thất bại, vui lòng kiểm tra lại kết nối.");
        }
      }
      setIsModalOpen(false);
    } catch (error) {
      console.error("Lỗi khi xử lý lưu dữ liệu khoa:", error);
      alert("Đã xảy ra lỗi hệ thống, không thể lưu dữ liệu.");
    }
  };

  // Hàm lọc danh sách dựa trên ô tìm kiếm dữ liệu thô an toàn
  const filteredKhoa = (Array.isArray(khoaData) ? khoaData : []).filter(k => {
    if (!k) return false;
    const khoaName = k.name ? String(k.name).toLowerCase() : "";
    const khoaId = k.id ? String(k.id).toLowerCase() : "";
    const search = searchTerm.toLowerCase().trim();
    return khoaName.includes(search) || khoaId.includes(search);
  });

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Danh sách khoa</h2>
          <p className="text-sm text-gray-500">Dữ liệu được quản lý và đồng bộ thời gian thực qua Cloud API</p>
        </div>
        <button 
          onClick={() => openModal()}
          className="flex items-center gap-2 bg-[#5E5AE0] text-white px-5 py-2.5 rounded-xl font-semibold hover:bg-[#4e4abf] transition-all shadow-lg shadow-indigo-100"
        >
          <Plus size={20} />
          Thêm khoa mới
        </button>
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
        <div className="p-5 border-b border-gray-50">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm tên khoa hoặc mã khoa..." 
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-indigo-100 outline-none"
            />
          </div>
        </div>

        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50/50">
              <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Mã Hệ Thống</th>
              <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Tên Khoa</th>
              <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Trưởng Khoa</th>
              <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {loading ? (
              <tr>
                <td colSpan="4" className="px-6 py-10 text-center text-gray-400 text-sm animate-pulse">
                  Đang tải dữ liệu cấu trúc Khoa từ Server...
                </td>
              </tr>
            ) : filteredKhoa.map((k) => (
              <tr key={k.id} className="hover:bg-gray-50/50 transition-colors group">
                <td className="px-6 py-4 text-xs font-bold text-indigo-600 truncate max-w-30">{k.id}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                      <School size={16} />
                    </div>
                    <span className="text-sm font-semibold text-gray-700">{k.name}</span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <Award size={16} className={k.truongKhoaId ? "text-amber-500" : "text-gray-300"} />
                    <p className={`text-sm font-medium ${k.truongKhoaId ? 'text-gray-700' : 'text-red-400 font-normal italic'}`}>
                      {getTruongKhoaName(k.truongKhoaId)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-gray-400 mt-0.5">
                    <Calendar size={10} />
                    <span>Thành lập: {k.ngayThanhLap}</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex justify-end gap-2">
                    <button 
                      onClick={() => openModal(k)}
                      className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                    >
                      <Edit3 size={16} />
                    </button>
                    <button 
                      onClick={() => handleDelete(k.id)}
                      className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!loading && filteredKhoa.length === 0 && (
              <tr>
                <td colSpan="4" className="text-center py-10 text-sm text-gray-400 italic">
                  Không tìm thấy khoa nào trùng khớp.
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
                {editingKhoa ? 'Cập nhật thông tin khoa' : 'Thêm khoa mới'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>
            
            <form onSubmit={handleSave} className="space-y-4">
              {editingKhoa && (
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Mã định danh hệ thống</label>
                  <input 
                    disabled
                    type="text" 
                    value={formData.id}
                    className="w-full px-4 py-2.5 bg-gray-100 border-none rounded-xl text-gray-500 text-sm font-semibold outline-none cursor-not-allowed"
                  />
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Tên khoa</label>
                <input 
                  required
                  type="text" 
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full px-4 py-2.5 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none text-sm"
                  placeholder="Ví dụ: Công nghệ thông tin"
                />
              </div>
              
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Ngày thành lập</label>
                <input 
                  required
                  type="text" 
                  value={formData.ngayThanhLap}
                  onChange={(e) => setFormData({...formData, ngayThanhLap: e.target.value})}
                  className="w-full px-4 py-2.5 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none text-sm"
                  placeholder="Ví dụ: 20/05/2010"
                />
              </div>

              <button 
                type="submit" 
                className="w-full bg-[#5E5AE0] text-white py-3 rounded-xl font-bold hover:bg-[#4e4abf] transition-all flex items-center justify-center gap-2 mt-4"
              >
                <Save size={18} />
                {editingKhoa ? 'Lưu thay đổi' : 'Xác nhận thêm khoa'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuanlyKhoa;
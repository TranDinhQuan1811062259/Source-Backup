import React, { useState, useEffect } from 'react';
import { Search, Plus, Filter, Download, Edit, Trash2, X, Save, GraduationCap } from 'lucide-react';

const QuanlySV = () => {
  // Cấu hình chính xác Base URL và API Key theo hệ thống Mockup Server MindX mới
  const API_BASE_URL = 'https://mindx-mockup-server.vercel.app/api/resources';
  const API_KEY = '6a0b709f73e514bff7af8484'; 

  const [svData, setSvData] = useState([]);
  const [lopList, setLopList] = useState([]); // State lưu danh sách lớp học để chọn
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("Tất cả");
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSv, setEditingSv] = useState(null); 
  const [formData, setFormData] = useState({ id: '', maSV: '', name: '', lop: '', status: 'Đang học' });

  // 1. LẤY ĐỒNG THỜI DANH SÁCH SINH VIÊN VÀ LỚP HỌC TỪ SERVER
  const fetchData = async () => {
    try {
      setLoading(true);
      const [resSv, resLop] = await Promise.all([
        fetch(`${API_BASE_URL}/sinhvien?apiKey=${API_KEY}`),
        fetch(`${API_BASE_URL}/lop?apiKey=${API_KEY}`)
      ]);
      
      // Xử lý bóc tách dữ liệu Sinh viên
      let actualSvData = [];
      if (resSv.ok) {
        const result = await resSv.json();
        if (result && result.data && Array.isArray(result.data.data)) actualSvData = result.data.data;
        else if (result && Array.isArray(result.data)) actualSvData = result.data;
        else if (Array.isArray(result)) actualSvData = result;
      }

      // Xử lý bóc tách dữ liệu Lớp học
      let actualLopData = [];
      if (resLop.ok) {
        const resultLop = await resLop.json();
        if (resultLop && resultLop.data && Array.isArray(resultLop.data.data)) actualLopData = resultLop.data.data;
        else if (resultLop && Array.isArray(resultLop.data)) actualLopData = resultLop.data;
        else if (Array.isArray(resultLop)) actualLopData = resultLop;
      }

      // Chuẩn hóa danh sách lớp học
      const formattedLop = actualLopData.map((l, idx) => ({
        id: l._id || l.id || `lop-id-${idx}`,
        name: l.name || "Lớp chưa đặt tên"
      }));
      setLopList(formattedLop);

      // CHUẨN HÓA DỮ LIỆU SINH VIÊN
      const formattedSv = actualSvData.map((sv, index) => ({
        id: sv._id || sv.id || `temp-${index}`, 
        maSV: sv.maSV || "Chưa cấp",
        name: sv.name || "Nội dung trống",
        lop: sv.lop || "---", // Lưu ID lớp hoặc text tên lớp cũ
        status: sv.status || "Đang học"
      }));
      
      setSvData(formattedSv);
    } catch (error) {
      console.error("Lỗi kết nối API liên thông sinh viên:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Hàm ánh xạ: Hiển thị tên lớp (Hỗ trợ cả text cũ lẫn ID mới)
  const renderLopName = (lopField) => {
    if (!lopField || lopField === "---") return "Chưa xếp lớp";
    const matchLop = lopList.find(l => l.id === lopField);
    return matchLop ? matchLop.name : lopField;
  };

  // 2. CHỨC NĂNG XUẤT FILE EXCEL (CSV)
  const handleExportExcel = () => {
    const safeData = Array.isArray(svData) ? svData : [];
    if (safeData.length === 0) {
      alert("Không có dữ liệu để xuất file!");
      return;
    }
    const headers = ["MSSV,Ten Sinh Vien,Lop,Trang Thai\n"];
    const rows = safeData.map(sv => `${sv.maSV},${sv.name},${renderLopName(sv.lop)},${sv.status}\n`);
    const blob = new Blob([headers, ...rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "Danh_Sach_Sinh_Vien.csv");
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 3. CHỨC NĂNG XÓA SINH VIÊN
  const handleDelete = async (dbId) => {
    if (!dbId) {
      alert("Không tìm thấy ID định danh hệ thống để xóa!");
      return;
    }
    if (window.confirm("Bạn có chắc muốn xóa sinh viên này khỏi danh sách?")) {
      try {
        const response = await fetch(`${API_BASE_URL}/sinhvien/${dbId}?apiKey=${API_KEY}`, {
          method: 'DELETE'
        });
        if (response.ok) {
          alert("Xóa sinh viên thành công!");
          fetchData(); 
        } else {
          alert("Xóa sinh viên thất bại từ phía server.");
        }
      } catch (error) {
        console.error("Lỗi khi xóa sinh viên:", error);
      }
    }
  };

  // 4. ĐIỀU KHIỂN ĐÓNG MỞ MODAL FORM
  const openModal = (sv = null) => {
    if (sv) {
      setEditingSv(sv);
      setFormData({
        id: sv.id,      
        maSV: sv.maSV,   
        name: sv.name,
        lop: sv.lop, 
        status: sv.status
      });
    } else {
      const autoId = "SV" + Math.floor(100000 + Math.random() * 900000);
      setEditingSv(null);
      setFormData({ 
        id: '', 
        maSV: autoId, 
        name: '', 
        lop: lopList[0]?.id || '', 
        status: 'Đang học' 
      });
    }
    setIsModalOpen(true);
  };

  // 5. CHỨC NĂNG LƯU (THÊM MỚI HOẶC SỬA)
  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.lop) {
      alert("Vui lòng chọn lớp học học chính khóa cho sinh viên!");
      return;
    }

    try {
      const payload = {
        maSV: formData.maSV, 
        name: formData.name,
        lop: formData.lop, // Gửi ID lớp lên trường 'lop' của server
        status: formData.status
      };

      if (editingSv) {
        const targetId = formData.id || editingSv.id;
        const response = await fetch(`${API_BASE_URL}/sinhvien/${targetId}?apiKey=${API_KEY}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        
        if (response.ok) {
          setIsModalOpen(false);
          alert("Cập nhật thông tin sinh viên thành công!");
          fetchData();
        } else {
          alert("Không thể cập nhật thông tin lên Server.");
        }
      } else {
        const response = await fetch(`${API_BASE_URL}/sinhvien?apiKey=${API_KEY}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        
        if (response.ok) {
          setIsModalOpen(false);
          alert("Thêm sinh viên mới thành công!");
          fetchData(); 
        } else {
          alert("Không thể thêm sinh viên lên Server.");
        }
      }
    } catch (error) {
      console.error("Lỗi xử lý API sinh viên học vị:", error);
      alert("Kết nối Server thất bại.");
    }
  };

  // 6. LOGIC LỌC VÀ TÌM KIẾM TRÊN GIAO DIỆN
  const filteredSv = (Array.isArray(svData) ? svData : []).filter(sv => {
    if (!sv) return false;
    const svName = sv.name ? String(sv.name).toLowerCase().trim() : "";
    const svCode = sv.maSV ? String(sv.maSV).toLowerCase().trim() : "";
    const search = searchTerm.toLowerCase().trim();

    const matchesSearch = search === "" || svName.includes(search) || svCode.includes(search);
    const currentStatus = (sv.status || "đang học").toLowerCase().trim();
    const targetStatus = statusFilter.toLowerCase().trim();
    const matchesStatus = statusFilter === "Tất cả" || currentStatus === targetStatus;
    
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Quản lý Sinh viên</h2>
          <p className="text-sm text-gray-500">Dữ liệu kết nối liên thông trực tiếp danh sách lớp học hệ thống</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={handleExportExcel}
            className="flex items-center gap-2 bg-white border border-gray-200 text-gray-600 px-4 py-2.5 rounded-xl font-semibold hover:bg-gray-50 transition-all"
          >
            <Download size={18} /> Xuất Excel
          </button>
          
          <button 
            onClick={() => openModal()}
            className="flex items-center gap-2 bg-[#5E5AE0] text-white px-5 py-2.5 rounded-xl font-semibold hover:bg-[#4e4abf] transition-all shadow-lg shadow-indigo-100"
          >
            <Plus size={20} /> Thêm sinh viên
          </button>
        </div>
      </div>

      {/* Thanh Tìm kiếm & Bộ Lọc */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
        <div className="p-5 border-b border-gray-50 flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Tìm MSSV, tên sinh viên..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-indigo-100 outline-none" 
            />
          </div>
          
          <div className="relative flex items-center bg-gray-50 rounded-xl px-3 hover:bg-gray-100 transition-colors">
            <Filter size={18} className="text-gray-500 pointer-events-none mr-1" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent border-none text-gray-500 text-sm focus:ring-0 outline-none pr-6 pl-1 py-2 cursor-pointer font-medium appearance-none"
            >
              <option value="Tất cả">Tất cả trạng thái</option>
              <option value="Đang học">Đang học</option>
              <option value="Bảo lưu">Bảo lưu</option>
              <option value="Đã tốt nghiệp">Đã tốt nghiệp</option>
            </select>
          </div>
        </div>

        {/* Bảng Danh Sách */}
        <table className="w-full text-left">
          <thead>
            <tr className="bg-gray-50/50">
              <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">MSSV</th>
              <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Tên Sinh Viên</th>
              <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Lớp hành chính</th>
              <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Trạng thái</th>
              <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {loading ? (
              <tr>
                <td colSpan="5" className="px-6 py-10 text-center text-gray-400 text-sm animate-pulse">
                  Đang tải danh sách sinh viên tích hợp...
                </td>
              </tr>
            ) : filteredSv.map((sv) => (
              <tr key={sv.id} className="hover:bg-gray-50/50 transition-colors group">
                <td className="px-6 py-4 text-sm font-bold text-indigo-600">{sv.maSV}</td>
                <td className="px-6 py-4 text-sm font-semibold text-gray-700">{sv.name}</td>
                <td className="px-6 py-4 text-sm text-gray-600 font-medium">
                  <div className="flex items-center gap-1.5">
                    <GraduationCap size={15} className="text-gray-400 group-hover:text-indigo-500 transition-colors" />
                    {renderLopName(sv.lop)}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase ${
                    (sv.status.toLowerCase().includes('học') || sv.status.toLowerCase().includes('hoc')) ? 'bg-green-50 text-green-600' : 
                    (sv.status.toLowerCase().includes('lưu') || sv.status.toLowerCase().includes('luu')) ? 'bg-orange-50 text-orange-600' : 
                    'bg-blue-50 text-blue-600'
                  }`}>
                    {sv.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex justify-end gap-2">
                    <button onClick={() => openModal(sv)} className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors">
                      <Edit size={16} />
                    </button>
                    <button onClick={() => handleDelete(sv.id)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!loading && filteredSv.length === 0 && (
              <tr>
                <td colSpan="5" className="px-6 py-10 text-center text-gray-400 text-sm italic">
                  Không tìm thấy sinh viên nào phù hợp với bộ lọc.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* --- FORM MODAL THÊM / SỬA --- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-8 shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-800">
                {editingSv ? 'Cập nhật sinh viên' : 'Thêm sinh viên mới'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>
            
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Mã MSSV Hiển Thị</label>
                <input 
                  disabled
                  type="text" 
                  value={formData.maSV}
                  className="w-full px-4 py-2.5 bg-gray-100 border-none rounded-xl text-gray-500 text-sm font-semibold outline-none cursor-not-allowed"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Tên Sinh Viên</label>
                <input 
                  required
                  type="text" 
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full px-4 py-2.5 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none text-sm font-medium"
                  placeholder="Nhập tên sinh viên..."
                />
              </div>

              <div>
                <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Lớp học hành chính</label>
                <select 
                  required
                  value={formData.lop}
                  onChange={(e) => setFormData({...formData, lop: e.target.value})}
                  className="w-full px-4 py-2.5 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none text-sm font-medium cursor-pointer"
                >
                  {lopList.length === 0 ? (
                    <option value="">(Chưa có dữ liệu lớp học, vui lòng tạo lớp trước)</option>
                  ) : (
                    lopList.map(l => (
                      <option key={l.id} value={l.id}>{l.name}</option>
                    ))
                  )}
                </select>
                {editingSv && !lopList.some(l => l.id === formData.lop) && formData.lop !== "" && (
                  <p className="text-[10px] text-amber-500 mt-1 font-medium">
                    * Lớp cũ của SV này là chuỗi tự nhập: "{formData.lop}". Hãy chọn lớp mới trong danh sách để chuẩn hóa dữ liệu.
                  </p>
                )}
              </div>
              
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Trạng thái</label>
                <select 
                  value={formData.status}
                  onChange={(e) => setFormData({...formData, status: e.target.value})}
                  className="w-full px-4 py-2.5 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none text-sm font-medium cursor-pointer"
                >
                  <option value="Đang học">Đang học</option>
                  <option value="Bảo lưu">Bảo lưu</option>
                  <option value="Đã tốt nghiệp">Đã tốt nghiệp</option>
                </select>
              </div>

              <button 
                type="submit" 
                className="w-full bg-[#5E5AE0] text-white py-3 rounded-xl font-bold hover:bg-[#4e4abf] transition-all flex items-center justify-center gap-2 mt-4"
              >
                <Save size={18} />
                {editingSv ? 'Lưu thay đổi' : 'Thêm vào danh sách'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuanlySV;
import React, { useState, useEffect } from 'react';
import { Search, Plus, GraduationCap, Edit3, Trash2, Calendar, X, Save, Users, Layers, Clock, ToggleLeft, ToggleRight } from 'lucide-react';

const QuanlyLop = () => {
  const API_BASE_URL = 'https://mindx-mockup-server.vercel.app/api/resources';
  const API_KEY = '6a0b709f73e514bff7af8484';

  const [lopData, setLopData] = useState([]);
  const [khoaList, setKhoaList] = useState([]);
  const [gvList, setGvList] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLop, setEditingLop] = useState(null);

  const initialSchedule = {
    "Thứ 2": Array(10).fill(false),
    "Thứ 3": Array(10).fill(false),
    "Thứ 4": Array(10).fill(false),
    "Thứ 5": Array(10).fill(false),
    "Thứ 6": Array(10).fill(false),
    "Thứ 7": Array(10).fill(false),
    "Chủ Nhật": Array(10).fill(false),
  };

  const [formData, setFormData] = useState({ 
    id: '', 
    name: '', 
    khoaId: '', 
    giangVienId: '', 
    nienKhoa: '', 
    status: 'active', 
    lichHoc: initialSchedule 
  });

  const parseLichHoc = (lichHocRaw) => {
    try {
      if (!lichHocRaw) return initialSchedule;
      if (typeof lichHocRaw === 'string' && (lichHocRaw.startsWith('{') || lichHocRaw.startsWith('['))) {
        return JSON.parse(lichHocRaw);
      }
      if (typeof lichHocRaw === 'object') return lichHocRaw;
      
      const fallbackSchedule = JSON.parse(JSON.stringify(initialSchedule));
      if (lichHocRaw.includes("2")) fallbackSchedule["Thứ 2"] = [true, true, true, false, false, false, false, false, false, false];
      if (lichHocRaw.includes("4")) fallbackSchedule["Thứ 4"] = [true, true, true, false, false, false, false, false, false, false];
      if (lichHocRaw.includes("6")) fallbackSchedule["Thứ 6"] = [true, true, true, false, false, false, false, false, false, false];
      return fallbackSchedule;
    } catch (e) {
      return initialSchedule;
    }
  };

  const renderScheduleText = (lichHocObj) => {
    const activeDays = [];
    Object.keys(lichHocObj).forEach(day => {
      const hasSlots = lichHocObj[day].some(isSubscribed => isSubscribed);
      if (hasSlots) {
        activeDays.push(day);
      }
    });
    return activeDays.length > 0 ? activeDays.join(', ') : "Chưa xếp lịch";
  };

  const fetchAllData = async () => {
    try {
      setLoading(true);
      const [resLop, resKhoa, resGv] = await Promise.all([
        fetch(`${API_BASE_URL}/lop?apiKey=${API_KEY}`),
        fetch(`${API_BASE_URL}/khoa?apiKey=${API_KEY}`),
        fetch(`${API_BASE_URL}/giangvien?apiKey=${API_KEY}`)
      ]);

      let finalLop = [];
      if (resLop.ok) {
        const resultLop = await resLop.json();
        if (resultLop && resultLop.data && Array.isArray(resultLop.data.data)) finalLop = resultLop.data.data;
        else if (resultLop && Array.isArray(resultLop.data)) finalLop = resultLop.data;
        else if (Array.isArray(resultLop)) finalLop = resultLop;
      }

      let finalKhoa = [];
      if (resKhoa.ok) {
        const resultKhoa = await resKhoa.json();
        if (resultKhoa && resultKhoa.data && Array.isArray(resultKhoa.data.data)) finalKhoa = resultKhoa.data.data;
        else if (resultKhoa && Array.isArray(resultKhoa.data)) finalKhoa = resultKhoa.data;
        else if (Array.isArray(resultKhoa)) finalKhoa = resultKhoa;
      }

      let finalGv = [];
      if (resGv.ok) {
        const resultGv = await resGv.json();
        if (resultGv && resultGv.data && Array.isArray(resultGv.data.data)) finalGv = resultGv.data.data;
        else if (resultGv && Array.isArray(resultGv.data)) finalGv = resultGv.data;
        else if (Array.isArray(resultGv)) finalGv = resultGv;
      }

      const formattedKhoa = finalKhoa.map((k, idx) => ({ id: k._id || k.id || `khoa-id-${idx}`, name: k.name || "Khoa không tên" }));
      const formattedGv = finalGv.map((gv, idx) => ({ id: gv._id || gv.id || `gv-id-${idx}`, name: gv.name || "Giảng viên khuyết danh" }));
      
      setKhoaList(formattedKhoa);
      setGvList(formattedGv);

      const formattedLop = finalLop.map((l, idx) => ({
        id: l._id || l.id || `lop-id-${idx}`,
        customId: l.id || `LH${100 + idx}`, 
        name: l.name || "Lớp chưa đặt tên",
        khoaId: l.khoaId || "",
        giangVienId: l.giangVienId || "",
        nienKhoa: l.nienKhoa || "Chưa rõ khóa",
        status: l.status || "active", 
        lichHoc: parseLichHoc(l.lichHoc)
      }));

      setLopData(formattedLop);
    } catch (error) {
      console.error("Lỗi khi kết nối dữ liệu liên thông lớp học:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const getKhoaName = (khoaId) => {
    const khoa = khoaList.find(k => k.id === khoaId);
    return khoa ? khoa.name : "Chưa phân khoa";
  };

  const getGvName = (gvId) => {
    const gv = gvList.find(g => g.id === gvId);
    return gv ? gv.name : "Chưa bổ nhiệm Cố vấn";
  };

  const toggleStatus = async (lop) => {
    const nextStatus = lop.status === 'active' ? 'inactive' : 'active';
    const payload = {
      id: lop.customId,
      name: lop.name,
      khoaId: lop.khoaId,
      giangVienId: lop.giangVienId,
      nienKhoa: lop.nienKhoa,
      status: nextStatus,
      lichHoc: typeof lop.lichHoc === 'object' ? JSON.stringify(lop.lichHoc) : lop.lichHoc
    };

    try {
      const response = await fetch(`${API_BASE_URL}/lop/${lop.id}?apiKey=${API_KEY}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (response.ok) {
        fetchAllData();
      }
    } catch (error) {
      console.error("Lỗi cập nhật nhanh trạng thái lớp:", error);
    }
  };

  const handleDelete = async (apiId) => {
    if (!apiId) return;
    if (window.confirm("Bạn có chắc chắn muốn xóa lớp học này?")) {
      try {
        const response = await fetch(`${API_BASE_URL}/lop/${apiId}?apiKey=${API_KEY}`, { method: 'DELETE' });
        if (response.ok) {
          alert("Xóa lớp học thành công!");
          fetchAllData();
        } else {
          alert("Lỗi! Không thể xóa lớp học khỏi server.");
        }
      } catch (error) {
        console.error("Lỗi hệ thống khi xóa lớp:", error);
      }
    }
  };

  const openModal = (lop = null) => {
    if (lop) {
      setEditingLop(lop);
      setFormData({
        id: lop.customId,
        name: lop.name,
        khoaId: lop.khoaId,
        giangVienId: lop.giangVienId,
        nienKhoa: lop.nienKhoa,
        status: lop.status || 'active',
        lichHoc: JSON.parse(JSON.stringify(lop.lichHoc))
      });
    } else {
      setEditingLop(null);
      const ranId = "LH" + Math.floor(100 + Math.random() * 900);
      setFormData({
        id: ranId,
        name: '',
        khoaId: khoaList[0]?.id || '', 
        giangVienId: gvList[0]?.id || '', 
        nienKhoa: `${new Date().getFullYear()} - ${new Date().getFullYear() + 4}`,
        status: 'active',
        lichHoc: JSON.parse(JSON.stringify(initialSchedule))
      });
    }
    setIsModalOpen(true);
  };

  const handleSlotClick = (day, slotIndex) => {
    const updatedLichHoc = { ...formData.lichHoc };
    updatedLichHoc[day][slotIndex] = !updatedLichHoc[day][slotIndex];
    setFormData({ ...formData, lichHoc: updatedLichHoc });
  };

  const handleShiftSelect = (day, shift) => {
    const updatedLichHoc = { ...formData.lichHoc };
    let startIdx = 0;
    let endIdx = 0;

    if (shift === 'sang') { startIdx = 0; endIdx = 3; } 
    else if (shift === 'chieu') { startIdx = 4; endIdx = 7; } 
    else if (shift === 'toi') { startIdx = 8; endIdx = 9; }

    const isAllShiftSelected = updatedLichHoc[day].slice(startIdx, endIdx + 1).every(v => v);

    for (let i = startIdx; i <= endIdx; i++) {
      updatedLichHoc[day][i] = !isAllShiftSelected;
    }

    setFormData({ ...formData, lichHoc: updatedLichHoc });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.khoaId || !formData.giangVienId) {
      alert("Vui lòng đảm bảo đã chọn đủ thông tin Khoa và Giảng viên quản lý!");
      return;
    }

    const payload = {
      id: formData.id, 
      name: formData.name,
      khoaId: formData.khoaId,
      giangVienId: formData.giangVienId,
      nienKhoa: formData.nienKhoa,
      status: formData.status, 
      lichHoc: JSON.stringify(formData.lichHoc)
    };

    try {
      if (editingLop) {
        const response = await fetch(`${API_BASE_URL}/lop/${editingLop.id}?apiKey=${API_KEY}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (response.ok) {
          alert("Cập nhật thông tin lớp học thành công!");
          fetchAllData();
        }
      } else {
        const response = await fetch(`${API_BASE_URL}/lop?apiKey=${API_KEY}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (response.ok) {
          alert("Thêm lớp học và thiết lập lịch học mới thành công!");
          fetchAllData();
        }
      }
      setIsModalOpen(false);
    } catch (error) {
      console.error("Lỗi khi xử lý lưu dữ liệu lớp:", error);
    }
  };

  const filteredLop = lopData.filter(l => 
    l.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    l.customId.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Danh sách lớp học</h2>
          <p className="text-sm text-gray-500">Quản lý lớp hành chính, thời khóa biểu trực quan và nhân sự đào tạo</p>
        </div>
        <button 
          onClick={() => openModal()}
          className="flex items-center gap-2 bg-[#5E5AE0] text-white px-5 py-2.5 rounded-xl font-semibold hover:bg-[#4e4abf] transition-all shadow-lg shadow-indigo-100"
        >
          <Plus size={20} />
          Thêm lớp mới
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
        <div className="p-5 border-b border-gray-50">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm tên lớp hoặc mã lớp..." 
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-indigo-100 outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-250">
            <thead>
              <tr className="bg-gray-50/50">
                <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Mã Lớp</th>
                <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Tên Lớp học</th>
                <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Khoa Trực Thuộc</th>
                <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Cố vấn học tập</th>
                <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Lịch học trực tiếp (Thứ)</th>
                <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Trạng thái</th>
                <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-6 py-10 text-center text-gray-400 text-sm animate-pulse">
                    Đang tải danh sách lớp học liên thông từ Cloud Server...
                  </td>
                </tr>
              ) : filteredLop.map((l) => (
                <tr key={l.id} className="hover:bg-gray-50/50 transition-colors group">
                  <td className="px-6 py-4 text-xs font-bold text-indigo-600 truncate max-w-25">{l.customId}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                        <GraduationCap size={16} />
                      </div>
                      <div>
                        <span className="text-sm font-semibold text-gray-700 block">{l.name}</span>
                        <span className="text-[10px] text-gray-400 flex items-center gap-0.5 mt-0.5">
                          <Calendar size={10} /> Niên khóa: {l.nienKhoa}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5 text-sm text-gray-600 font-medium">
                      <Layers size={14} className="text-gray-400" />
                      {getKhoaName(l.khoaId)}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5 text-sm text-gray-600 font-medium">
                      <Users size={14} className="text-amber-500" />
                      {getGvName(l.giangVienId)}
                    </div>
                  </td>
                  
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50/70 border border-emerald-100/50 px-3 py-2 rounded-xl max-w-md shadow-sm">
                      <Clock size={14} className="text-emerald-600 shrink-0" />
                      <span className="line-clamp-2">{renderScheduleText(l.lichHoc)}</span>
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <button 
                      onClick={() => toggleStatus(l)}
                      className="flex items-center gap-1.5 group/btn"
                      title="Click để đổi nhanh trạng thái"
                    >
                      {l.status === 'active' ? (
                        <span className="flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                          Đang học
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-xs font-bold text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full border border-gray-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-gray-400"></span>
                          Kết thúc
                        </span>
                      )}
                    </button>
                  </td>

                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button 
                        onClick={() => openModal(l)}
                        className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                      >
                        <Edit3 size={16} />
                      </button>
                      <button 
                        onClick={() => handleDelete(l.id)}
                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && filteredLop.length === 0 && (
                <tr>
                  <td colSpan="7" className="text-center py-10 text-sm text-gray-400 italic">
                    Không tìm thấy lớp học nào trùng khớp.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-4xl p-6 shadow-2xl my-8 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-800">
                {editingLop ? 'Cập nhật thông tin & Lịch học' : 'Tạo lớp học & Thời khóa biểu mới'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>
            
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Mã định danh lớp</label>
                  <input 
                    required
                    disabled={!!editingLop}
                    type="text" 
                    value={formData.id}
                    onChange={(e) => setFormData({...formData, id: e.target.value})}
                    className={`w-full px-4 py-2 bg-gray-50 border-none rounded-xl text-sm font-semibold outline-none ${
                      editingLop ? 'text-gray-400 cursor-not-allowed bg-gray-100' : 'focus:ring-2 focus:ring-indigo-100 text-gray-700'
                    }`}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Tên lớp học</label>
                  <input 
                    required
                    type="text" 
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="w-full px-4 py-2 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none text-sm font-medium"
                    placeholder="Ví dụ: Công nghệ phần mềm 1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Niên khóa</label>
                  <input 
                    required
                    type="text" 
                    value={formData.nienKhoa}
                    onChange={(e) => setFormData({...formData, nienKhoa: e.target.value})}
                    className="w-full px-4 py-2 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none text-sm font-medium"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Khoa trực thuộc</label>
                  <select
                    value={formData.khoaId}
                    onChange={(e) => setFormData({...formData, khoaId: e.target.value})}
                    className="w-full px-4 py-2 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none text-sm font-medium cursor-pointer"
                  >
                    <option value="">-- Chọn Khoa --</option>
                    {khoaList.map(k => <option key={k.id} value={k.id}>{k.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Cố vấn học tập</label>
                  <select
                    value={formData.giangVienId}
                    onChange={(e) => setFormData({...formData, giangVienId: e.target.value})}
                    className="w-full px-4 py-2 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none text-sm font-medium cursor-pointer"
                  >
                    <option value="">-- Chọn Giảng Viên --</option>
                    {gvList.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between bg-gray-50 p-4 rounded-2xl border border-gray-100">
                <div>
                  <span className="text-sm font-bold text-gray-700 block">Trạng thái lớp học</span>
                  <span className="text-xs text-gray-400">Thiết lập lớp đang hoạt động giảng dạy hoặc đã kết thúc</span>
                </div>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, status: formData.status === 'active' ? 'inactive' : 'active' })}
                  className="flex items-center gap-2 transition-all outline-none"
                >
                  {formData.status === 'active' ? (
                    <div className="flex items-center gap-1 text-emerald-600 font-bold text-sm">
                      <span>Đang học</span>
                      <ToggleRight size={36} className="text-emerald-500" />
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 text-gray-400 font-bold text-sm">
                      <span>Kết thúc</span>
                      <ToggleLeft size={36} className="text-gray-300" />
                    </div>
                  )}
                </button>
              </div>

              {/* KHU VỰC THỜI KHÓA BIỂU TRỰC QUAN */}
              <div className="border border-gray-100 rounded-2xl p-4 bg-gray-50/50">
                <label className="text-xs font-bold text-indigo-600 uppercase mb-3 flex items-center gap-1">
                  <Clock size={14} /> Cấu hình thời khóa biểu & Chọn ca nhanh (Tiết 1 - 10)
                </label>
                
                <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm bg-white">
                  <table className="w-full text-center border-collapse">
                    <thead>
                      <tr className="bg-indigo-600 text-white text-xs font-bold">
                        <th className="py-3 px-4 text-left font-semibold w-28 border-r border-indigo-500">Thứ / Ngày</th>
                        <th className="py-3 px-2 font-semibold w-48 border-r border-indigo-500">Chọn nhanh theo Ca</th>
                        {Array(10).fill(0).map((_, i) => (
                          <th key={i} className="py-3 font-semibold text-xs border-r border-indigo-500 last:border-none">Tiết {i+1}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 text-xs">
                      {Object.keys(formData.lichHoc).map((day) => (
                        <tr key={day} className="hover:bg-indigo-50/30 transition-colors">
                          <td className="py-3 px-4 text-left font-bold text-gray-700 bg-gray-50 border-r border-gray-200">{day}</td>
                          
                          <td className="py-3 px-2 bg-gray-50/50 border-r border-gray-200">
                            <div className="flex gap-1 justify-center">
                              <button
                                type="button"
                                onClick={() => handleShiftSelect(day, 'sang')}
                                className="px-2 py-1 text-[10px] font-bold rounded bg-amber-100 text-amber-700 hover:bg-amber-200 transition-colors"
                              >
                                Sáng
                              </button>
                              <button
                                type="button"
                                onClick={() => handleShiftSelect(day, 'chieu')}
                                className="px-2 py-1 text-[10px] font-bold rounded bg-blue-100 text-blue-700 hover:bg-blue-200 transition-colors"
                              >
                                Chiều
                              </button>
                              <button
                                type="button"
                                onClick={() => handleShiftSelect(day, 'toi')}
                                className="px-2 py-1 text-[10px] font-bold rounded bg-purple-100 text-purple-700 hover:bg-purple-200 transition-colors"
                              >
                                Tối
                              </button>
                            </div>
                          </td>

                          {formData.lichHoc[day].map((isSet, slotIdx) => (
                            <td key={slotIdx} className="py-2 px-1 border-r border-gray-100 last:border-none">
                              <button
                                type="button"
                                onClick={() => handleSlotClick(day, slotIdx)}
                                className={`w-8 h-8 rounded-lg font-bold transition-all text-xs border ${
                                  isSet 
                                    ? 'bg-emerald-500 text-white border-emerald-600 shadow-sm scale-105' 
                                    : 'bg-gray-50 text-gray-400 border-gray-200 hover:bg-gray-200/70 hover:text-gray-600'
                                }`}
                              >
                                {slotIdx + 1}
                              </button>
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-[10px] text-gray-400 mt-2 italic">* Bạn có thể click chọn nhanh nút Ca (Sáng/Chiều/Tối) hoặc click lẻ vào từng ô số để tùy chỉnh linh hoạt.</p>
              </div>

              {/* HÀNG NÚT BẤM DƯỚI CÙNG (CẬP NHẬT THÊM NÚT HỦY BỎ) */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-3 rounded-xl border border-gray-200 text-gray-500 font-bold hover:bg-gray-50 transition-all text-sm"
                >
                  Hủy bỏ
                </button>
                <button 
                  type="submit" 
                  className="flex-1 max-w-xs bg-[#5E5AE0] text-white py-3 rounded-xl font-bold hover:bg-[#4e4abf] transition-all flex items-center justify-center gap-2 text-sm"
                >
                  <Save size={18} />
                  {editingLop ? 'Lưu cập nhật lớp học' : 'Xác nhận khởi tạo lớp'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuanlyLop;
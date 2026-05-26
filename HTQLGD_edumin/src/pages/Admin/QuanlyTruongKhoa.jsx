import React, { useState, useEffect } from 'react';
import { ShieldAlert, Award, Calendar, UserCheck } from 'lucide-react';

const QuanlyTruongKhoa = () => {
  // Cấu hình Base URL và API Key
  const API_BASE_URL = 'https://mindx-mockup-server.vercel.app/api/resources';
  const API_KEY = '6a0b709f73e514bff7af8484';

  const [khoaData, setKhoaData] = useState([]);
  const [gvData, setGvData] = useState([]);
  const [loading, setLoading] = useState(true);

  // 1. Tải toàn bộ danh sách Khoa và Giảng viên từ API để map quan hệ chéo
  const fetchAllData = async () => {
    try {
      setLoading(true);
      const [resKhoa, resGv] = await Promise.all([
        fetch(`${API_BASE_URL}/khoa?apiKey=${API_KEY}`),
        fetch(`${API_BASE_URL}/giangvien?apiKey=${API_KEY}`)
      ]);

      // Bóc tách mảng dữ liệu Khoa an toàn 3 lớp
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

      // Bóc tách mảng dữ liệu Giảng viên an toàn 3 lớp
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

      // Định dạng lại cấu trúc id của Khoa
      const formattedKhoa = finalKhoa.map((k, idx) => ({
        id: k._id || k.id || `k-${idx}`,
        name: k.name || "Khoa trống",
        truongKhoaId: k.truongKhoaId || "",
        ngayThanhLap: k.ngayThanhLap || ""
      }));

      // Định dạng lại cấu trúc id của Giảng viên
      const formattedGv = finalGv.map((gv, idx) => ({
        id: gv._id || gv.id || `gv-${idx}`,
        name: gv.name || "Ẩn danh",
        phone: gv.phone || "---",
        email: gv.email || "---",
        khoaId: gv.khoaId || ""
      }));

      setKhoaData(formattedKhoa);
      setGvData(formattedGv);
    } catch (error) {
      console.error("Lỗi khi kết nối dữ liệu Ban chủ nhiệm:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // 2. Hàm xử lý cập nhật thay đổi nhân sự Trưởng Khoa trực tiếp lên API Server
  const handleChangetruongKhoa = async (khoaId, newGvId) => {
    // Tìm đối tượng khoa hiện tại để lấy lại các thuộc tính cũ tránh mất dữ liệu
    const currentKhoaObj = khoaData.find(k => k.id === khoaId);
    if (!currentKhoaObj) return;

    try {
      const payload = {
        name: currentKhoaObj.name,
        ngayThanhLap: currentKhoaObj.ngayThanhLap,
        truongKhoaId: newGvId // Chỉ định ID giảng viên mới làm trưởng khoa
      };

      const response = await fetch(`${API_BASE_URL}/khoa/${khoaId}?apiKey=${API_KEY}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        alert("Bổ nhiệm Trưởng khoa thành công lên hệ thống!");
        fetchAllData(); // Tải lại dữ liệu để cập nhật đồng bộ UI
      } else {
        alert("Không thể cập nhật nhân sự lên Server.");
      }
    } catch (error) {
      console.error("Lỗi cập nhật nhân sự Trưởng khoa:", error);
      alert("Kết nối API thất bại.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800">Quản lý Ban Chủ Nhiệm Khoa</h2>
        <p className="text-sm text-gray-500">Phân công và bổ nhiệm các Giảng viên đang giữ chức vụ Trưởng khoa qua API</p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50/50">
              <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Khoa</th>
              <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Thông tin Trưởng khoa hiện tại</th>
              <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Liên hệ</th>
              <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Thay đổi nhân sự</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {loading ? (
              <tr>
                <td colSpan="4" className="px-6 py-10 text-center text-gray-400 text-sm animate-pulse">
                  Đang phân tích và đồng bộ nhân sự cấp cao...
                </td>
              </tr>
            ) : khoaData.map((k) => {
              // Tìm giảng viên đang làm trưởng khoa bằng ID
              const currentTruongKhoa = gvData.find(gv => gv.id === k.truongKhoaId);
              // Lọc ra danh sách giảng viên thuộc khoa này để làm danh sách lựa chọn thay thế
              const gvTrongKhoa = gvData.filter(gv => gv.khoaId === k.id);

              return (
                <tr key={k.id} className="hover:bg-gray-50/50 transition-colors">
                  {/* Cột Khoa */}
                  <td className="px-6 py-4">
                    <p className="text-sm font-bold text-gray-800">{k.name}</p>
                    <p className="text-xs text-indigo-600 font-medium truncate max-w-30">Mã: {k.id}</p>
                  </td>
                  
                  {/* Cột Thông tin trưởng khoa */}
                  <td className="px-6 py-4">
                    {currentTruongKhoa ? (
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
                          <Award size={18} />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-700">{currentTruongKhoa.name}</p>
                          <p className="text-[11px] text-gray-400 flex items-center gap-1">
                            Nhiệm kỳ: {k.ngayThanhLap || 'Chưa thiết lập'}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-xs text-red-500 font-medium bg-red-50/50 px-2.5 py-1 rounded-lg w-fit">
                        <ShieldAlert size={14} />
                        Chưa bổ nhiệm Trưởng khoa
                      </div>
                    )}
                  </td>

                  {/* Cột Liên hệ */}
                  <td className="px-6 py-4">
                    {currentTruongKhoa ? (
                      <>
                        <p className="text-sm text-gray-700 font-medium">{currentTruongKhoa.phone || '---'}</p>
                        <p className="text-xs text-gray-400">{currentTruongKhoa.email}</p>
                      </>
                    ) : (
                      <span className="text-gray-300">---</span>
                    )}
                  </td>

                  {/* Cột Chỉ định / Thay đổi Trưởng khoa nhanh */}
                  <td className="px-6 py-4 text-sm">
                    <div className="flex items-center gap-2">
                      <UserCheck size={16} className="text-gray-400" />
                      <select
                        value={k.truongKhoaId || ""}
                        onChange={(e) => handleChangetruongKhoa(k.id, e.target.value)}
                        className="bg-gray-50 border-none text-gray-700 text-xs font-semibold rounded-xl p-2.5 outline-none focus:ring-2 focus:ring-indigo-100 cursor-pointer max-w-50"
                      >
                        <option value="">-- Chọn trưởng khoa --</option>
                        {gvTrongKhoa.map(gv => (
                          <option key={gv.id} value={gv.id}>{gv.name}</option>
                        ))}
                      </select>
                    </div>
                  </td>
                </tr>
              );
            })}
            {!loading && khoaData.length === 0 && (
              <tr>
                <td colSpan="4" className="px-6 py-10 text-center text-gray-400 text-sm italic">
                  Hệ thống chưa có dữ liệu khoa hoặc không thể đồng bộ.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default QuanlyTruongKhoa;
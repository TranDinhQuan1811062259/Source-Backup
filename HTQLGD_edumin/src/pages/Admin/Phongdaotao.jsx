import React, { useState, useEffect } from 'react';
import { Users, GraduationCap, Building2, BookOpen, Presentation, RefreshCw, Calendar, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Phongdaotao = () => {
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    khoaCount: 0,
    giangVienCount: 0,
    sinhVienCount: 0,
    hocPhanCount: 0,
    lopHocCount: 0, 
  });

  const [classesList, setClassesList] = useState([]); 
  const [selectedClass, setSelectedClass] = useState(null); // Lưu thông tin lớp đang được chọn để hiển thị bảng TKB
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const API_BASE_URL = 'https://mindx-mockup-server.vercel.app/api/resources';
  const API_KEY = '6a0b709f73e514bff7af8484';

  const daysOfWeek = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ Nhật"];

  const initialSchedule = {
    "Thứ 2": Array(10).fill(false),
    "Thứ 3": Array(10).fill(false),
    "Thứ 4": Array(10).fill(false),
    "Thứ 5": Array(10).fill(false),
    "Thứ 6": Array(10).fill(false),
    "Thứ 7": Array(10).fill(false),
    "Chủ Nhật": Array(10).fill(false),
  };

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

  // Hàm chuyển đổi lịch học thành text tóm tắt ngắn gọn hiển thị trong cột của bảng danh sách
  const getScheduleSummaryText = (lichHocObj) => {
    const activeDays = [];
    daysOfWeek.forEach(day => {
      if (lichHocObj[day]?.some(slot => slot === true || (slot && typeof slot === 'object'))) {
        activeDays.push(day.replace("Thứ ", "T"));
      }
    });
    return activeDays.length > 0 ? `Học ${activeDays.join(', ')}` : "Chưa xếp lịch";
  };

  const fetchDashboardStats = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setError(false);
      
      const [resKhoa, resGV, resSV, resHP, resLop] = await Promise.all([
        fetch(`${API_BASE_URL}/khoa?apiKey=${API_KEY}`),
        fetch(`${API_BASE_URL}/giangvien?apiKey=${API_KEY}`),
        fetch(`${API_BASE_URL}/sinhvien?apiKey=${API_KEY}`),
        fetch(`${API_BASE_URL}/hocphan?apiKey=${API_KEY}`),
        fetch(`${API_BASE_URL}/lop?apiKey=${API_KEY}`)
      ]);

      const khoaData = resKhoa.ok ? await resKhoa.json() : [];
      const giangVienData = resGV.ok ? await resGV.json() : [];
      const sinhVienData = resSV.ok ? await resSV.json() : [];
      const hocPhanData = resHP.ok ? await resHP.json() : [];
      const lopData = resLop.ok ? await resLop.json() : [];

      const extractData = (res) => {
        if (!res) return [];
        if (Array.isArray(res)) return res;
        if (res.data && Array.isArray(res.data)) return res.data;
        if (res.data && Array.isArray(res.data.data)) return res.data.data;
        return [];
      };

      const actualSinhVien = extractData(sinhVienData);
      const actualKhoa = extractData(khoaData);
      const actualGiangVien = extractData(giangVienData);
      const actualHocPhan = extractData(hocPhanData);
      const actualLop = extractData(lopData);

      const khoaMap = {};
      actualKhoa.forEach(k => {
        const id = k._id || k.id;
        if(id) khoaMap[id] = k.name;
      });

      const gvMap = {};
      actualGiangVien.forEach(g => {
        const id = g._id || g.id;
        if(id) gvMap[id] = g.name;
      });

      // Tạo Map cho Học phần để lấy tên môn học chính xác nhất
      const hpMap = {};
      actualHocPhan.forEach(hp => {
        const id = hp._id || hp.id;
        if (id) hpMap[id] = hp.name || hp.tenHocPhan || hp.tenMon;
      });

      const formattedClasses = actualLop.map((l, idx) => {
        const currentLopId = l._id || l.id;
        
        const siSoThucTe = actualSinhVien.filter(sv => {
          if (!sv) return false;
          return (
            sv.lop === currentLopId ||            
            sv.lopId === currentLopId ||          
            sv.lop === l.name                     
          );
        }).length;

        // Tìm trường chứa ID học phần (hỗ trợ camelCase và viết thường hoàn toàn)
        const connectedHpId = l.hocPhanId || l.hocphanId || l.hocPhan || l.monHocId;
        const mappedHpName = hpMap[connectedHpId] || l.hocPhanName || l.tenMon || l.subject;

        return {
          id: currentLopId || `lop-${idx}`,
          customId: l.id || `LH${100 + idx}`,
          name: l.name || "Lớp không tên",
          khoaName: khoaMap[l.khoaId] || "Chưa phân khoa",
          gvName: gvMap[l.giangVienId] || "Chưa bổ nhiệm",
          hocPhanName: mappedHpName && mappedHpName !== "Chưa chọn môn" ? mappedHpName : (l.name || "Môn chuyên ngành"), 
          nienKhoa: l.nienKhoa || "N/A",
          status: l.status || "active",
          siSo: siSoThucTe,
          lichHoc: parseLichHoc(l.lichHoc)
        };
      });

      setClassesList(formattedClasses);
      
      // Mặc định hiển thị bảng TKB của phần tử đầu tiên
      if (formattedClasses.length > 0) {
        setSelectedClass(formattedClasses[0]);
      }

      setStats({
        khoaCount: actualKhoa.length,
        giangVienCount: actualGiangVien.length,
        sinhVienCount: actualSinhVien.length,
        hocPhanCount: actualHocPhan.length,
        lopHocCount: actualLop.length, 
      });

    } catch (err) {
      console.error("Lỗi đồng bộ dữ liệu tổng hợp đào tạo:", err);
      setError(true);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchDashboardStats(true);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Dashboard */}
      <div className="flex justify-between items-center bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Trung tâm Quản lý Đào tạo</h2>
          <p className="text-sm text-gray-400 mt-1">Báo cáo số liệu thời gian thực và đồng bộ hệ thống các lớp hành chính</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={isRefreshing}
          className={`p-2.5 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl border border-gray-100 transition-all ${
            isRefreshing ? 'animate-spin text-indigo-600 bg-indigo-50' : ''
          }`}
          title="Làm mới dữ liệu hệ thống"
        >
          <RefreshCw size={20} />
        </button>
      </div>

      {/* Grid thống kê tổng hợp */}
      <div className="grid grid-cols-5 gap-4">
        {[
          { label: 'Khoa Đào Tạo', count: stats.khoaCount, icon: <Building2 size={22} />, color: 'bg-blue-50 text-blue-600' },
          { label: 'Hội đồng Giảng viên', count: stats.giangVienCount, icon: <Presentation size={22} />, color: 'bg-amber-50 text-amber-600' },
          { label: 'Học viên & Sinh viên', count: stats.sinhVienCount, icon: <Users size={22} />, color: 'bg-emerald-50 text-emerald-600' },
          { label: 'Học phần giảng dạy', count: stats.hocPhanCount, icon: <BookOpen size={22} />, color: 'bg-purple-50 text-purple-600' },
          { label: 'Lớp học Hành chính', count: stats.lopHocCount, icon: <GraduationCap size={22} />, color: 'bg-indigo-50 text-indigo-600' },
        ].map((item, index) => (
          <div key={index} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-gray-400 block">{item.label}</span>
              <span className="text-2xl font-bold text-gray-800 mt-1 block">
                {loading ? <span className="inline-block w-8 h-6 bg-gray-100 animate-pulse rounded"></span> : item.count}
              </span>
            </div>
            <div className={`p-3 rounded-xl ${item.color}`}>
              {item.icon}
            </div>
          </div>
        ))}
      </div>

      {/* Bảng tổng hợp liên thông danh sách lớp học hành chính */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-50 flex justify-between items-center">
          <div>
            <h3 className="font-bold text-gray-800 text-base">Liên thông dữ liệu Lớp học trực quan</h3>
            <p className="text-xs text-gray-400 mt-0.5">Nhấp vào dòng bất kỳ để xem chi tiết Bảng Thời Khóa Biểu ở bên dưới</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/60 border-b border-gray-100">
                <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase">Mã Lớp</th>
                <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase">Tên lớp hành chính</th>
                <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase">Khoa quản lý</th>
                <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase">Cố vấn học tập</th>
                <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase">Sĩ số</th>
                <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase">Lịch học tổng quát</th>
                <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-6 py-8 text-center text-sm text-gray-400 animate-pulse">
                    Đang tải và tính toán số liệu liên thông...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="7" className="px-6 py-8 text-center text-sm text-red-500 font-medium">
                    Gặp lỗi trong quá trình kết nối tới Cloud Server.
                  </td>
                </tr>
              ) : classesList.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-8 text-center text-sm text-gray-400 italic">
                    Không có dữ liệu lớp học nào trên Server.
                  </td>
                </tr>
              ) : (
                classesList.map((cls) => (
                  <tr 
                    key={cls.id} 
                    onClick={() => setSelectedClass(cls)}
                    className={`cursor-pointer transition-colors ${
                      selectedClass?.id === cls.id 
                        ? 'bg-indigo-50/60 hover:bg-indigo-50' 
                        : 'hover:bg-gray-50/40'
                    }`}
                  >
                    <td className="px-6 py-4 text-xs font-bold text-indigo-600">{cls.customId}</td>
                    <td className="px-6 py-4 font-semibold text-sm text-gray-700">{cls.name}</td>
                    <td className="px-6 py-4 text-sm text-gray-500 font-medium">{cls.khoaName}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">{cls.gvName}</td>
                    <td className="px-6 py-4">
                      <span className="text-xs font-bold px-2 py-1 bg-gray-100 text-gray-600 rounded-md">
                        {cls.siSo} SV
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs font-medium text-gray-600">
                      <span className="px-2 py-1 bg-amber-50 text-amber-700 rounded-md border border-amber-100">
                        {getScheduleSummaryText(cls.lichHoc)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {cls.status === 'active' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse"></span>
                          Đang hoạt động
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-gray-400 bg-gray-50 px-2 py-0.5 rounded-full border border-gray-200">
                          Kết thúc
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Phần hiển thị Thời khóa biểu dạng bảng ma trận chi tiết ở dưới */}
      {selectedClass && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-4">
            <Calendar className="text-indigo-600" size={22} />
            <div>
              <h3 className="font-bold text-gray-800 text-base">
                Bảng chi tiết Thời khóa biểu: <span className="text-indigo-600">{selectedClass.name}</span>
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">Mã lớp: {selectedClass.customId} | Giảng viên: {selectedClass.gvName} | Học phần: {selectedClass.hocPhanName}</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full table-fixed border border-gray-200 rounded-xl overflow-hidden">
              <thead>
                <tr className="bg-gray-50 text-center">
                  <th className="border border-gray-200 p-3 text-xs font-bold text-gray-500 w-24">Tiết học</th>
                  {daysOfWeek.map((day) => (
                    <th key={day} className="border border-gray-200 p-3 text-xs font-bold text-gray-700">
                      {day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 10 }).map((_, slotIndex) => (
                  <tr key={slotIndex} className="text-center hover:bg-gray-50/50 transition-colors">
                    {/* Cột Tiết */}
                    <td className="border border-gray-200 p-2 text-xs font-semibold text-gray-500 bg-gray-50/30 flex items-center justify-center gap-1">
                      <Clock size={12} className="text-gray-400" />
                      Tiết {slotIndex + 1}
                    </td>
                    
                    {/* Các cột Thứ */}
                    {daysOfWeek.map((day) => {
                      // Kiểm tra xem ô lịch học hiện tại có active không (hỗ trợ cả boolean true hoặc object chi tiết tiết học từ server)
                      const rawSlotData = selectedClass.lichHoc[day]?.[slotIndex];
                      const isCurrentSlotActive = rawSlotData === true || (rawSlotData && typeof rawSlotData === 'object') || rawSlotData === 'true';
                      
                      // Xác định chuỗi văn bản hiển thị tên môn học cụ thể cho ô này
                      let displaySubjectName = selectedClass.hocPhanName;
                      if (rawSlotData && typeof rawSlotData === 'object' && (rawSlotData.name || rawSlotData.hocPhanName || rawSlotData.title)) {
                        displaySubjectName = rawSlotData.name || rawSlotData.hocPhanName || rawSlotData.title;
                      }

                      return (
                        <td 
                          key={day} 
                          className={`border border-gray-200 p-2 text-xs transition-all max-w-30 truncate ${
                            isCurrentSlotActive 
                              ? 'bg-emerald-500 text-white font-medium shadow-inner' 
                              : 'text-gray-300'
                          }`}
                          title={isCurrentSlotActive ? displaySubjectName : undefined}
                        >
                          {isCurrentSlotActive ? (
                            <div className="scale-100 animate-fade-in text-[11px] px-1 line-clamp-2 leading-tight font-semibold">
                              {displaySubjectName}
                            </div>
                          ) : (
                            <span className="text-gray-200">-</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Phongdaotao;
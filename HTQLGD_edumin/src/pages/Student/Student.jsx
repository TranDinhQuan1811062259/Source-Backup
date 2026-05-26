import React, { useState, useEffect } from 'react';
import { User, BookOpen, GraduationCap, Phone, Mail, School, ShieldAlert } from 'lucide-react';

const Student = () => {
  // 1. Giả lập ID của sinh viên đang đăng nhập hệ thống (Ví dụ: SV001)
  // Sau này khi làm chức năng Đăng nhập, bạn chỉ cần lưu ID này vào localStorage lúc login thành công.
  const [currentStudentId] = useState(() => {
    const loggedInId = localStorage.getItem('current_logged_in_sv_id');
    return loggedInId || "SV001"; 
  });

  const [studentInfo, setStudentInfo] = useState(null);
  const [khoaName, setKhoaName] = useState("");

  // 2. Tự động lấy dữ liệu từ LocalStorage khi trang được tải
  useEffect(() => {
    // Lấy toàn bộ danh sách sinh viên từ hệ thống
    const savedSv = localStorage.getItem('edumin_sinhvien');
    const svList = savedSv ? JSON.parse(savedSv) : [
      { id: "SV001", name: "Trần Văn Hoàng", email: "hoang.tv.sv@edumin.edu.vn", phone: "0912345678", khoaId: "K01", tinhTrang: "Đang học" },
      { id: "SV002", name: "Lê Thị Mai", email: "mai.lt.sv@edumin.edu.vn", phone: "0987654321", khoaId: "K02", tinhTrang: "Đang học" },
    ];

    // Tìm thông tin của chính sinh viên đang đăng nhập
    const currentSv = svList.find(sv => sv.id === currentStudentId);
    setStudentInfo(currentSv);

    if (currentSv) {
      // Lấy danh sách khoa để tìm tên khoa tương ứng
      const savedKhoa = localStorage.getItem('edumin_khoa');
      const khoaList = savedKhoa ? JSON.parse(savedKhoa) : [
        { id: "K01", name: "Công nghệ thông tin" },
        { id: "K02", name: "Kinh tế & Quản trị" }
      ];
      const matchKhoa = khoaList.find(k => k.id === currentSv.khoaId);
      setKhoaName(matchKhoa ? matchKhoa.name : "Chưa phân khoa");
    }
  }, [currentStudentId]);

  // Nếu không tìm thấy thông tin sinh viên trong hệ thống
  if (!studentInfo) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-white rounded-2xl border border-gray-100 text-gray-500 space-y-3">
        <ShieldAlert size={48} className="text-amber-500" />
        <p className="font-semibold text-lg">Không tìm thấy thông tin tài khoản!</p>
        <p className="text-sm text-gray-400">Vui lòng liên hệ Phòng đào tạo để kiểm tra lại dữ liệu.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Welcome Banner */}
      <div className="bg-linear-to-r from-[#5E5AE0] to-[#7672f0] rounded-3xl p-8 text-white relative overflow-hidden shadow-xl shadow-indigo-100">
        <div className="relative z-10 space-y-2">
          <span className="bg-white/20 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
            Cổng thông tin sinh viên
          </span>
          <h2 className="text-3xl font-black">Xin chào, {studentInfo.name}! 👋</h2>
          <p className="text-indigo-100 text-sm max-w-md">
            Chào mừng bạn trở lại hệ thống EDUMIN. Hãy kiểm tra thông tin cá nhân và tiến độ học tập của mình dưới đây.
          </p>
        </div>
        <div className="absolute right-8 bottom-0 translate-y-4 opacity-10 pointer-events-none">
          <GraduationCap size={200} />
        </div>
      </div>

      {/* Main Grid Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Hộp thông tin cá nhân (Bên trái) */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-6 lg:col-span-1">
          <div className="flex flex-col items-center text-center border-b border-gray-50 pb-6">
            <div className="w-20 h-20 bg-indigo-50 text-[#5E5AE0] rounded-full flex items-center justify-center mb-3 shadow-inner">
              <User size={36} />
            </div>
            <h3 className="font-bold text-gray-800 text-lg">{studentInfo.name}</h3>
            <p className="text-sm font-bold text-[#5E5AE0] mt-1">{studentInfo.id}</p>
            <span className="mt-2.5 px-3 py-1 bg-green-50 text-green-600 rounded-full text-xs font-bold">
              {studentInfo.tinhTrang}
            </span>
          </div>

          {/* Chi tiết liên hệ */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Thông tin chi tiết</h4>
            
            <div className="flex items-center gap-3 text-sm text-gray-600">
              <div className="p-2 bg-gray-50 rounded-lg text-gray-400">
                <School size={16} />
              </div>
              <div>
                <p className="text-[11px] text-gray-400 font-medium">Khoa trực thuộc</p>
                <p className="font-semibold text-gray-700">{khoaName}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 text-sm text-gray-600">
              <div className="p-2 bg-gray-50 rounded-lg text-gray-400">
                <Mail size={16} />
              </div>
              <div>
                <p className="text-[11px] text-gray-400 font-medium">Email sinh viên</p>
                <p className="font-semibold text-gray-700 break-all">{studentInfo.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 text-sm text-gray-600">
              <div className="p-2 bg-gray-50 rounded-lg text-gray-400">
                <Phone size={16} />
              </div>
              <div>
                <p className="text-[11px] text-gray-400 font-medium">Số điện thoại</p>
                <p className="font-semibold text-gray-700">{studentInfo.phone || 'Chưa cập nhật'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Hộp tiện ích nhanh (Bên phải - chiếm 2 cột) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
            <h3 className="text-base font-bold text-gray-800 mb-4 flex items-center gap-2">
              <BookOpen size={18} className="text-[#5E5AE0]" />
              Lối tắt chức năng cho sinh viên
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 bg-gray-50 rounded-xl hover:bg-indigo-50/50 transition-colors cursor-pointer border border-gray-100 group">
                <h4 className="font-bold text-sm text-gray-700 group-hover:text-[#5E5AE0]">Đăng ký học phần</h4>
                <p className="text-xs text-gray-400 mt-1">Đăng ký lớp môn học và thời khóa biểu cho học kỳ mới.</p>
              </div>

              <div className="p-4 bg-gray-50 rounded-xl hover:bg-indigo-50/50 transition-colors cursor-pointer border border-gray-100 group">
                <h4 className="font-bold text-sm text-gray-700 group-hover:text-[#5E5AE0]">Xem kết quả học tập</h4>
                <p className="text-xs text-gray-400 mt-1">Tra cứu bảng điểm chi tiết các môn học đã hoàn thành.</p>
              </div>

              <div className="p-4 bg-gray-50 rounded-xl hover:bg-indigo-50/50 transition-colors cursor-pointer border border-gray-100 group">
                <h4 className="font-bold text-sm text-gray-700 group-hover:text-[#5E5AE0]">Học phí & Lệ phí</h4>
                <p className="text-xs text-gray-400 mt-1">Theo dõi công nợ, hóa đơn và đóng học phí trực tuyến.</p>
              </div>

              <div className="p-4 bg-gray-50 rounded-xl hover:bg-indigo-50/50 transition-colors cursor-pointer border border-gray-100 group">
                <h4 className="font-bold text-sm text-gray-700 group-hover:text-[#5E5AE0]">Lịch thi & Kiểm tra</h4>
                <p className="text-xs text-gray-400 mt-1">Cập nhật phòng thi, số báo danh và thời gian thi chi tiết.</p>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Student;
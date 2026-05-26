import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './layout/MainLayout';
import Phongdaotao from './pages/Admin/Phongdaotao';
import QuanlyGV from './pages/Admin/QuanlyGV';
import QuanlySV from './pages/Admin/QuanlySV';
import QuanlyLop from './pages/Admin/QuanlyLop'; // --- IMPORT COMPONENT MỚI ---
import QuanlyKhoa from './pages/Admin/QuanlyKhoa';
import QuanlyHocPhan from './pages/Admin/QuanlyHocPhan';
import QuanlyTruongKhoa from './pages/Admin/QuanlyTruongKhoa';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Route chính sử dụng MainLayout */}
        <Route path="/pdt" element={<MainLayout role="pdt" />}>
          {/* Index là trang mặc định khi vào /pdt */}
          <Route index element={<Phongdaotao />} />
          
          {/* Các trang quản lý khớp với path trong Sidebar.jsx */}
          <Route path="quan-ly-gv" element={<QuanlyGV />} />
          <Route path="quan-ly-truong-khoa" element={<QuanlyTruongKhoa />} />
          <Route path="quan-ly-sv" element={<QuanlySV />} />
          
          {/* --- KHAI BÁO ROUTE QUẢN LÝ LỚP MỚI TẠI ĐÂY --- */}
          <Route path="quan-ly-lop" element={<QuanlyLop />} />
          
          <Route path="quan-ly-khoa" element={<QuanlyKhoa />} />
          <Route path="quan-ly-hoc-phan" element={<QuanlyHocPhan />} />
          
        </Route>

        {/* Tự động chuyển hướng nếu vào trang chủ trống */}
        <Route path="/" element={<Navigate to="/pdt" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
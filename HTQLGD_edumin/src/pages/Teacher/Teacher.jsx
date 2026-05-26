import React from 'react';

const Teacher = () => {
  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <h2 className="text-2xl font-bold text-green-800 mb-4">Bảng điều khiển Giảng viên</h2>
      <div className="overflow-x-auto">
        <table className="min-w-full table-auto">
          <thead className="bg-gray-100">
            <tr>
              <th className="px-4 py-2 text-left">Tên lớp</th>
              <th className="px-4 py-2 text-left">Số lượng SV</th>
              <th className="px-4 py-2 text-left">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b">
              <td className="px-4 py-2">Lập trình ReactJS</td>
              <td className="px-4 py-2">25</td>
              <td className="px-4 py-2">
                <button className="text-blue-600 hover:underline">Vào lớp</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Teacher;
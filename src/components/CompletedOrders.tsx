import { useEffect, useState } from "react";
import * as XLSX from "xlsx";

/* ---------- INTERFACES ---------- */
interface OrderItem {
  materialId: string;
  materialName: string;
  qty: number;
}

interface Order {
  id: string;
  order_date: string;
  customer_name: string;
  salary: number;
  status: string;
  items?: OrderItem[];
}

/* ---------- COMPONENT ---------- */
export default function CompletedOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [qrImage, setQrImage] = useState<string | null>(null);

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  useEffect(() => {
    loadOrders();
  }, []);

  async function loadOrders() {
    const res = await fetch("http://localhost:4000/orders/completed");
    setOrders(await res.json());
  }

  /* ---------- FILTER ---------- */
  const filteredOrders = orders.filter(o => {
    const oDate = new Date(o.order_date);
    const from = fromDate ? new Date(fromDate) : null;
    const to = toDate ? new Date(toDate) : null;
    if (to) to.setHours(23, 59, 59, 999);

    return (!from || oDate >= from) && (!to || oDate <= to);
  });

  /* ---------- EXPORT ---------- */
  function exportCompletedOrders() {
    const data = filteredOrders.map((o, index) => ({
      "Sr No": index + 1,
      Date: o.order_date,
      Customer: o.customer_name,
      Salary: o.salary,
      Status: o.status,
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Completed Orders");

    XLSX.writeFile(wb, "completed_orders.xlsx");
  }

  /* ---------- QR ---------- */
  async function generateQR(orderId: string) {
    const res = await fetch(`http://localhost:4000/orders/${orderId}/qr`);
    const data = await res.json();
    setQrImage(data.qr);
  }

  function printQR() {
    if (!qrImage) return;

    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>Print QR</title>
          <style>
            body {
              margin: 0;
              display: flex;
              justify-content: center;
              align-items: center;
              height: 100vh;
            }
            img {
              width: 180px;
            }
          </style>
        </head>
        <body>
          <img id="qrImg" src="${qrImage}" />
          <script>
            const img = document.getElementById('qrImg');
            img.onload = function () {
              window.focus();
              window.print();
            };
          </script>
        </body>
      </html>
    `);

    printWindow.document.close();
  }

  /* ---------- UI ---------- */
  return (
    <div className="p-4 bg-white h-full">
      {/* HEADER */}
      <div className="flex flex-col gap-4 mb-4">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-green-800">
            Completed Orders
          </h1>

          <button
            onClick={exportCompletedOrders}
            className="bg-green-700 text-white px-4 py-2 rounded"
          >
            Export Excel
          </button>
        </div>

        {/* DATE FILTER */}
        <div className="flex gap-4">
          <input
            type="date"
            value={fromDate}
            onChange={e => setFromDate(e.target.value)}
            className="border px-2 py-1 rounded"
          />
          <input
            type="date"
            value={toDate}
            onChange={e => setToDate(e.target.value)}
            className="border px-2 py-1 rounded"
          />
          <button
            onClick={() => {
              setFromDate("");
              setToDate("");
            }}
            className="bg-gray-400 text-white px-3 py-1 rounded"
          >
            Clear
          </button>
        </div>
      </div>

      {/* TABLE */}
      <table className="w-full border-collapse">
        <thead className="bg-amber-100 border-b-2 border-green-700">
          <tr>
            <th>Date</th>
            <th>Customer</th>
            <th>Salary</th>
            <th>Status</th>
            <th>QR</th>
          </tr>
        </thead>
        <tbody>
          {filteredOrders.map(o => (
            <tr key={o.id} className="border hover:bg-yellow-50">
              <td>{o.order_date}</td>
              <td>{o.customer_name}</td>
              <td>{o.salary}</td>
              <td>
                <span className="px-2 py-1 rounded text-white text-sm bg-green-600">
                  {o.status}
                </span>
              </td>
              <td>
                <button
                  onClick={() => generateQR(o.id)}
                  className="bg-blue-600 text-white px-2 py-1 rounded text-sm"
                >
                  Generate QR
                </button>
              </td>
            </tr>
          ))}

          {filteredOrders.length === 0 && (
            <tr>
              <td colSpan={5} className="text-center py-6 text-gray-500">
                No completed orders found
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {/* QR PREVIEW */}
      {qrImage && (
        <div className="mt-6 text-center border p-4 rounded">
          <img src={qrImage} alt="Order QR" className="mx-auto w-40" />

          <div className="mt-3 flex justify-center gap-4">
            <button
              onClick={printQR}
              className="bg-green-600 text-white px-4 py-1 rounded text-sm"
            >
              Print QR
            </button>

            <button
              onClick={() => setQrImage(null)}
              className="bg-red-600 text-white px-4 py-1 rounded text-sm"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

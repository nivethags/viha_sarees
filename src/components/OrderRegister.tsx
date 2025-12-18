import { useEffect, useState } from "react";
import { Trash2, Edit, CheckCircle } from "lucide-react";
import * as XLSX from "xlsx";

/* ---------- INTERFACES ---------- */
interface Customer {
  id: string;
  customer_code: string;
}

interface Product {
  id: string;
  product_name: string;
}

interface Material {
  id: string;
  material_name: string;
  stock: number;
}

interface OrderItem {
  materialId: string;
  materialName: string;
  qty: number;
  returnQty?: number;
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
export default function OrderRegister() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);

  const [orderDate, setOrderDate] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [salary, setSalary] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  /* MODE */
  const [mode, setMode] = useState<"ADD" | "EDIT" | "COMPLETE">("ADD");
  const [productCount, setProductCount] = useState("");
  const [images, setImages] = useState<File[]>([]);

  /* FILTER */
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  /* ---------- LOAD DATA ---------- */
  useEffect(() => {
    loadOrders();
    loadCustomers();
    loadProducts();
    loadMaterials();
  }, []);

  async function loadOrders() {
    const res = await fetch("http://localhost:4000/orders");
    setOrders(await res.json());
  }

  async function loadCustomers() {
    const res = await fetch("http://localhost:4000/clients");
    setCustomers(await res.json());
  }

  async function loadProducts() {
    const res = await fetch("http://localhost:4000/products");
    setProducts(await res.json());
  }

  async function loadMaterials() {
    const res = await fetch("http://localhost:4000/materials");
    setMaterials(await res.json());
  }

  /* ---------- FILTERED ORDERS ---------- */
  const filteredOrders = orders.filter(o => {
    const oDate = new Date(o.order_date);
    const from = fromDate ? new Date(fromDate) : null;
    const to = toDate ? new Date(toDate) : null;
    if (to) to.setHours(23, 59, 59, 999);
    return (!from || oDate >= from) && (!to || oDate <= to);
  });

  /* ---------- EXPORT ---------- */
  function exportOrdersToExcel() {
    const data = filteredOrders.map((o, index) => ({
      "Sr No": index + 1,
      Date: o.order_date,
      Customer: o.customer_name,
      Salary: o.salary,
      Status: o.status,
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Orders");
    XLSX.writeFile(wb, "orders.xlsx");
  }

  /* ---------- MATERIAL ---------- */
  function addMaterial(materialId: string) {
    const mat = materials.find(m => m.id === materialId);
    if (!mat) return;

    setOrderItems(prev => [
      ...prev,
      { materialId: mat.id, materialName: mat.material_name, qty: 1 },
    ]);
  }

  function updateQty(index: number, qty: number) {
    const copy = [...orderItems];
    copy[index].qty = qty;
    setOrderItems(copy);
  }

  function removeItem(index: number) {
    setOrderItems(prev => prev.filter((_, i) => i !== index));
  }

  /* ---------- SAVE ---------- */
  async function saveOrder() {
    if (mode === "COMPLETE") {
      const fd = new FormData();
      fd.append("productCount", productCount);
      fd.append("items", JSON.stringify(orderItems));
      images.forEach(img => fd.append("images", img));

      await fetch(
        `http://localhost:4000/orders/${editingId}/complete`,
        { method: "POST", body: fd }
      );
    } else {
      if (!orderDate || !customerName || orderItems.length === 0) {
        alert("Fill all required fields");
        return;
      }

      const url =
        mode === "EDIT"
          ? `http://localhost:4000/orders/${editingId}`
          : "http://localhost:4000/orders";

      await fetch(url, {
        method: mode === "EDIT" ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderDate,
          customerName,
          salary,
          items: orderItems,
        }),
      });
    }

    resetForm();
    loadOrders();
  }

  function resetForm() {
    setShowForm(false);
    setEditingId(null);
    setOrderItems([]);
    setOrderDate("");
    setCustomerName("");
    setSalary("");
    setProductCount("");
    setImages([]);
    setMode("ADD");
  }

  /* ---------- ACTIONS ---------- */
  function editOrder(o: Order) {
    setMode("EDIT");
    setEditingId(o.id);
    setOrderDate(o.order_date);
    setCustomerName(o.customer_name);
    setSalary(String(o.salary));
    setOrderItems(o.items || []);
    setShowForm(true);
  }

  function completeOrder(o: Order) {
    setMode("COMPLETE");
    setEditingId(o.id);
    setOrderDate(o.order_date);
    setCustomerName(o.customer_name);
    setSalary(String(o.salary));
    setOrderItems(
      o.items?.map(i => ({ ...i, returnQty: 0 })) || []
    );
    setShowForm(true);
  }

  async function deleteOrder(id: string) {
    if (!confirm("Delete this order?")) return;
    await fetch(`http://localhost:4000/orders/${id}`, {
      method: "DELETE",
    });
    loadOrders();
  }

  /* ---------- UI ---------- */
  return (
    <div className="p-4 bg-white h-full">
      {/* HEADER */}
      <div className="flex flex-col gap-4 mb-4">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-red-800">
            Order Register
          </h1>

          <div className="flex gap-2">
            <button
              onClick={() => {
                setMode("ADD");
                setShowForm(true);
              }}
              className="bg-amber-600 text-white px-4 py-2 rounded"
            >
              New Order
            </button>

            <button
              onClick={exportOrdersToExcel}
              className="bg-green-700 text-white px-4 py-2 rounded"
            >
              Export Excel
            </button>
          </div>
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

      {/* FORM */}
       {showForm && (
        <div className="border p-4 rounded mb-4 shadow">
          <div className="grid grid-cols-2 gap-4">
            <input
              type="date"
              value={orderDate}
              onChange={e => setOrderDate(e.target.value)}
              className="border p-2 rounded"
            />

            <select
              value={customerName}
              onChange={e => setCustomerName(e.target.value)}
              className="border p-2 rounded"
            >
              <option value="">Select Customer</option>
              {customers.map(c => (
                <option key={c.id} value={c.customer_code}>
                  {c.customer_code}
                </option>
              ))}
            </select>

            <input
              placeholder="Salary"
              value={salary}
              onChange={e => setSalary(e.target.value)}
              className="border p-2 rounded"
            />
          </div>

          <div className="mt-4">
            <select
              className="border p-2 rounded w-full"
              onChange={e => addMaterial(e.target.value)}
            >
              <option value="">Add Material</option>
              {materials.map(m => (
                <option key={m.id} value={m.id}>
                  {m.material_name} (Stock: {m.stock})
                </option>
              ))}
            </select>
          </div>

          {orderItems.map((i, idx) => (
            <div key={idx} className="flex gap-2 mt-2">
              <span className="flex-1">{i.materialName}</span>
              <input
                type="number"
                value={i.qty}
                onChange={e => updateQty(idx, +e.target.value)}
                className="border w-24 px-2"
              />
              <Trash2
                className="text-red-600 cursor-pointer"
                onClick={() => removeItem(idx)}
              />
            </div>
          ))}

          {/* ===== COMPLETE MODE EXTRA FIELDS ===== */}
          {mode === "COMPLETE" && (
            <>
              <input
                type="number"
                placeholder="Product Count (Saree)"
                value={productCount}
                onChange={e => setProductCount(e.target.value)}
                className="border p-2 rounded mt-4 w-full"
              />

              {orderItems.map((i, idx) => (
                <div key={idx} className="flex gap-2 mt-2">
                  <span className="flex-1">
                    {i.materialName} Return Qty
                  </span>
                  <input
                    type="number"
                    value={i.returnQty || 0}
                    onChange={e => {
                      const copy = [...orderItems];
                      copy[idx].returnQty = +e.target.value;
                      setOrderItems(copy);
                    }}
                    className="border w-24 px-2"
                  />
                </div>
              ))}

              <input
                type="file"
                multiple
                accept="image/*"
                onChange={e =>
                  setImages(Array.from(e.target.files || []))
                }
                className="border p-2 rounded mt-3 w-full"
              />
            </>
          )}

          <div className="mt-4 flex gap-2">
            <button
              onClick={saveOrder}
              className="bg-green-600 text-white px-4 py-2 rounded"
            >
              {mode === "COMPLETE"
                ? "Complete Order"
                : editingId
                ? "Update Order"
                : "Save Order"}
            </button>
            <button
              onClick={resetForm}
              className="bg-gray-400 text-white px-4 py-2 rounded"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* TABLE */}
      <table className="w-full border-collapse">
        <thead className="bg-amber-100 border-b-2 border-red-700">
          <tr>
            <th>Date</th>
            <th>Customer</th>
            <th>Salary</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {filteredOrders.map(o => (
            <tr key={o.id} className="border hover:bg-yellow-50">
              <td>{o.order_date}</td>
              <td>{o.customer_name}</td>
              <td>{o.salary}</td>
              <td>{o.status}</td>
              <td className="flex gap-2">
                <Edit onClick={() => editOrder(o)} />
                <CheckCircle onClick={() => completeOrder(o)} />
                <Trash2 onClick={() => deleteOrder(o.id)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

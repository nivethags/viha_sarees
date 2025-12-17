import { useEffect, useState } from "react";
import { Trash2, CheckCircle } from "lucide-react";

interface Item {
  id: string;
  name: string;
  type: "PRODUCT" | "MATERIAL";
}

interface OrderItem {
  itemId: string;
  itemName: string;
  type: "PRODUCT" | "MATERIAL";
  qty: number;
  returnQty?: number;
}

interface Order {
  id: string;
  order_date: string;
  customer_name: string;
  salary: number;
  status: "PENDING" | "COMPLETED";
  items?: OrderItem[];
}

export default function OrderRegister() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);

  const [orderDate, setOrderDate] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [salary, setSalary] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [completeOrder, setCompleteOrder] = useState<Order | null>(null);
  const [image, setImage] = useState<File | null>(null);

  /* LOAD ORDERS */
  async function loadOrders() {
    const res = await fetch("http://localhost:4000/orders");
    setOrders(await res.json());
  }

  /* LOAD PRODUCTS + MATERIALS */
  async function loadItems() {
    const [products, materials] = await Promise.all([
      fetch("http://localhost:4000/products").then(r => r.json()),
      fetch("http://localhost:4000/materials/get-material").then(r => { 
        
       
        console.log(r);
      }
    
    ),
    ]);

    console.log("Material",materials);
    const mapped = [
      ...products.map((p: any) => ({
        id: p.id,
        name: p.product_name,
        type: "PRODUCT",
      })),
      ...materials.map((m: any) => ({
        id: m.id,
        name: m.material_name,
        type: "MATERIAL",
      })),
    ];

    console.log(mapped);

    setItems(mapped);
  }

  useEffect(() => {
    loadOrders();
    loadItems();
  }, []);

  function addItem(item: Item) {
    setOrderItems(prev => [
      ...prev,
      { itemId: item.id, itemName: item.name, type: item.type, qty: 1 },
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

  async function saveOrder() {
    if (!orderDate || !customerName || orderItems.length === 0) {
      alert("Fill all required fields");
      return;
    }

    await fetch("http://localhost:4000/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderDate,
        customerName,
        salary,
        items: orderItems.map(i => ({
          itemId: i.itemId,
          type: i.type,
          qty: i.qty,
        })),
      }),
    });

    setShowForm(false);
    setOrderItems([]);
    setOrderDate("");
    setCustomerName("");
    setSalary("");
    loadOrders();
  }

  async function submitCompletion() {
    if (!completeOrder) return;

    const form = new FormData();
    form.append(
      "returns",
      JSON.stringify(
        completeOrder.items?.map(i => ({
          itemId: i.itemId,
          returnQty: i.returnQty || 0,
        }))
      )
    );
    if (image) form.append("image", image);

    await fetch(
      `http://localhost:4000/orders/${completeOrder.id}/complete`,
      { method: "POST", body: form }
    );

    setCompleteOrder(null);
    setImage(null);
    loadOrders();
  }

  return (
    <div className="p-4 bg-white h-full">
      {/* HEADER */}
      <div className="flex justify-between mb-4">
        <h1 className="text-2xl font-bold text-red-800">Order Register</h1>
        <button
          onClick={() => setShowForm(true)}
          className="bg-amber-600 text-white px-4 py-2 rounded"
        >
          New Order
        </button>
      </div>

      {/* ORDER FORM */}
      {showForm && (
        <div className="border p-4 rounded mb-4 bg-white shadow">
          <div className="grid grid-cols-2 gap-4">
            <input type="date" value={orderDate} onChange={e => setOrderDate(e.target.value)} className="border p-2 rounded" />
            <input placeholder="Customer Name" value={customerName} onChange={e => setCustomerName(e.target.value)} className="border p-2 rounded" />
            <input placeholder="Salary" value={salary} onChange={e => setSalary(e.target.value)} className="border p-2 rounded" />
          </div>

          <div className="mt-4">
            <select
              className="border p-2 rounded w-full"
              onChange={e => {
                const item = items.find(i => i.id === e.target.value);
                if (item) addItem(item);
              }}
            >
              <option value="">Add Product / Material</option>
              {items.map(i => (
                <option key={i.id} value={i.id}>
                  {i.name} ({i.type})
                </option>
              ))}
            </select>
          </div>

          {orderItems.map((i, idx) => (
            <div key={idx} className="flex gap-2 mt-2">
              <span className="flex-1">{i.itemName}</span>
              <input
                type="number"
                className="border w-24 px-2"
                value={i.qty}
                onChange={e => updateQty(idx, +e.target.value)}
              />
              <Trash2 className="cursor-pointer text-red-600" onClick={() => removeItem(idx)} />
            </div>
          ))}

          <div className="mt-4 flex gap-2">
            <button onClick={saveOrder} className="bg-green-600 text-white px-4 py-2 rounded">
              Save Order
            </button>
            <button onClick={() => setShowForm(false)} className="bg-gray-400 text-white px-4 py-2 rounded">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* ORDER TABLE */}
      <table className="w-full border-collapse">
        <thead className="bg-amber-100 border-b-2 border-red-700">
          <tr>
            <th>Date</th>
            <th>Name</th>
            <th>Salary</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {orders.map(o => (
            <tr key={o.id} className="border hover:bg-yellow-50">
              <td>{o.order_date}</td>
              <td>{o.customer_name}</td>
              <td>{o.salary}</td>
              <td>{o.status}</td>
              <td>
                {o.status === "PENDING" && (
                  <button
                    onClick={() => setCompleteOrder(o)}
                    className="text-green-600"
                  >
                    <CheckCircle />
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* COMPLETE FORM */}
      {completeOrder && (
        <div className="border p-4 mt-4 rounded bg-white shadow">
          <h2 className="font-bold mb-2">Complete Order</h2>

          {completeOrder.items?.map((i, idx) => (
            <div key={idx} className="flex gap-2 mb-2">
              <span className="flex-1">{i.itemName}</span>
              <input
                type="number"
                placeholder="Return Qty"
                className="border px-2 w-24"
                onChange={e => {
                  const copy = { ...completeOrder };
                  copy.items![idx].returnQty = +e.target.value;
                  setCompleteOrder(copy);
                }}
              />
            </div>
          ))}

          <input type="file" onChange={e => setImage(e.target.files?.[0] || null)} />

          <button
            onClick={submitCompletion}
            className="mt-3 bg-green-600 text-white px-4 py-2 rounded"
          >
            Complete Order
          </button>
        </div>
      )}
    </div>
  );
}

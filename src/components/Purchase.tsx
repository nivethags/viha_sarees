import { useState, useEffect } from "react";
import { Trash2, Edit } from "lucide-react";

interface ProductEntry {
  id: string;
  productCode: string;
  productName: string;
}

interface PurchaseEntry {
  id: string;
  date: string;
  customerCode: string;
  productCode: string;
  productName: string;
  quantity: string;
}

export default function PurchaseRegister() {
  const [products, setProducts] = useState<ProductEntry[]>([]);
  const [purchases, setPurchases] = useState<PurchaseEntry[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);

  const [date, setDate] = useState("");
  const [customerCode, setCustomerCode] = useState("");
  const [selectedProduct, setSelectedProduct] =
    useState<ProductEntry | null>(null);
  const [quantity, setQuantity] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  /* -------- LOAD PRODUCTS -------- */
  useEffect(() => {
    const saved = localStorage.getItem("products");
    if (saved) setProducts(JSON.parse(saved));
  }, []);

  /* -------- LOAD PURCHASES -------- */
  useEffect(() => {
    const saved = localStorage.getItem("purchases");
    if (saved) setPurchases(JSON.parse(saved));
    setLoaded(true);
  }, []);

  /* -------- SAVE PURCHASES -------- */
  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem("purchases", JSON.stringify(purchases));
  }, [purchases, loaded]);

  function resetForm() {
    setDate("");
    setCustomerCode("");
    setSelectedProduct(null);
    setQuantity("");
    setEditingId(null);
  }

  /* -------- NEW PURCHASE -------- */
  function addNewPurchase() {
    resetForm();
    const nextNumber = purchases.length + 1;
    setCustomerCode(`CUST${nextNumber.toString().padStart(3, "0")}`);
    setShowForm(true);
  }

  /* -------- SAVE / UPDATE -------- */
  function savePurchase() {
    if (!date || !customerCode || !selectedProduct || !quantity) {
      alert("Please fill all fields");
      return;
    }

    if (editingId) {
      // UPDATE
      setPurchases((prev) =>
        prev.map((p) =>
          p.id === editingId
            ? {
                ...p,
                date,
                customerCode,
                productCode: selectedProduct.productCode,
                productName: selectedProduct.productName,
                quantity,
              }
            : p
        )
      );
    } else {
      // CREATE
      const newEntry: PurchaseEntry = {
        id: crypto.randomUUID(),
        date,
        customerCode,
        productCode: selectedProduct.productCode,
        productName: selectedProduct.productName,
        quantity,
      };
      setPurchases((prev) => [newEntry, ...prev]);
    }

    setShowForm(false);
    resetForm();
  }

  /* -------- EDIT -------- */
  function editPurchase(purchase: PurchaseEntry) {
    setEditingId(purchase.id);
    setDate(purchase.date);
    setCustomerCode(purchase.customerCode);
    setQuantity(purchase.quantity);

    const prod =
      products.find((p) => p.productCode === purchase.productCode) || null;
    setSelectedProduct(prod);

    setShowForm(true);
  }

  /* -------- DELETE -------- */
  function deletePurchase(id: string) {
    if (!confirm("Delete this purchase?")) return;
    setPurchases((prev) => prev.filter((p) => p.id !== id));
  }

  const filteredPurchases = purchases.filter(
    (p) =>
      p.customerCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.productName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="h-full flex flex-col bg-[#fefefe] p-4">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold text-red-800">Purchase Register</h1>
        <button
          onClick={addNewPurchase}
          className="bg-amber-600 text-white px-4 py-2 rounded hover:bg-amber-700"
        >
          New Purchase
        </button>
      </div>

      <input
        type="text"
        placeholder="Search by customer code or product..."
        className="border px-2 py-1 rounded mb-4"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />

      {showForm && (
        <div className="border p-4 rounded mb-4 bg-white shadow flex flex-col gap-2">
          <label>Date:</label>
          <input
            type="date"
            className="border px-2 py-1 rounded"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />

          <label>Customer Code:</label>
          <input
            className="border px-2 py-1 rounded bg-gray-100"
            value={customerCode}
            readOnly
          />

          <label>Product:</label>
          <select
            className="border px-2 py-1 rounded"
            value={selectedProduct?.id || ""}
            onChange={(e) => {
              const prod =
                products.find((p) => p.id === e.target.value) || null;
              setSelectedProduct(prod);
            }}
          >
            <option value="">Select Product</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.productCode} - {p.productName}
              </option>
            ))}
          </select>

          <label>Customer Quantity:</label>
          <input
            type="number"
            className="border px-2 py-1 rounded"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />

          <div className="flex gap-2 mt-2">
            <button
              onClick={savePurchase}
              className="bg-green-600 text-white px-4 py-2 rounded"
            >
              {editingId ? "Update" : "Save"}
            </button>
            <button
              onClick={() => {
                setShowForm(false);
                resetForm();
              }}
              className="bg-gray-400 text-white px-4 py-2 rounded"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <table className="w-full border-collapse bg-white">
        <thead className="bg-amber-100 border-b-2 border-red-700">
          <tr>
            <th className="border px-2 py-2">Sr No.</th>
            <th className="border px-2 py-2">Date</th>
            <th className="border px-2 py-2">Customer Code</th>
            <th className="border px-2 py-2">Product Code</th>
            <th className="border px-2 py-2">Product Name</th>
            <th className="border px-2 py-2">Customer Qty</th>
            <th className="border px-2 py-2">Action</th>
          </tr>
        </thead>
        <tbody>
          {filteredPurchases.length > 0 ? (
            filteredPurchases.map((p, index) => (
              <tr key={p.id} className="hover:bg-yellow-50">
                <td className="border px-2 py-1 text-center">{index + 1}</td>
                <td className="border px-2 py-1">{p.date}</td>
                <td className="border px-2 py-1 text-center">
                  {p.customerCode}
                </td>
                <td className="border px-2 py-1">{p.productCode}</td>
                <td className="border px-2 py-1">{p.productName}</td>
                <td className="border px-2 py-1">{p.quantity}</td>
                <td className="border px-2 py-1 text-center">
                  <div className="flex justify-center gap-3">
                    <button
                      onClick={() => editPurchase(p)}
                      className="text-blue-600 hover:text-blue-800"
                      title="Edit"
                    >
                      <Edit size={16} />
                    </button>
                    <button
                      onClick={() => deletePurchase(p.id)}
                      className="text-red-600 hover:text-red-800"
                      title="Delete"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={7} className="border px-2 py-2 text-center text-gray-500">
                {purchases.length === 0
                  ? "No purchases added yet."
                  : "No matching purchases found."}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

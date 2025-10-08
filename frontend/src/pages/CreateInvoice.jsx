import React from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Download } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { useNotifications } from "@/context/NotificationsContext";
import { invoiceAPI, customerAPI, supplierAPI, carTypeAPI } from "@/api";

function CreateInvoice() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { addNotification } = useNotifications();
  const [userData, setUserData] = React.useState(null);
  const [customers, setCustomers] = React.useState([]);
  const [suppliers, setSuppliers] = React.useState([]);
  const [carTypes, setCarTypes] = React.useState([]);

  // Load user data and fetch dropdown data
  React.useEffect(() => {
    const storedUserData = localStorage.getItem('userData');
    if (storedUserData) {
      setUserData(JSON.parse(storedUserData));
    }

    // Fetch customers
    const fetchCustomers = async () => {
      try {
        const data = await customerAPI.getAllCustomers();
        setCustomers(data?.data?.customers || []);
      } catch (error) {
        console.error('Error fetching customers:', error);
      }
    };

    // Fetch suppliers (items)
    const fetchSuppliers = async () => {
      try {
        const data = await supplierAPI.getAllSuppliers();
        setSuppliers(data?.data?.suppliers || []);
      } catch (error) {
        console.error('Error fetching suppliers:', error);
      }
    };

    // Fetch employees
    const fetchCarTypes = async () => {
      try {
        const data = await carTypeAPI.getAllCarTypes();
        setCarTypes(data?.data?.carTypes || []);
      } catch (error) {
        console.error('Error fetching car types:', error);
      }
    };

    fetchCustomers();
    fetchSuppliers();
    fetchCarTypes();
  }, []);

  const [formData, setFormData] = React.useState({
    invoiceNumber: "",
    date: new Date().toISOString().split("T")[0],
    customerName: "",
    customerCode: "",
    carType: ""
  });

  // Current item being entered (this will be shown in the table)
  const [currentItem, setCurrentItem] = React.useState({
    itemCode: "",
    itemName: "",
    quantity: 1,
    unitPrice: 0,
    total: 0
  });

  const [invoiceItems, setInvoiceItems] = React.useState([]);

  // Calculate total when quantity or unit price changes for current item
  React.useEffect(() => {
    const newTotal = currentItem.quantity * currentItem.unitPrice;
    setCurrentItem(prev => ({ ...prev, total: newTotal }));
  }, [currentItem.quantity, currentItem.unitPrice]);

  const addNewItem = () => {
    // Validate current item
    if (!currentItem.itemCode || !currentItem.itemName || currentItem.quantity <= 0) {
      toast({
        title: "خطأ في البيانات",
        description: "الرجاء إدخال كود الصنف واسم الصنف والكمية",
        variant: "destructive"
      });
      return;
    }

    // Check for duplicate item code - REMOVED to allow same item multiple times
    // if (invoiceItems.some(item => item.itemCode === currentItem.itemCode)) {
    //   toast({
    //     title: "خطأ في البيانات",
    //     description: `الصنف بكود ${currentItem.itemCode} موجود بالفعل في الفاتورة`,
    //     variant: "destructive"
    //   });
    //   return;
    // }

    // Add current item to invoice items with snapshot of current form data
    setInvoiceItems([
      ...invoiceItems,
      {
        ...currentItem,
        id: Date.now(), // Add unique ID
        // Store snapshot of form data at the time of adding
        invoiceNumber: formData.invoiceNumber,
        date: formData.date,
        customerName: formData.customerName,
        customerCode: formData.customerCode,
        carType: formData.carType
      }
    ]);

    // Clear current item form
    setCurrentItem({
      itemCode: "",
      itemName: "",
      quantity: 1,
      unitPrice: 0,
      total: 0
    });

    toast({
      title: "تم إضافة البند",
      description: "تم إضافة البند إلى الفاتورة بنجاح"
    });
  };

  const removeItem = (id) => {
    setInvoiceItems(invoiceItems.filter(item => item.id !== id));
  };

  const updateCurrentItem = (field, value) => {
    setCurrentItem(prev => {
      const updatedItem = { ...prev, [field]: value };
      
      // If itemCode is being changed, auto-fill other fields
      if (field === 'itemCode') {
        const supplier = suppliers.find(s => s.itemCode === value);
        if (supplier) {
          updatedItem.itemName = supplier.name;
          updatedItem.unitPrice = supplier.unitPrice || 0;
          updatedItem.quantity = supplier.defaultQuantity || 1;
          updatedItem.total = (supplier.unitPrice || 0) * (supplier.defaultQuantity || 1);
        }
      }
      
      return updatedItem;
    });
  };

  const handleCustomerChange = (customerId) => {
    const customer = customers.find(c => c._id === customerId);
    if (customer) {
      setFormData(prev => ({
        ...prev,
        customerName: customer.customerName,
        customerCode: customer.customerCode
      }));
    }
  };

  const handleSupplierChange = (supplierId) => {
    const supplier = suppliers.find(s => s._id === supplierId);
    if (supplier) {
      setCurrentItem(prev => ({
        ...prev,
        itemCode: supplier.itemCode,
        itemName: supplier.name,
        unitPrice: supplier.unitPrice || 0,
        quantity: supplier.defaultQuantity || 1,
        total: (supplier.unitPrice || 0) * (supplier.defaultQuantity || 1)
      }));
    }
  };

  const handleExcelExport = async () => {
    try {
      // First create the invoice if it doesn't exist
      if (!formData.invoiceNumber) {
        toast({
          title: "خطأ في التصدير",
          description: "يجب إنشاء الفاتورة أولاً قبل التصدير",
          variant: "destructive"
        });
        return;
      }

      // For now, we'll show a message that export will be available after saving
      toast({
        title: "تصدير Excel",
        description: "سيتم إضافة وظيفة التصدير بعد حفظ الفاتورة",
        variant: "default"
      });
    } catch (error) {
      console.error('Error exporting to Excel:', error);
      toast({
        title: "خطأ في التصدير",
        description: "تعذر تصدير الفاتورة إلى Excel",
        variant: "destructive"
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      // Validate required fields
      if (!formData.customerName || !formData.customerName.trim()) {
        toast({
          title: "خطأ في البيانات",
          description: "اسم العميل مطلوب",
          variant: "destructive"
        });
        return;
      }

      if (invoiceItems.length === 0) {
        toast({
          title: "خطأ في البيانات",
          description: "يجب إضافة بند واحد على الأقل للفاتورة",
          variant: "destructive"
        });
        return;
      }

      // Format invoice items
      const formattedItems = invoiceItems.map(item => ({
        itemCode: item.itemCode || "",
        itemName: item.itemName || "",
        quantity: Number(item.quantity) || 1,
        unitPrice: Number(item.unitPrice) || 0,
        total: Number(item.total) || 0
      }));

      const invoiceData = {
        customerName: formData.customerName.trim(),
        customerCode: formData.customerCode,
        carType: formData.carType || "",
        invoiceNumber: formData.invoiceNumber || "",
        invoiceDate: formData.date,
        items: formattedItems,
        totalAmount: Number(invoiceItemsTotal) || 0,
        paidAmount: Number(formData.paidAmount) || 0,
        notes: "",
        paymentMethod: "نقدي"
      };

      console.log('🔄 Creating invoice with data:', invoiceData);
      
      const response = await invoiceAPI.createInvoice(invoiceData);
      console.log('✅ Invoice creation response:', response);
      
      if (response?.data?.invoice) {
        toast({
          title: "تم إنشاء الفاتورة",
          description: "تم إنشاء الفاتورة بنجاح"
        });

        // Send notification
        addNotification({
          type: 'invoice-created',
          title: "تم إنشاء فاتورة جديدة",
          message: `قام الموظف ${userData?.name || 'المسؤول'} بإنشاء فاتورة جديدة برقم ${response.data.invoice.invoiceNumber} للعميل ${formData.customerName}.`,
          path: `/invoices?invoiceId=${response.data.invoice.id}`,
          icon: 'FileText',
          color: 'purple'
        });

        navigate("/invoices");
      }
    } catch (error) {
      console.error('Error creating invoice:', error);
      toast({
        title: "خطأ في إنشاء الفاتورة",
        description: error.message || "تعذر إنشاء الفاتورة",
        variant: "destructive"
      });
    }
  };

  return (
        <div className="container mx-auto p-6 max-w-7xl">
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Invoice Header */}
            <div className="bg-white rounded-lg shadow p-6">
              <h1 className="text-3xl font-bold mb-6 text-center">إنشاء فاتورة جديدة</h1>

              {/* Horizontal Invoice Details Bar */}
              <div className="bg-blue-600 text-white p-4 rounded-lg mb-6">
                <div className="flex flex-wrap gap-4 items-center justify-between">
                  {/* رقم الفاتورة */}
                  <div className="flex items-center gap-2">
                    <Label className="text-white font-semibold">رقم الفاتورة:</Label>
                    <Input
                      value={formData.invoiceNumber}
                      onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })}
                      placeholder="أدخل رقم الفاتورة"
                      className="w-32 bg-white text-black"
                    />
                  </div>

                  {/* التاريخ */}
                  <div className="flex items-center gap-2">
                    <Label className="text-white font-semibold">التاريخ:</Label>
                    <Input
                      type="date"
                      value={formData.date}
                      onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                      required
                      max={new Date().toISOString().split("T")[0]}
                      className="w-32 bg-white text-black"
                    />
                  </div>

                  {/* اسم العميل */}
                  <div className="flex items-center gap-2">
                    <Label className="text-white font-semibold">اسم العميل:</Label>
                    <select
                      value={customers.find(c => c.customerName === formData.customerName)?._id || ""}
                      onChange={(e) => handleCustomerChange(e.target.value)}
                      className="w-40 px-3 py-2 bg-white text-black rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-300"
                    >
                      <option value="">اختر العميل</option>
                      {customers.map(customer => (
                        <option key={customer._id} value={customer._id}>
                          {customer.customerName}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* كود العميل */}
                  <div className="flex items-center gap-2">
                    <Label className="text-white font-semibold">كود العميل:</Label>
                    <Input
                      value={formData.customerCode}
                      readOnly
                      className="w-24 bg-gray-100 text-black"
                    />
                  </div>

                  {/* اسم المندوب */}
                  <div className="flex items-center gap-2">
                    <Label className="text-white font-semibold">اسم المندوب:</Label>
                    <select
                      value={carTypes.find(c => c.name === formData.carType)?._id || ""}
                      onChange={(e) => {
                        const carType = carTypes.find(ct => ct._id === e.target.value);
                        setFormData({ ...formData, carType: carType?.name || "" });
                      }}
                      className="w-32 px-3 py-2 bg-white text-black rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-300"
                    >
                      <option value="">اختر المندوب</option>
                      {carTypes.map(carType => (
                        <option key={carType._id} value={carType._id}>
                          {carType.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* كود الصنف */}
                  <div className="flex items-center gap-2">
                    <Label className="text-white font-semibold">كود الصنف:</Label>
                    <select
                      value={suppliers.find(s => s.itemCode === currentItem.itemCode)?._id || ""}
                      onChange={(e) => handleSupplierChange(e.target.value)}
                      className="w-32 px-3 py-2 bg-white text-black rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-300"
                    >
                      <option value="">اختر الصنف</option>
                      {suppliers.map(supplier => (
                        <option key={supplier._id} value={supplier._id}>
                          {supplier.itemCode}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* اسم الصنف */}
                  <div className="flex items-center gap-2">
                    <Label className="text-white font-semibold">اسم الصنف:</Label>
                    <Input
                      value={currentItem.itemName}
                      readOnly
                      className="w-32 bg-gray-100 text-black"
                    />
                  </div>

                  {/* الكمية */}
                  <div className="flex items-center gap-2">
                    <Label className="text-white font-semibold">الكمية:</Label>
                    <Input
                      type="number"
                      value={currentItem.quantity}
                      onChange={(e) => setCurrentItem({ ...currentItem, quantity: Number(e.target.value) })}
                      min="1"
                      className="w-20 bg-white text-black"
                    />
                  </div>
                </div>
              </div>

              {/* Company Info */}
              <div className="text-center mb-6">
                <div className="text-2xl font-bold mb-2">الدولية للنقل السياحي</div>
                <div className="text-sm text-gray-600">
                  <div>27ش ميدان ابن الحكم، امام دنيا الجمبري</div>
                  <div>برج المرمر، الدور السادس</div>
                  <div>حلمية الزيتون، القاهرة</div>
                </div>
              </div>

          {/* Invoice Items Table */}
          <div className="overflow-x-auto">
            <table className="w-full mb-6">
              <thead>
                <tr className="bg-gray-50">
                  <th className="p-3 text-right border">رقم الفاتورة</th>
                  <th className="p-3 text-right border">التاريخ</th>
                  <th className="p-3 text-right border">اسم العميل</th>
                  <th className="p-3 text-right border">كود العميل</th>
                  <th className="p-3 text-right border">اسم المندوب</th>
                  <th className="p-3 text-right border">كود الصنف</th>
                  <th className="p-3 text-right border">الكمية</th>
                  <th className="p-3 text-right border">اسم الصنف</th>
                  <th className="p-3 text-center border">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {/* Show current item if it has data */}
                {currentItem.itemCode && (
                  <tr className="border-b bg-blue-50">
                    <td className="p-3 border">{formData.invoiceNumber}</td>
                    <td className="p-3 border">{formData.date}</td>
                    <td className="p-3 border">{formData.customerName}</td>
                    <td className="p-3 border">{formData.customerCode}</td>
                    <td className="p-3 border">{formData.carType}</td>
                    <td className="p-3 border">{currentItem.itemCode}</td>
                    <td className="p-3 border">{currentItem.quantity}</td>
                    <td className="p-3 border">{currentItem.itemName}</td>
                    <td className="p-3 border text-center">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={addNewItem}
                        className="flex items-center gap-1"
                      >
                        <Plus className="h-4 w-4" />
                        إضافة
                      </Button>
                    </td>
                  </tr>
                )}
                
                {/* Show added items */}
                {invoiceItems.map((item) => (
                  <tr key={item.id} className="border-b">
                    <td className="p-3 border">{item.invoiceNumber}</td>
                    <td className="p-3 border">{item.date}</td>
                    <td className="p-3 border">{item.customerName}</td>
                    <td className="p-3 border">{item.customerCode}</td>
                    <td className="p-3 border">{item.carType}</td>
                    <td className="p-3 border">{item.itemCode}</td>
                    <td className="p-3 border">{item.quantity}</td>
                    <td className="p-3 border">{item.itemName}</td>
                    <td className="p-3 border text-center">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeItem(item.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
                
                {/* Show empty state if no items */}
                {!currentItem.itemCode && invoiceItems.length === 0 && (
                  <tr>
                    <td colSpan="9" className="p-8 text-center text-gray-500">
                      لا توجد أصناف مضافة بعد. ابدأ بإدخال كود الصنف أعلاه.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

        </div>

            {/* Form Actions */}
            <div className="flex justify-end gap-4">
              <Button
                type="button"
                variant="outline"
                onClick={handleExcelExport}
                className="flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                تصدير Excel
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("/invoices")}
              >
                إلغاء
              </Button>
              <Button type="submit">
                حفظ الفاتورة
              </Button>
            </div>
      </form>
    </div>
  );
}

export default CreateInvoice; 
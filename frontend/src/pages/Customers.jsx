import React from "react";
import { motion } from "framer-motion";
import { Plus, Search, Edit, Trash2, User, FileDown, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PhoneInput } from "@/components/ui/phone-input";
import { PermissionButton, withPermissionCheck } from "@/components/auth";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/components/ui/use-toast";
import { useLocalStorage } from "@/lib/hooks/useLocalStorage";
import { updateTripsWithCustomer } from "@/lib/utils/customerSync";
// Phone validation imports removed - not needed anymore
import * as XLSX from 'xlsx';
import { customerAPI, employeeAPI, carTypeAPI } from "@/api";

// Function to generate a unique customer ID
const generateCustomerId = (existingCustomers) => {
  // Only consider customers with a valid customerId
  const validCustomers = existingCustomers.filter(
    c => typeof c.customerId === "string" && c.customerId.startsWith("CUST-") && c.customerId.split("-")[1]
  );
  const lastCustomer = [...validCustomers].sort((a, b) => {
    const numA = parseInt(a.customerId.replace("CUST-", "")) || 0;
    const numB = parseInt(b.customerId.replace("CUST-", "")) || 0;
    return numB - numA;
  })[0];
  if (!lastCustomer) return "CUST-001";

  const lastNumber = parseInt(lastCustomer.customerId.split("-")[1]) || 0;
  return `CUST-${String(lastNumber + 1).padStart(3, "0")}`;
};

function Customers() {
  const [customers, setCustomers] = React.useState([]);
  const [trips] = useLocalStorage("trips", []);
  const [employees, setEmployees] = React.useState([]);
  const [carTypes, setCarTypes] = React.useState([]);
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const [isCarTypeDialogOpen, setIsCarTypeDialogOpen] = React.useState(false);
  const [customerToDelete, setCustomerToDelete] = React.useState(null);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [newCarTypeName, setNewCarTypeName] = React.useState("");
  
  // Load user data from localStorage
  const [userData, setUserData] = React.useState(null);
  const [isEmployeeRole, setIsEmployeeRole] = React.useState(false);
  
  // Load user data on component mount
  React.useEffect(() => {
    try {
      const storedUserData = localStorage.getItem('userData');
      if (storedUserData) {
        const parsedUserData = JSON.parse(storedUserData);
        setUserData(parsedUserData);
        
        // Check if user has employee role only
        setIsEmployeeRole(parsedUserData.role === 'employee');
      }
    } catch (error) {
      console.error('خطأ في قراءة بيانات المستخدم:', error);
    }
  }, []);
  
  const [formData, setFormData] = React.useState({
    customerName: "",
    customerCode: "",
    assignedEmployee: "",
    carType: "",
    notes: ""
  });
  
  // State for validation errors (phone validation removed)
  const [validationErrors, setValidationErrors] = React.useState({});
  
  // Set the employee field to the current user's _id if they have employee role
  React.useEffect(() => {
    if (userData && isEmployeeRole && employees.length > 0) {
      const found = employees.find(emp => emp.name === userData.name);
      setFormData(prev => ({
        ...prev,
        assignedEmployee: found ? found._id : ""
      }));
    }
  }, [userData, isEmployeeRole, employees]);
  


  // Fetch customers from backend on mount
  React.useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const data = await customerAPI.getAllCustomers();
        setCustomers(data?.data?.customers || []);
      } catch (error) {
        toast({
          title: "خطأ في تحميل العملاء",
          description: error.message || "تعذر تحميل بيانات العملاء من الخادم.",
          variant: "destructive",
        });
      }
    };
    fetchCustomers();
  }, [toast]);

  // Fetch employees from backend on mount
  React.useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const data = await employeeAPI.getAllEmployees();
        setEmployees(data?.data?.employees || []);
      } catch (error) {
        toast({
          title: "خطأ في تحميل الموظفين",
          description: error.message || "تعذر تحميل بيانات الموظفين من الخادم.",
          variant: "destructive",
        });
      }
    };
    fetchEmployees();
  }, [toast]);

  // Fetch car types from backend on mount
  React.useEffect(() => {
    const fetchCarTypes = async () => {
      try {
        console.log('🔄 Fetching car types...');
        const data = await carTypeAPI.getAllCarTypes();
        console.log('🔄 Car types API response:', data);
        const carTypesList = data?.data?.carTypes || [];
        console.log('🔄 Car types list:', carTypesList);
        setCarTypes(carTypesList);
      } catch (error) {
        console.error('❌ Error fetching car types:', error);
        toast({
          title: "خطأ في تحميل أنواع السيارات",
          description: error.message || "تعذر تحميل أنواع السيارات من الخادم.",
          variant: "destructive",
        });
      }
    };
    fetchCarTypes();
  }, [toast]);

  // Filter customers based on search term and user role
  const filteredCustomers = React.useMemo(() => {
    // First filter by user role - if employee, only show their customers
    const roleFilteredCustomers = isEmployeeRole && userData
      ? customers.filter(customer => customer.assignedEmployee === userData.name)
      : customers;
    
    // Then filter by search term
    return roleFilteredCustomers.filter((customer) => {
      const searchLower = searchTerm.toLowerCase();
      return (
        (customer.customerName || '').toLowerCase().includes(searchLower) ||
        ((customer.assignedEmployee || '').toLowerCase().includes(searchLower))
      );
    });
  }, [customers, searchTerm, isEmployeeRole, userData]);

  // Original function to add customer
  const _handleAdd = () => {
    setFormData({
      customerName: "",
      customerCode: "",
      assignedEmployee: employees.length > 0 ? employees[0]._id : "",
      carType: "",
      notes: ""
    });
    setIsDialogOpen(true);
  };
  
  // Protected function with permission check
  const handleAdd = withPermissionCheck(_handleAdd, "customers", "add");

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Reset validation errors
    setValidationErrors({});
    
    // Validate form
    if (!formData.customerName.trim()) {
      toast({
        title: "خطأ في البيانات",
        description: "يرجى إدخال اسم العميل",
        variant: "destructive"
      });
      return;
    }

    // Validate customer code
    if (!String(formData.customerCode).trim() || isNaN(Number(formData.customerCode))) {
      toast({
        title: "خطأ في البيانات",
        description: "يرجى إدخال كود العميل (أرقام فقط)",
        variant: "destructive"
      });
      return;
    }
    
    // Phone and WhatsApp validation removed - not needed anymore

    // Add validation for employee
    if (!formData.assignedEmployee) {
      toast({
        title: "خطأ في البيانات",
        description: "يرجى اختيار الموظف المسؤول",
        variant: "destructive"
      });
      return;
    }

    // Format the phone numbers


    // Check if a customer with this phone number already exists
    const existingCustomer = customers.find(customer => String(customer.customerCode) === String(formData.customerCode));
    
    if (existingCustomer) {
      toast({
        title: "كود العميل مستخدم بالفعل",
        description: "يوجد عميل آخر بنفس الكود.",
        variant: "destructive"
      });
      return;
    }

    try {
      await customerAPI.createCustomer({
        customerName: formData.customerName,
        customerCode: Number(formData.customerCode),
        carType: formData.carType,
        assignedEmployee: formData.assignedEmployee,
        notes: formData.notes,
      });
      toast({ title: "تم إضافة العميل", description: "تم إضافة العميل بنجاح" });
      setIsDialogOpen(false);
      // Refresh customers from backend
      const data = await customerAPI.getAllCustomers();
      setCustomers(data?.data?.customers || []);
    } catch (error) {
      toast({
        title: "خطأ في إضافة العميل",
        description: error.message || "تعذر إضافة العميل.",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (customer) => {
    setFormData({
      customerName: customer.customerName,
      customerCode: customer.customerCode,
      carType: customer.carType || "",
      assignedEmployee: customer.assignedEmployee?._id || customer.assignedEmployee || "",
      notes: customer.notes || ""
    });
    setCustomerToDelete(customer); // Reusing this state for editing
    setIsDialogOpen(true);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    
    // Reset validation errors
    setValidationErrors({});
    
    // Validate form
    if (!formData.customerName.trim()) {
      toast({
        title: "خطأ في البيانات",
        description: "يرجى إدخال اسم العميل",
        variant: "destructive"
      });
      return;
    }

    if (!String(formData.customerCode).trim() || isNaN(Number(formData.customerCode))) {
      toast({
        title: "خطأ في البيانات",
        description: "يرجى إدخال كود العميل (أرقام فقط)",
        variant: "destructive"
      });
      return;
    }
    
    // Phone and WhatsApp validation removed - not needed anymore

    // Format the phone number
    // Check if another customer (not the one being edited) has the same phone number
    const duplicateCode = customers.find(customer => 
      String(customer.customerCode) === String(formData.customerCode) && customer._id !== customerToDelete._id
    );
    
    if (duplicateCode) {
      toast({
        title: "كود العميل مستخدم بالفعل",
        description: "يوجد عميل آخر بنفس الكود.",
        variant: "destructive"
      });
      return;
    }

    try {
      await customerAPI.updateCustomer(customerToDelete._id, {
        customerName: formData.customerName,
        customerCode: Number(formData.customerCode),
        carType: formData.carType,
        assignedEmployee: formData.assignedEmployee,
        notes: formData.notes,
      });
      toast({ title: "تم تحديث العميل", description: "تم تحديث بيانات العميل بنجاح" });
      setIsDialogOpen(false);
      setCustomerToDelete(null);
      // Refresh customers from backend
      const data = await customerAPI.getAllCustomers();
      setCustomers(data?.data?.customers || []);
    } catch (error) {
      toast({
        title: "خطأ في تحديث العميل",
        description: error.message || "تعذر تحديث بيانات العميل.",
        variant: "destructive",
      });
    }
  };

  const handleDelete = (customer) => {
    setCustomerToDelete(customer);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    try {
      await customerAPI.deleteCustomer(customerToDelete._id);
      toast({ title: "تم حذف العميل", description: "تم حذف العميل بنجاح" });
      setIsDeleteDialogOpen(false);
      setCustomerToDelete(null);
      // Refresh customers from backend
      const data = await customerAPI.getAllCustomers();
      setCustomers(data?.data?.customers || []);
    } catch (error) {
      toast({
        title: "خطأ في حذف العميل",
        description: error.message || "تعذر حذف العميل.",
        variant: "destructive",
      });
    }
  };

  // Car type management functions
  const handleOpenCarTypeDialog = () => {
    setIsCarTypeDialogOpen(true);
  };

  const handleSaveCarType = async () => {
    if (!newCarTypeName.trim()) {
      toast({
        title: "خطأ",
        description: "يرجى إدخال اسم نوع السيارة",
        variant: "destructive",
      });
      return;
    }

    try {
      await carTypeAPI.addCarType(newCarTypeName.trim());
      toast({
        title: "تم الحفظ",
        description: `تم إضافة نوع السيارة ${newCarTypeName.trim()} بنجاح.`,
        className: "bg-green-50 border-green-200",
      });
      setNewCarTypeName("");
      // Refresh car types from backend
      const data = await carTypeAPI.getAllCarTypes();
      setCarTypes(data?.data?.carTypes || []);
    } catch (error) {
      toast({
        title: "خطأ في إضافة نوع السيارة",
        description: error.message || "تعذر إضافة نوع السيارة.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteCarType = async (carTypeId) => {
    try {
      await carTypeAPI.deleteCarType(carTypeId);
      toast({
        title: "تم الحذف",
        description: "تم حذف نوع السيارة بنجاح.",
        variant: "destructive",
      });
      // Refresh car types from backend
      const data = await carTypeAPI.getAllCarTypes();
      setCarTypes(data?.data?.carTypes || []);
    } catch (error) {
      toast({
        title: "خطأ في حذف نوع السيارة",
        description: error.message || "تعذر حذف نوع السيارة.",
        variant: "destructive",
      });
    }
  };

  // Function to export customers to Excel
  const handleExportToExcel = () => {
    try {
      // Create the worksheet data
      const worksheetData = filteredCustomers.map(customer => ({
        'رقم العميل': customer.customerCode,
        'اسم العميل': customer.customerName,
        'نوع السيارة': customer.carType || 'غير محدد',
        'الموظف المسؤول': typeof customer.assignedEmployee === 'object'
          ? customer.assignedEmployee?.name || ''
          : customer.assignedEmployee || '',
        'ملاحظات': customer.notes || ''
      }));

      // Convert worksheet data to Excel file
      const worksheet = XLSX.utils.json_to_sheet(worksheetData, { skipHeader: false });
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Customers");
      
      // Generate Excel file
      XLSX.writeFile(workbook, `customers-${new Date().toISOString().split('T')[0]}.xlsx`);

      toast({
        title: "تم التصدير بنجاح",
        description: `تم تصدير ${worksheetData.length} عميل إلى ملف Excel`,
      });
    } catch (error) {
      console.error('Error exporting to Excel:', error);
      toast({
        title: "خطأ في التصدير",
        description: "حدث خطأ أثناء تصدير البيانات",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 dark:text-white">
            إدارة العملاء ({filteredCustomers.length})
          </h1>
          {isEmployeeRole && userData && (
            <p className="text-sm text-blue-600 mt-1">
              عرض العملاء المسجلين من خلال: {userData.name}
            </p>
          )}
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
        <PermissionButton 
          section="customers" 
          action="add" 
          onClick={handleAdd} 
          className="flex items-center gap-1"
        >
          <Plus className="h-4 w-4" />
          <span>إضافة عميل</span>
        </PermissionButton>
        <Button
          variant="outline"
          onClick={handleOpenCarTypeDialog}
          className="text-blue-600 border-blue-600 hover:bg-blue-50 hover:text-blue-700 flex items-center gap-1"
        >
          <Settings className="h-4 w-4" />
          <span>أنواع السيارات</span>
        </Button>
          <Button 
            variant="outline"
            className="flex items-center gap-2" 
            onClick={handleExportToExcel}
          >
            <FileDown className="h-4 w-4" />
            تصدير كملف Excel
          </Button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="flex gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-2.5 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="بحث عن عميل..."
              className="w-full pr-10 pl-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b dark:border-gray-700">
                <th className="text-right py-3 px-4">اسم العميل</th>
                <th className="text-right py-3 px-4">كود العميل</th>
                <th className="text-center py-3 px-4">نوع السيارة</th>
                <th className="text-center py-3 px-4">الموظف المسؤول</th>
                <th className="text-center py-3 px-4">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filteredCustomers.map((customer) => (
                <motion.tr
                  key={customer._id || customer.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="border-b dark:border-gray-700"
                >
                  <td className="py-3 px-4 font-bold">{customer.customerName}</td>
                  <td className="py-3 px-4">{customer.customerCode}</td>
                  <td className="py-3 px-4 text-center">
                    {customer.carType ? (
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                        {customer.carType}
                      </span>
                    ) : (
                      <span className="text-gray-400 text-sm">غير محدد</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-blue-600 bg-blue-50 text-center">
                    {customer.assignedEmployee?.name || ""}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <div className="flex gap-2 justify-center">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEdit(customer)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(customer)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </motion.tr>
              ))}
              {filteredCustomers.length === 0 && (
                <tr>
                  <td colSpan="6" className="py-4 text-center text-gray-500">
                    لا يوجد عملاء مطابقين للبحث
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>
              {customerToDelete ? "تعديل بيانات العميل" : "إضافة عميل جديد"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={customerToDelete ? handleUpdate : handleSubmit}>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="name">اسم العميل</Label>
                <Input
                  id="name"
                  value={formData.customerName}
                  onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                  required
                />
              </div>
              
              <div className="grid gap-2">
                <Label htmlFor="code">كود العميل</Label>
                <Input
                  id="code"
                  value={formData.customerCode}
                  onChange={(e) => setFormData({ ...formData, customerCode: e.target.value.replace(/[^0-9]/g, '') })}
                  placeholder="ادخل كود العميل (أرقام فقط)"
                  required
                />
              </div>
              
              {/* Phone and WhatsApp removed per new requirement */}
              
              <div className="grid gap-2">
                <Label htmlFor="carType">نوع السيارة (اختياري)</Label>
                <select
                  id="carType"
                  value={formData.carType}
                  onChange={(e) => setFormData({ ...formData, carType: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">اختر نوع السيارة</option>
                  {carTypes.length > 0 ? (
                    carTypes.map((carType) => (
                      <option key={carType._id} value={carType.name}>
                        {carType.name}
                      </option>
                    ))
                  ) : (
                    <option disabled>جاري تحميل أنواع السيارات...</option>
                  )}
                </select>
                {carTypes.length === 0 && (
                  <p className="text-sm text-gray-500">لا توجد أنواع سيارات متاحة</p>
                )}
              </div>
              
              <div className="grid gap-2">
                <Label htmlFor="employee">الموظف المسؤول</Label>
                {isEmployeeRole ? (
                  <input
                    id="employee"
                    className="w-full p-2 border rounded-lg bg-gray-100"
                    value={formData.assignedEmployee}
                    readOnly
                    disabled
                  />
                ) : (
                  <select
                    id="employee"
                    className="w-full p-2 border rounded-lg"
                    value={formData.assignedEmployee}
                    onChange={(e) => setFormData({ ...formData, assignedEmployee: e.target.value })}
                    required
                  >
                    <option value="">اختر الموظف المسؤول</option>
                    {employees.map((employee) => (
                      <option key={employee._id || employee.id} value={employee._id}>
                        {employee.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              
              <div className="grid gap-2">
                <Label htmlFor="notes">ملاحظات</Label>
                <textarea
                  id="notes"
                  className="w-full p-2 border rounded-lg min-h-[100px]"
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData({ ...formData, notes: e.target.value })
                  }
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="submit">
                {customerToDelete ? "تحديث" : "إضافة"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد الحذف</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من حذف العميل "{customerToDelete?.customerName}"؟ لا يمكن التراجع عن هذا الإجراء.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-600 hover:bg-red-700">
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog for Managing Car Types */}
      <Dialog open={isCarTypeDialogOpen} onOpenChange={setIsCarTypeDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>إدارة أنواع السيارات</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Add new car type */}
            <div className="flex gap-2">
              <Input
                placeholder="اسم نوع السيارة الجديد"
                value={newCarTypeName}
                onChange={(e) => setNewCarTypeName(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSaveCarType()}
              />
              <Button onClick={handleSaveCarType} className="bg-green-600 hover:bg-green-700">
                إضافة
              </Button>
            </div>
            
            {/* List of existing car types */}
            <div className="max-h-60 overflow-y-auto">
              <div className="space-y-2">
                {carTypes.map((carType) => (
                  <div key={carType._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="font-medium">{carType.name}</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteCarType(carType._id)}
                      className="text-red-600 border-red-600 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                {carTypes.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    لا توجد أنواع سيارات مسجلة
                  </div>
                )}
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCarTypeDialogOpen(false)}>
              إغلاق
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default Customers;

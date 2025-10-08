
import React, { useEffect, useState, useRef } from "react";
import { motion } from "framer-motion";
import { useLocalStorage } from "@/lib/hooks/useLocalStorage";
import { useNotifications } from "@/context/NotificationsContext";
import { employeeAPI, customerAPI, supplierAPI, tripAPI } from "@/api";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
  Area,
  AreaChart
} from "recharts";
import {
  Users,
  UserCheck,
  Calendar,
  Clock,
  DollarSign,
  TrendingUp,
  Truck,
  Map,
  Car,
  Award,
  Medal,
  ChevronDown
} from "lucide-react";
import { format, subMonths, startOfYear, endOfMonth, eachMonthOfInterval } from "date-fns";
import { ar } from "date-fns/locale";
import { TripDetailsDialog } from "@/features/trips/components/TripDetailsDialog";

function Dashboard() {
  // State for real data from backend
  const [employees, setEmployees] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [trips, setTrips] = useState([]);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [recentTrips, setRecentTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  
  // Fallback to localStorage data
  const [localStorageEmployees] = useLocalStorage("employees", []);
  const [localStorageTrips] = useLocalStorage("trips", []);
  const [localStorageSuppliers] = useLocalStorage("suppliers", []);
  const [localStorageCustomers] = useLocalStorage("customers", []);
  
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [isTargetSectionOpen, setIsTargetSectionOpen] = useState(true);
  
  // استخدام مفتاح userData بدلاً من currentUser للحصول على بيانات المستخدم الحالي
  const [userData, setUserData] = useState(null);
  const { notifyTargetAchievement } = useNotifications();

  // Fetch real data from backend
  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Check authentication token
      const authToken = localStorage.getItem('authToken');
      console.log('🔐 Auth token exists:', !!authToken);
      if (authToken) {
        console.log('🔐 Auth token (first 20 chars):', authToken.substring(0, 20) + '...');
      }
      
      // Fetch dashboard stats first (public endpoint - no auth required)
      const dashboardStatsResponse = await employeeAPI.getDashboardStats();
      
      if (dashboardStatsResponse.status === 'success') {
        const stats = dashboardStatsResponse.data.statistics;
        const dashboardEmployees = dashboardStatsResponse.data.employees || [];
        const dashboardRecentTrips = dashboardStatsResponse.data.recentTrips || [];
        
        setEmployees(dashboardEmployees);
        setDashboardStats(stats);
        setRecentTrips(dashboardRecentTrips);
        setLastUpdate(new Date());
        
        console.log('✅ Dashboard stats fetched successfully:', {
          totalEmployees: stats.totalEmployees,
          activeEmployees: stats.activeEmployees,
          managerCount: stats.managerCount,
          employeeCount: stats.employeeCount,
          totalCustomers: stats.totalCustomers,
          totalSuppliers: stats.totalSuppliers,
          todaysTripsCount: stats.todaysTripsCount,
          upcomingTripsCount: stats.upcomingTripsCount,
          monthlyRevenue: stats.monthlyRevenue
        });
        console.log('📊 Dashboard employees data:', dashboardEmployees);
        console.log('📊 Recent trips data:', dashboardRecentTrips);
      } else {
        console.warn('⚠️ Failed to fetch dashboard stats, using localStorage data');
        setEmployees(localStorageEmployees);
      }
      
      // Fetch other data in parallel (these require authentication)
      const [customersResponse, suppliersResponse, tripsResponse] = await Promise.allSettled([
        customerAPI.getAllCustomers(),
        supplierAPI.getAllSuppliers(),
        tripAPI.getAllTrips()
      ]);
      
      // Handle customers data
      if (customersResponse.status === 'fulfilled' && customersResponse.value.status === 'success') {
        setCustomers(customersResponse.value.data.customers || []);
        console.log('✅ Customers data fetched successfully:', customersResponse.value.data.customers?.length || 0, 'customers');
      } else {
        console.warn('⚠️ Failed to fetch customers from API, using localStorage data');
        console.error('❌ Customers API Error:', customersResponse.reason);
        setCustomers(localStorageCustomers);
      }
      
      // Handle suppliers data
      if (suppliersResponse.status === 'fulfilled' && suppliersResponse.value.status === 'success') {
        setSuppliers(suppliersResponse.value.data.suppliers || []);
        console.log('✅ Suppliers data fetched successfully:', suppliersResponse.value.data.suppliers?.length || 0, 'suppliers');
      } else {
        console.warn('⚠️ Failed to fetch suppliers from API, using localStorage data');
        console.error('❌ Suppliers API Error:', suppliersResponse.reason);
        setSuppliers(localStorageSuppliers);
      }
      
      // Handle trips data
      if (tripsResponse.status === 'fulfilled' && tripsResponse.value.status === 'success') {
        setTrips(tripsResponse.value.data.trips || []);
        console.log('✅ Trips data fetched successfully:', tripsResponse.value.data.trips?.length || 0, 'trips');
      } else {
        console.warn('⚠️ Failed to fetch trips from API, using localStorage data');
        console.error('❌ Trips API Error:', tripsResponse.reason);
        setTrips(localStorageTrips);
      }
      
      console.log('🎉 Dashboard data refresh completed successfully');
      
    } catch (err) {
      console.error('❌ Error fetching dashboard data:', err);
      setError(err.message || 'حدث خطأ أثناء جلب البيانات');
      
      // Fallback to localStorage data
      setEmployees(localStorageEmployees);
      setCustomers(localStorageCustomers);
      setSuppliers(localStorageSuppliers);
      setTrips(localStorageTrips);
    } finally {
      setLoading(false);
    }
  };

  // Load data on component mount and set up live updates
  useEffect(() => {
    fetchDashboardData();
    
    // Set up live updates every 30 seconds
    const intervalId = setInterval(() => {
      console.log('🔄 Auto-refreshing dashboard data...');
      fetchDashboardData();
    }, 30000); // 30 seconds
    
    // Cleanup interval on component unmount
    return () => clearInterval(intervalId);
  }, []);

  // قراءة بيانات المستخدم من localStorage عند تحميل الصفحة
  useEffect(() => {
    try {
      const storedUserData = localStorage.getItem('userData');
      if (storedUserData) {
        const parsedUserData = JSON.parse(storedUserData);
        setUserData(parsedUserData);
        console.log('👤 Current user data:', parsedUserData);
      }
    } catch (error) {
      console.error('خطأ في قراءة بيانات المستخدم:', error);
    }
  }, []);

  // Filtrar viajes según الرول المستخدم
  const filteredTrips = React.useMemo(() => {
    // Si el usuario tiene rol "موظف" (empleado), solo mostrar sus propias rutas
    if (userData?.role === "employee") {
      return trips.filter(trip => trip.employee === userData.name);
    }
    // Para administradores وآخرين، عرض جميع الرحلات
    return trips;
  }, [trips, userData]);

  // Calculate statistics using real data from backend
  const totalClients = dashboardStats?.totalCustomers || [...new Set(filteredTrips.map(trip => trip.customerName))].length;
  const totalTrips = filteredTrips.length;
  const activeEmployees = dashboardStats?.activeEmployees || employees.filter(emp => emp.status === "active" || emp.status === "نشط").length || employees.length;
  const totalEmployees = dashboardStats?.totalEmployees || employees.length;
  
  // Debug logging for dashboard statistics
  console.log('📈 Dashboard Statistics:', {
    totalClients,
    totalTrips,
    activeEmployees,
    totalEmployees,
    employeesCount: employees.length,
    employeesData: employees,
    filteredTripsCount: filteredTrips.length
  });

  // Current date
  const today = new Date();
  
  // Today's trips - use backend data if available
  const todaysTripsCount = dashboardStats?.todaysTripsCount || filteredTrips.filter(trip => {
    const tripDate = new Date(trip.date);
    return (
      tripDate.getDate() === today.getDate() &&
      tripDate.getMonth() === today.getMonth() &&
      tripDate.getFullYear() === today.getFullYear()
    );
  }).length;
  
  // Monthly profit (commission) calculation - use backend data if available
  const monthlyProfit = React.useMemo(() => {
    // If user is not an employee, return backend total revenue
    if (userData?.role !== "employee") {
      return dashboardStats?.monthlyRevenue || 0;
    }

    // For employees, calculate their personal commission
    // Get current month trips for the employee
    const currentMonthTrips = filteredTrips.filter(trip => {
      const tripDate = new Date(trip.date);
      return (
        tripDate.getMonth() === today.getMonth() &&
        tripDate.getFullYear() === today.getFullYear() &&
        trip.status === "completed" // Only consider completed trips
      );
    });

    // Get employee data
    const employee = employees.find(emp => emp.name === userData.name);
    if (!employee) return 0;

    // Get custom commission settings
    const customCommissions = JSON.parse(localStorage.getItem("customCommissions") || "[]");
    
    // Calculate commissions for each trip based on supplier
    let totalCommissionAmount = 0;
    
    currentMonthTrips.forEach(trip => {
      // Calculate trip commission amount
      const tripCommission = trip.commission !== undefined ? 
        parseFloat(trip.commission) : 
        (parseFloat(trip.tripPrice || 0) - parseFloat(trip.commercialPrice || 0));
      
      // Get supplier ID
      const supplierId = trip.supplierId || trip.supplier;
      
      // Get commission rate based on employee-supplier relationship
      let commissionRate = Number(employee.commission) / 100 || 0; // Default rate
      
      // Check if there's a custom rate for this employee-supplier pair
      if (supplierId && customCommissions.length > 0) {
        const customRate = customCommissions.find(
          comm => String(comm.employeeId) === String(employee.id) && 
                  String(comm.supplierId) === String(supplierId)
        );
        
        if (customRate) {
          commissionRate = Number(customRate.commissionRate) / 100 || 0;
        }
      }
      
      // Add to total commission amount
      const tripCommissionAmount = Math.max(0, tripCommission * commissionRate);
      totalCommissionAmount += tripCommissionAmount;
    });
    
    return totalCommissionAmount;
  }, [filteredTrips, userData, employees, today, dashboardStats]);
  
  // Upcoming trips - use backend data if available
  const upcomingTripsCount = dashboardStats?.upcomingTripsCount || filteredTrips.filter(trip => {
    const tripDate = new Date(trip.date);
    return tripDate > today && trip.status === "active";
  }).length;

  // Recent activity - use backend recent trips data if available, otherwise fallback to local trips
  const recentActivityTrips = recentTrips.length > 0 ? recentTrips : [...trips]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);
    
  // Get current month name in Arabic
  const getCurrentMonthName = () => {
    const months = [
      'يناير', 'فبراير', 'مارس', 'إبريل', 'مايو', 'يونيو',
      'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
    ];
    return months[new Date().getMonth()];
  };
  
  // Calculate target achievement for all employees for the current month
  const getEmployeeTargetAchievements = () => {
    // Get current month trips
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    // Filter only completed trips for the current month
    const currentMonthTrips = trips.filter(trip => {
      const tripDate = new Date(trip.date);
      return tripDate.getMonth() === currentMonth && 
             tripDate.getFullYear() === currentYear &&
             trip.status === "completed"; // Only consider completed trips
    });
    
    // Calculate commissions for each employee
    const employeeCommissions = {};
    
    currentMonthTrips.forEach(trip => {
      if (trip.employee && trip.commission) {
        const employeeName = trip.employee;
        const commission = parseFloat(trip.commission) || 0;
        
        if (!employeeCommissions[employeeName]) {
          employeeCommissions[employeeName] = 0;
        }
        
        employeeCommissions[employeeName] += commission;
      }
    });
    
    // Get employee targets and calculate achievements
    const achievements = employees
      .filter(emp => emp.role === "employee" || emp.role === "موظف")
      .map(emp => {
        const monthlyCommission = employeeCommissions[emp.name] || 0;
        const target = parseFloat(emp.monthlyTarget) || 0;
        const achievement = target > 0 ? (monthlyCommission / target) * 100 : 0;
        
        return {
          name: emp.name,
          commission: monthlyCommission,
          target: target,
          achievement: Math.min(achievement, 100), // Cap at 100%
          status: achievement >= 100 ? "completed" : achievement >= 80 ? "near" : "behind"
        };
      })
      .sort((a, b) => b.achievement - a.achievement);
    
    return achievements;
  };

  // Get top performing employees
  const getTopEmployees = () => {
    // Get current month and year
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    
    // Filter trips for current month - use all trips, not just filtered trips
    const currentMonthTrips = trips.filter(trip => {
      const tripDate = new Date(trip.date);
      return tripDate.getMonth() === currentMonth && tripDate.getFullYear() === currentYear;
    });
    
    // Count trips per employee
    const employeeTrips = {};
    
    currentMonthTrips.forEach(trip => {
      if (trip.employee) {
        if (!employeeTrips[trip.employee]) {
          // Find employee name from employees array
          const employee = employees.find(e => e.id?.toString() === trip.employee?.toString() || e.name === trip.employee);
          employeeTrips[trip.employee] = {
            id: trip.employee,
            name: employee ? employee.name : trip.employee,
            count: 0
          };
        }
        employeeTrips[trip.employee].count += 1;
      }
    });
    
    // Convert to array and sort by trip count
    const topEmployees = Object.values(employeeTrips)
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);
      
    return topEmployees;
  };

  // Get monthly data for charts
  const getMonthlyData = () => {
    const months = eachMonthOfInterval({
      start: startOfYear(new Date()),
      end: new Date()
    });

    return months.map(month => {
      const monthTrips = trips.filter(trip => {
        const tripDate = new Date(trip.date);
        return tripDate.getMonth() === month.getMonth() && 
               tripDate.getFullYear() === month.getFullYear();
      });

      return {
        month: format(month, 'MMM', { locale: ar }),
        trips: monthTrips.length,
        revenue: monthTrips.reduce((sum, trip) => sum + (parseFloat(trip.tripPrice) || 0), 0)
      };
    });
  };

  // Get yearly commission data
  const getYearlyCommissionData = () => {
    const months = eachMonthOfInterval({
      start: startOfYear(new Date()),
      end: new Date()
    });

    return months.map(month => {
      const monthTrips = trips.filter(trip => {
        const tripDate = new Date(trip.date);
        return tripDate.getMonth() === month.getMonth() && 
               tripDate.getFullYear() === month.getFullYear() &&
               trip.status === "completed";
      });

      const totalCommission = monthTrips.reduce((sum, trip) => {
        const commission = parseFloat(trip.commission) || 0;
        return sum + commission;
      }, 0);

      return {
        month: format(month, 'MMM', { locale: ar }),
        commission: totalCommission
      };
    });
  };

  // Get supplier chart data
  const getSupplierChartData = () => {
    const supplierTrips = {};
    
    trips.forEach(trip => {
      const supplierName = suppliers.find(s => s.id === Number(trip.supplier))?.name || trip.supplier;
      if (supplierName) {
        supplierTrips[supplierName] = (supplierTrips[supplierName] || 0) + 1;
      }
    });

    return Object.entries(supplierTrips)
      .map(([name, trips]) => ({ name, trips }))
      .sort((a, b) => b.trips - a.trips)
      .slice(0, 5);
  };

  // Utility functions
  function formatCurrency(amount) {
    return new Intl.NumberFormat('ar-SA', { style: 'currency', currency: 'SAR' }).format(amount);
  }

  function AnimatedNumber({ value, duration = 1500, formatter = (val) => val }) {
    const [displayValue, setDisplayValue] = useState(0);
    const requestRef = useRef();
    const startTimeRef = useRef();

    useEffect(() => {
      const animate = (timestamp) => {
        if (!startTimeRef.current) startTimeRef.current = timestamp;
        const progress = Math.min((timestamp - startTimeRef.current) / duration, 1);
        
        const easeOutQuad = (t) => t * (2 - t);
        const easedProgress = easeOutQuad(progress);
        const currentValue = Math.floor(easedProgress * value);
        
        setDisplayValue(currentValue);
        
        if (progress < 1) {
          requestRef.current = requestAnimationFrame(animate);
        }
      };
      
      requestRef.current = requestAnimationFrame(animate);
      
      return () => {
        if (requestRef.current) {
          cancelAnimationFrame(requestRef.current);
        }
      };
    }, [value, duration]);

    return <span>{formatter(displayValue)}</span>;
  }

  const handleTripClick = (trip) => {
    setSelectedTrip(trip);
    setIsDetailsDialogOpen(true);
  };

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-lg">جاري تحميل البيانات...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold mb-2">خطأ في تحميل البيانات</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <div className="flex gap-2 justify-center">
            <button 
              onClick={fetchDashboardData}
              className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90"
            >
              إعادة المحاولة
            </button>
            {error.includes('تسجيل الدخول') && (
              <button 
                onClick={() => window.location.href = '/login'}
                className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
              >
                تسجيل الدخول
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Welcome message */}
      <div className="bg-indigo-50 rounded-lg p-6 mb-8 border-r-4 border-indigo-500 animate-fadeIn">
        <h2 className="text-2xl font-bold text-indigo-700 mb-1">
          مرحباً {userData?.name ? userData.name.split(' ')[0] : "الموظف"} <span className="text-red-500 text-2xl">❤️</span>
        </h2>
        <p className="text-indigo-600">نتمنى لك يوم سعيد</p>
      </div>
      
      {/* Employee Target Achievement Section */}
      <div className="bg-white rounded-lg p-6 mb-8 shadow hover:shadow-md transition-all">
        <div 
          className={`flex items-center mb-4 ${userData?.role === 'admin' ? 'cursor-pointer select-none' : ''}`}
          onClick={() => userData?.role === 'admin' && setIsTargetSectionOpen(!isTargetSectionOpen)}
        >
          <DollarSign className="h-6 w-6 text-indigo-500 ml-2" />
          <h2 className="text-xl font-bold flex-1">تحقيق التارجت - شهر {getCurrentMonthName()}</h2>
          {userData?.role === 'admin' && (
            <ChevronDown 
              className={`h-6 w-6 text-gray-500 transition-transform ${isTargetSectionOpen ? '' : 'transform rotate-180'}`}
            />
          )}
        </div>
        
        <div className={`transition-all duration-300 ease-in-out overflow-hidden ${isTargetSectionOpen ? 'max-h-[1000px] opacity-100' : 'max-h-0 opacity-0'}`}>
        <p className="text-gray-500 mb-4">نسبة تحقيق التارجت الشهري للموظفين بناءً على العمولات المحققة لشهر {getCurrentMonthName()}</p>
        
        <div className="space-y-6">
          {getEmployeeTargetAchievements().map((employee, index) => (
            <div key={index} className="space-y-2">
              <div className="flex justify-between items-center">
                <div className="flex items-center">
                  <UserCheck className="h-5 w-5 text-gray-500 ml-2" />
                  <span className="font-medium">{employee.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-500">التارجت: {formatCurrency(employee.target)}</span>
                  <span className="mx-2">|</span>
                  <span className="text-sm text-gray-500">المحقق: {formatCurrency(employee.commission)}</span>
                  <span className="mx-2">|</span>
                  <span 
                    className={`text-sm font-bold ${employee.achievement < 50 ? 'text-red-500' : employee.achievement < 80 ? 'text-amber-500' : 'text-green-500'}`}
                  >
                    {employee.achievement}%
                  </span>
                </div>
              </div>
              <div className="relative w-full h-2.5 bg-gray-200 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${employee.achievement}%` }}
                  transition={{ duration: 1, delay: index * 0.1 }}
                  className="absolute top-0 left-0 h-full rounded-full"
                  style={{ backgroundColor: employee.achievement < 50 ? '#ef4444' : employee.achievement < 80 ? '#f59e0b' : '#10b981' }}
                />
              </div>
            </div>
          ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">
            لوحة القيادة
          </h1>
          {!localStorage.getItem('authToken') && (
            <p className="text-sm text-amber-600 mt-1">
              ⚠️ بعض البيانات من التخزين المحلي - يرجى تسجيل الدخول للحصول على جميع البيانات المحدثة
            </p>
          )}
        </div>
        <div className="flex items-center gap-4">
          {lastUpdate && (
            <div className="text-sm text-gray-500">
              آخر تحديث: {lastUpdate.toLocaleTimeString('ar-SA')}
            </div>
          )}
          <button 
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md flex items-center transition-all hover:shadow-lg active:shadow-inner"
            onClick={fetchDashboardData}
          >
            <TrendingUp className="ml-2 h-5 w-5" />
            تحديث البيانات
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        <div className="bg-white p-4 rounded-lg shadow transform hover:translate-y-[-2px] transition-all hover:shadow-md">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-lg font-medium">إجمالي العملاء</h3>
            <Users className="h-5 w-5 text-indigo-500" />
          </div>
          <p className="text-3xl font-bold">
            <AnimatedNumber value={totalClients} />
          </p>
          <p className="text-sm text-gray-500">عدد العملاء النشطين</p>
        </div>

        <div className="bg-white p-4 rounded-lg shadow transform hover:translate-y-[-2px] transition-all hover:shadow-md">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-lg font-medium">إجمالي الموظفين</h3>
            <UserCheck className="h-5 w-5 text-indigo-500" />
          </div>
          <p className="text-3xl font-bold">
            <AnimatedNumber value={totalEmployees} />
          </p>
          <p className="text-sm text-gray-500">
            <AnimatedNumber value={activeEmployees} /> موظف نشط
          </p>
        </div>

        <div className="bg-white p-4 rounded-lg shadow transform hover:translate-y-[-2px] transition-all hover:shadow-md">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-lg font-medium">رحلات اليوم</h3>
            <Car className="h-5 w-5 text-indigo-500" />
          </div>
          <p className="text-3xl font-bold">
            <AnimatedNumber value={todaysTripsCount} />
          </p>
          <p className="text-sm text-gray-500">الرحلات المجدولة اليوم</p>
        </div>

        <div className="bg-white p-4 rounded-lg shadow transform hover:translate-y-[-2px] transition-all hover:shadow-md">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-lg font-medium">الأرباح الشهرية</h3>
            <DollarSign className="h-5 w-5 text-indigo-500" />
          </div>
          <p className="text-3xl font-bold">
            <AnimatedNumber 
              value={monthlyProfit} 
              formatter={(val) => formatCurrency(val)} 
            />
          </p>
          <p className="text-sm text-gray-500">
            مجموع العمولات لشهر ({format(today, 'MMMM', { locale: ar })})
          </p>
        </div>

        <div className="bg-white p-4 rounded-lg shadow transform hover:translate-y-[-2px] transition-all hover:shadow-md">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-lg font-medium">الرحلات القادمة</h3>
            <Calendar className="h-5 w-5 text-indigo-500" />
          </div>
          <p className="text-3xl font-bold">
            <AnimatedNumber value={upcomingTripsCount} />
          </p>
          <p className="text-sm text-gray-500">تنتظر المغادرة</p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Monthly Trips Chart */}
        <div className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-all">
          <div className="flex items-center mb-4">
            <Map className="h-6 w-6 text-indigo-500 ml-2" />
            <h2 className="text-xl font-bold">الرحلات في الأشهر الستة الماضية</h2>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={getMonthlyData()}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip 
                  formatter={(value) => [`عدد الرحلات: ${value}`, ""]}
                  labelFormatter={(label) => `شهر: ${label}`}
                />
                <Bar dataKey="trips" name="الرحلات" fill="#4f46e5" barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        
        {/* Most Efficient Employees */}
        <div className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-all">
          <div className="flex items-center mb-4">
            <Award className="h-6 w-6 text-indigo-500 ml-2" />
            <h2 className="text-xl font-bold">أكفأ الموظفين</h2>
          </div>
          <p className="text-gray-500 mb-4">أفضل 3 موظفين من حيث عدد الرحلات خلال الشهر الحالي ({format(today, 'MMMM', { locale: ar })})</p>
          
          {getTopEmployees().length > 0 ? (
            <div className="flex items-end justify-center h-[200px] mt-6 relative">
              {/* Second Place */}
              {getTopEmployees().length > 1 && (
                <div className="flex flex-col items-center mx-2">
                  <div className="bg-gray-200 text-gray-700 rounded-full w-12 h-12 flex items-center justify-center mb-2 shadow-md">
                    <span className="text-xl font-bold">2</span>
                  </div>
                  <div className="bg-gray-200 w-24 h-28 flex flex-col items-center justify-end rounded-t-lg shadow-md p-2">
                    <span className="text-sm font-bold text-center mb-1 line-clamp-2">{getTopEmployees()[1].name}</span>
                    <div className="flex items-center justify-center bg-gray-100 rounded-full px-2 py-1 text-xs">
                      <span>{getTopEmployees()[1].count} رحلة</span>
                    </div>
                  </div>
                </div>
              )}
              
              {/* First Place */}
              {getTopEmployees().length > 0 && (
                <div className="flex flex-col items-center mx-2 z-10">
                  <div className="bg-yellow-400 text-yellow-800 rounded-full w-14 h-14 flex items-center justify-center mb-2 shadow-md">
                    <span className="text-2xl font-bold">1</span>
                  </div>
                  <div className="bg-yellow-400 w-28 h-36 flex flex-col items-center justify-end rounded-t-lg shadow-md p-2">
                    <span className="text-sm font-bold text-center mb-1 line-clamp-2">{getTopEmployees()[0].name}</span>
                    <div className="flex items-center justify-center bg-yellow-300 rounded-full px-3 py-1 text-xs">
                      <span>{getTopEmployees()[0].count} رحلة</span>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Third Place */}
              {getTopEmployees().length > 2 && (
                <div className="flex flex-col items-center mx-2">
                  <div className="bg-amber-700 text-amber-100 rounded-full w-10 h-10 flex items-center justify-center mb-2 shadow-md">
                    <span className="text-lg font-bold">3</span>
                  </div>
                  <div className="bg-amber-700 w-20 h-24 flex flex-col items-center justify-end rounded-t-lg shadow-md p-2">
                    <span className="text-sm font-bold text-center text-white mb-1 line-clamp-2">{getTopEmployees()[2].name}</span>
                    <div className="flex items-center justify-center bg-amber-600 rounded-full px-2 py-1 text-xs text-white">
                      <span>{getTopEmployees()[2].count} رحلة</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-center h-[200px]">
              <p className="text-gray-500">لا توجد بيانات كافية لهذا الشهر</p>
            </div>
          )}
        </div>
      </div>

      {/* Statistics and Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Suppliers Pie Chart */}
        <div className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-all">
          <div className="flex items-center mb-4">
            <Truck className="h-6 w-6 text-indigo-500 ml-2" />
            <h2 className="text-xl font-bold">توزيع الرحلات حسب الأصناف</h2>
          </div>
          <div className="h-[300px] w-full flex items-center justify-center">
            {getSupplierChartData().length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={getSupplierChartData()}
                    cx="50%"
                    cy="50%"
                    labelLine={{
                      stroke: '#666',
                      strokeWidth: 1,
                      strokeDasharray: '2 2',
                      offsetRadius: 20
                    }}
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={3}
                    dataKey="trips"
                    nameKey="name"
                    label={({ cx, cy, midAngle, innerRadius, outerRadius, percent, index, name }) => {
                      const RADIAN = Math.PI / 180;
                      const radius = outerRadius + 30;
                      const x = cx + radius * Math.cos(-midAngle * RADIAN);
                      const y = cy + radius * Math.sin(-midAngle * RADIAN);
                      
                      return (
                        <text
                          x={x}
                          y={y}
                          fill="#333"
                          textAnchor={x > cx ? 'start' : 'end'}
                          dominantBaseline="central"
                          style={{
                            fontSize: '13px',
                            fontWeight: '500',
                            filter: 'drop-shadow(0px 0px 1px white)'
                          }}
                        >
                          {`${name} (${(percent * 100).toFixed(0)}%)`}
                        </text>
                      );
                    }}
                  >
                    {getSupplierChartData().map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'][index % 6]}
                        stroke="#fff"
                        strokeWidth={2}
                      />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: 'rgba(255, 255, 255, 0.95)',
                      border: 'none',
                      borderRadius: '8px',
                      boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
                      padding: '10px 15px',
                      textAlign: 'right'
                    }}
                    formatter={(value, name, props) => [
                      `عدد الرحلات: ${value}`,
                      props.payload.name
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-gray-500">لا توجد بيانات متاحة</div>
            )}
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-all">
          <div className="flex items-center mb-4">
            <Clock className="h-6 w-6 text-indigo-500 ml-2" />
            <h2 className="text-xl font-bold">النشاط الأخير</h2>
          </div>
          {recentActivityTrips.length > 0 ? (
            <div className="space-y-4">
              {recentActivityTrips.map((trip, index) => (
                <div key={index} className="border-b pb-3 last:border-0">
                  <div className="flex justify-between">
                    <span className="font-bold">{trip.employee}</span>
                    <span className="text-sm text-gray-500">
                      {new Date(trip.date).toLocaleDateString("ar")}
                    </span>
                  </div>
                  <div className="text-sm">
                    <span>رحلة #{trip.tripNumber} - {trip.customerName}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-gray-500 py-4">لا توجد رحلات حديثة</p>
          )}
        </div>
      </div>

      {/* Company Profit Chart - Full Width */}
      <div className="bg-white p-6 rounded-lg shadow mb-8 hover:shadow-md transition-all w-full">
        <div className="flex items-center mb-4">
          <DollarSign className="h-6 w-6 text-indigo-500 ml-2" />
          <h2 className="text-xl font-bold">اتجاه الأرباح</h2>
        </div>
        <p className="text-gray-500 mb-4">اتجاه الأرباح الشهرية للرحلات المكتملة لآخر {getYearlyCommissionData().length} أشهر</p>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={getYearlyCommissionData()} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorCommission" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.1}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip 
                formatter={(value, name) => {
                  if (name === "commission") {
                    return [formatCurrency(value), "الأرباح"];
                  }
                  return [value, name];
                }}
                labelFormatter={(label, data) => {
                  const currentData = data[0]?.payload;
                  return `شهر: ${label} (${currentData?.commission || 0} ريال)`;
                }}
              />
              <Area 
                type="monotone" 
                dataKey="commission" 
                stroke="#4f46e5" 
                fillOpacity={1} 
                fill="url(#colorCommission)" 
                activeDot={{ r: 8 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
      
      {/* Upcoming Trips Notifications */}
      <div className="bg-white p-6 rounded-lg shadow mb-8 hover:shadow-md transition-all">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center">
            <Calendar className="h-6 w-6 text-indigo-500 ml-2" />
            <h2 className="text-xl font-bold">الرحلات القادمة</h2>
          </div>
          {upcomingTripsCount > 0 && (
            <span className="bg-red-100 text-red-800 px-2.5 py-0.5 rounded-full text-sm font-medium animate-pulse">
              {upcomingTripsCount}
            </span>
          )}
        </div>
        {upcomingTripsCount > 0 ? (
          <div className="space-y-4">
            {filteredTrips.filter(trip => {
              const tripDate = new Date(trip.date);
              return tripDate > today && trip.status === "active";
            }).slice(0, 5).map((trip, index) => (
              <div 
                key={index} 
                className="bg-blue-50 p-4 rounded-lg cursor-pointer hover:bg-blue-100 transition-colors"
                onClick={() => handleTripClick(trip)}
              >
                <div className="flex justify-between">
                  <span className="font-bold">رحلة #{trip.tripNumber}</span>
                  <span className="text-sm text-gray-600">
                    {new Date(trip.date).toLocaleDateString("ar")}
                  </span>
                </div>
                <div className="text-sm mt-1">
                  <span>العميل: {trip.customerName}</span>
                </div>
                <div className="text-sm">
                  <span>المسار: {trip.route}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-gray-500 py-4">لا توجد رحلات قادمة</p>
        )}
      </div>

      {/* Trip Details Dialog */}
      <TripDetailsDialog
        open={isDetailsDialogOpen}
        onOpenChange={setIsDetailsDialogOpen}
        selectedTrip={selectedTrip}
        suppliers={suppliers}
      />
    </div>
  );
}

export default Dashboard;

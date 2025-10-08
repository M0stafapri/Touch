const express = require("express");
const router = express.Router();
const {
  createInvoice,
  getAllInvoices,
  getInvoiceById,
  updateInvoice,
  deleteInvoice,
  changeInvoiceStatus,
  getInvoiceStats,
  getInvoicesByTrip,
} = require("../controllers/invoice");

const { exportInvoiceToExcel } = require("../utils/invoiceExcelExport");

const { protect } = require("../middlewares/authMiddleware");

router.use(protect);

// Invoice CRUD operations
router.post("/", createInvoice);
router.get("/", getAllInvoices);
router.get("/stats", getInvoiceStats);
router.get("/trip/:tripId", getInvoicesByTrip);
router.get("/:id", getInvoiceById);
router.patch("/:id", updateInvoice);
router.delete("/:id", deleteInvoice);

// Status change
router.patch("/:id/status", changeInvoiceStatus);

// Export to Excel
router.get("/export/excel/:id", exportInvoiceToExcel);

module.exports = router; 
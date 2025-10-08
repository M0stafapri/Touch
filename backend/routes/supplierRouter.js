const express = require("express");
const router = express.Router();
const {
  createSupplier,
  getAllSuppliers,
  updateSupplier,
  deleteSupplier,
} = require("../controllers/supplier");
const { protect, isRole } = require("../middlewares/authMiddleware");

router.use(protect);
router.use(isRole("مدير"));

router.post("/NewSupplier", createSupplier);
router.get("/", getAllSuppliers);
router.put("/:id", updateSupplier);
router.delete("/:id", deleteSupplier);

module.exports = router;

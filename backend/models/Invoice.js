const mongoose = require("mongoose");

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      unique: true,
      // Not required since pre-save hook will generate it
    },
    customerName: {
      type: String,
    },
    customerCode: {
      type: Number,
    },
    customerPhone: {
      type: String,
    },
    customerWhatsApp: {
      type: String,
    },
    carType: {
      type: String,
      default: "",
    },
    invoiceDate: {
      type: Date,
      default: Date.now,
    },
    items: [
      {
        itemCode: {
          type: String,
        },
        itemName: {
          type: String,
        },
        item: {
          type: String,
        },
        date: {
          type: String,
        },
        description: {
          type: String,
        },
        unitPrice: {
          type: Number,
          min: 0,
        },
        quantity: {
          type: Number,
          min: 1,
          default: 1,
        },
        total: {
          type: Number,
          min: 0,
        },
      },
    ],
    trip: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Trip",
      required: false, // Made optional for direct invoice creation
    },
    assignedEmployee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: [true, "الموظف المسؤول مطلوب"],
    },
    notes: {
      type: String,
      default: "",
    },
    paymentMethod: {
      type: String,
      enum: ["نقدي", "تحويل بنكي", "شيك", "بطاقة ائتمان", "أخرى"],
      default: "نقدي",
    },
    paymentDate: {
      type: Date,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Pre-save middleware to ensure data integrity
invoiceSchema.pre("save", function (next) {
  // Ensure invoiceDate is set
  if (!this.invoiceDate) {
    this.invoiceDate = new Date();
  }
  
  next();
});

// Generate unique invoice number if not provided
invoiceSchema.pre("save", async function (next) {
  try {
    if (!this.invoiceNumber) {
      let unique = false;
      let number;
      let attempts = 0;
      const maxAttempts = 10;
      
      while (!unique && attempts < maxAttempts) {
        const year = new Date().getFullYear();
        const randomNum = Math.floor(1000 + Math.random() * 9000);
        number = `INV-${year}-${randomNum}`;
        
        const exists = await mongoose.models.Invoice.findOne({ invoiceNumber: number });
        if (!exists) {
          unique = true;
        }
        attempts++;
      }
      
      if (unique) {
        this.invoiceNumber = number;
        console.log('✅ Generated invoice number:', number);
      } else {
        console.error('❌ Failed to generate unique invoice number after', maxAttempts, 'attempts');
        return next(new Error('Failed to generate unique invoice number'));
      }
    }
    next();
  } catch (error) {
    console.error('❌ Error in invoice number generation:', error);
    next(error);
  }
});

// Virtual for formatted invoice date
invoiceSchema.virtual('formattedDate').get(function() {
  return this.invoiceDate.toLocaleDateString('ar-EG');
});

// Ensure virtuals are included in JSON output
invoiceSchema.set('toJSON', { virtuals: true });
invoiceSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model("Invoice", invoiceSchema); 
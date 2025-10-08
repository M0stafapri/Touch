const ExcelJS = require("exceljs");
const Invoice = require("../models/Invoice");

exports.exportInvoiceToExcel = async (req, res) => {
  const { id } = req.params;
  
  if (!id) {
    return res.status(400).json({ error: "معرف الفاتورة مطلوب" });
  }

  try {
    const invoice = await Invoice.findById(id)
      .populate("assignedEmployee", "name position")
      .populate("trip", "tripNumber customerName tripDate path")
      .lean();

    if (!invoice) {
      return res.status(404).json({ error: "الفاتورة غير موجودة" });
    }

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("فاتورة");

    // Set RTL direction for Arabic text
    worksheet.properties.rightToLeft = true;

    // Company Header
    worksheet.mergeCells('A1:H1');
    const companyCell = worksheet.getCell('A1');
    companyCell.value = "الدولية للنقل السياحي";
    companyCell.font = { name: 'Arial', size: 18, bold: true };
    companyCell.alignment = { horizontal: 'center', vertical: 'middle' };

    // Company Address
    worksheet.mergeCells('A2:H2');
    const addressCell = worksheet.getCell('A2');
    addressCell.value = "27ش ميدان ابن الحكم، امام دنيا الجمبري - برج المرمر، الدور السادس - حلمية الزيتون، القاهرة";
    addressCell.font = { name: 'Arial', size: 12 };
    addressCell.alignment = { horizontal: 'center', vertical: 'middle' };

    // Invoice Title
    worksheet.mergeCells('A3:H3');
    const titleCell = worksheet.getCell('A3');
    titleCell.value = "فاتورة";
    titleCell.font = { name: 'Arial', size: 16, bold: true };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };

    // Invoice Details Header (Blue background)
    const headerRow = 5;
    const headerStyle = {
      font: { name: 'Arial', size: 12, bold: true, color: { argb: 'FFFFFFFF' } },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } },
      alignment: { horizontal: 'center', vertical: 'middle' },
      border: {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      }
    };

    // Invoice Details Row
    worksheet.getCell(`A${headerRow}`).value = "رقم الفاتورة";
    worksheet.getCell(`A${headerRow}`).style = headerStyle;
    worksheet.getCell(`B${headerRow}`).value = invoice.invoiceNumber || "";
    worksheet.getCell(`B${headerRow}`).style = { ...headerStyle, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } }, font: { name: 'Arial', size: 12, color: { argb: 'FF000000' } } };

    worksheet.getCell(`C${headerRow}`).value = "التاريخ";
    worksheet.getCell(`C${headerRow}`).style = headerStyle;
    worksheet.getCell(`D${headerRow}`).value = invoice.invoiceDate ? new Date(invoice.invoiceDate).toLocaleDateString('ar-SA') : "";
    worksheet.getCell(`D${headerRow}`).style = { ...headerStyle, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } }, font: { name: 'Arial', size: 12, color: { argb: 'FF000000' } } };

    worksheet.getCell(`E${headerRow}`).value = "اسم العميل";
    worksheet.getCell(`E${headerRow}`).style = headerStyle;
    worksheet.getCell(`F${headerRow}`).value = invoice.customerName || "";
    worksheet.getCell(`F${headerRow}`).style = { ...headerStyle, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } }, font: { name: 'Arial', size: 12, color: { argb: 'FF000000' } } };

    worksheet.getCell(`G${headerRow}`).value = "كود العميل";
    worksheet.getCell(`G${headerRow}`).style = headerStyle;
    worksheet.getCell(`H${headerRow}`).value = invoice.customerCode || "";
    worksheet.getCell(`H${headerRow}`).style = { ...headerStyle, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } }, font: { name: 'Arial', size: 12, color: { argb: 'FF000000' } } };

    // Second row of details
    const headerRow2 = 6;
    worksheet.getCell(`A${headerRow2}`).value = "اسم المندوب";
    worksheet.getCell(`A${headerRow2}`).style = headerStyle;
    worksheet.getCell(`B${headerRow2}`).value = invoice.carType || "";
    worksheet.getCell(`B${headerRow2}`).style = { ...headerStyle, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } }, font: { name: 'Arial', size: 12, color: { argb: 'FF000000' } } };

    worksheet.getCell(`C${headerRow2}`).value = "كود الصنف";
    worksheet.getCell(`C${headerRow2}`).style = headerStyle;
    worksheet.getCell(`D${headerRow2}`).value = invoice.items && invoice.items.length > 0 ? invoice.items[0].itemCode || "" : "";
    worksheet.getCell(`D${headerRow2}`).style = { ...headerStyle, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } }, font: { name: 'Arial', size: 12, color: { argb: 'FF000000' } } };

    worksheet.getCell(`E${headerRow2}`).value = "اسم الصنف";
    worksheet.getCell(`E${headerRow2}`).style = headerStyle;
    worksheet.getCell(`F${headerRow2}`).value = invoice.items && invoice.items.length > 0 ? invoice.items[0].itemName || "" : "";
    worksheet.getCell(`F${headerRow2}`).style = { ...headerStyle, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } }, font: { name: 'Arial', size: 12, color: { argb: 'FF000000' } } };

    worksheet.getCell(`G${headerRow2}`).value = "الكمية";
    worksheet.getCell(`G${headerRow2}`).style = headerStyle;
    worksheet.getCell(`H${headerRow2}`).value = invoice.items && invoice.items.length > 0 ? invoice.items[0].quantity || "" : "";
    worksheet.getCell(`H${headerRow2}`).style = { ...headerStyle, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } }, font: { name: 'Arial', size: 12, color: { argb: 'FF000000' } } };

    // Items Table Header
    const itemsStartRow = 8;
    const tableHeaderStyle = {
      font: { name: 'Arial', size: 12, bold: true },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } },
      alignment: { horizontal: 'center', vertical: 'middle' },
      border: {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      }
    };

    worksheet.getCell(`A${itemsStartRow}`).value = "كود الصنف";
    worksheet.getCell(`A${itemsStartRow}`).style = tableHeaderStyle;
    worksheet.getCell(`B${itemsStartRow}`).value = "اسم الصنف";
    worksheet.getCell(`B${itemsStartRow}`).style = tableHeaderStyle;
    worksheet.getCell(`C${itemsStartRow}`).value = "الكمية";
    worksheet.getCell(`C${itemsStartRow}`).style = tableHeaderStyle;
    worksheet.getCell(`D${itemsStartRow}`).value = "سعر الوحدة";
    worksheet.getCell(`D${itemsStartRow}`).style = tableHeaderStyle;
    worksheet.getCell(`E${itemsStartRow}`).value = "المجموع";
    worksheet.getCell(`E${itemsStartRow}`).style = tableHeaderStyle;

    // Items Data
    if (invoice.items && invoice.items.length > 0) {
      invoice.items.forEach((item, index) => {
        const row = itemsStartRow + 1 + index;
        const cellStyle = {
          font: { name: 'Arial', size: 11 },
          alignment: { horizontal: 'center', vertical: 'middle' },
          border: {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          }
        };

        worksheet.getCell(`A${row}`).value = item.itemCode || "";
        worksheet.getCell(`A${row}`).style = cellStyle;
        worksheet.getCell(`B${row}`).value = item.itemName || "";
        worksheet.getCell(`B${row}`).style = cellStyle;
        worksheet.getCell(`C${row}`).value = item.quantity || "";
        worksheet.getCell(`C${row}`).style = cellStyle;
        worksheet.getCell(`D${row}`).value = item.unitPrice || "";
        worksheet.getCell(`D${row}`).style = cellStyle;
        worksheet.getCell(`E${row}`).value = item.total || "";
        worksheet.getCell(`E${row}`).style = cellStyle;
      });
    }

    // Summary Section
    const summaryStartRow = itemsStartRow + (invoice.items ? invoice.items.length : 0) + 3;
    
    worksheet.getCell(`D${summaryStartRow}`).value = "الإجمالي:";
    worksheet.getCell(`D${summaryStartRow}`).style = { font: { name: 'Arial', size: 12, bold: true } };
    worksheet.getCell(`E${summaryStartRow}`).value = invoice.totalAmount || 0;
    worksheet.getCell(`E${summaryStartRow}`).style = { font: { name: 'Arial', size: 12, bold: true } };

    worksheet.getCell(`D${summaryStartRow + 1}`).value = "المبلغ المدفوع:";
    worksheet.getCell(`D${summaryStartRow + 1}`).style = { font: { name: 'Arial', size: 12, bold: true } };
    worksheet.getCell(`E${summaryStartRow + 1}`).value = invoice.paidAmount || 0;
    worksheet.getCell(`E${summaryStartRow + 1}`).style = { font: { name: 'Arial', size: 12, bold: true } };

    worksheet.getCell(`D${summaryStartRow + 2}`).value = "المبلغ المستحق:";
    worksheet.getCell(`D${summaryStartRow + 2}`).style = { font: { name: 'Arial', size: 12, bold: true } };
    worksheet.getCell(`E${summaryStartRow + 2}`).value = invoice.remainingAmount || 0;
    worksheet.getCell(`E${summaryStartRow + 2}`).style = { font: { name: 'Arial', size: 12, bold: true } };

    // Set column widths
    worksheet.columns = [
      { width: 15 }, // A
      { width: 20 }, // B
      { width: 10 }, // C
      { width: 15 }, // D
      { width: 15 }, // E
      { width: 15 }, // F
      { width: 15 }, // G
      { width: 15 }, // H
    ];

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename*=UTF-8''${encodeURIComponent(`فاتورة_${invoice.invoiceNumber || id}.xlsx`)}`
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error("❌ Excel Export Failed:", err);
    if (!res.headersSent) {
      res.status(500).json({ 
        error: "فشل التصدير إلى Excel",
        details: process.env.NODE_ENV === "development" ? err.message : undefined
      });
    }
  }
};

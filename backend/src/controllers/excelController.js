const fs = require('fs');
const path = require('path');
const {
  syncExcelFromMongo,
  getExcelStatus,
  getExcelFilePath,
} = require('../services/excelService');

async function status(req, res) {
  const info = getExcelStatus();
  return res.status(200).json({
    success: true,
    data: info,
  });
}

async function syncNow(req, res) {
  const result = await syncExcelFromMongo();
  if (!result.synced) {
    return res.status(500).json({
      success: false,
      message: result.error || 'Excel synchronization failed.',
      data: result,
    });
  }

  return res.status(200).json({
    success: true,
    message: 'Excel workbook synchronized successfully from MongoDB.',
    data: result,
  });
}

async function download(req, res, next) {
  try {
    let filePath = getExcelFilePath();
    if (!fs.existsSync(filePath)) {
      const result = await syncExcelFromMongo();
      if (!result.synced) {
        return res.status(500).json({
          success: false,
          message: 'Could not generate Excel workbook for download.',
        });
      }
      filePath = getExcelFilePath();
    }

    const fileName = path.basename(filePath);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    return res.sendFile(filePath);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  status,
  syncNow,
  download,
};


const { config } = require('../../config/env');

async function uploadFile({ file, folderId, filename }) {
  return { id: 'file_123', name: filename, webViewLink: '' };
}

async function listFiles(folderId) {
  return { files: [], folderId };
}

async function shareFile(fileId, emails, role = 'reader') {
  return { shared: true, fileId, role };
}

module.exports = { uploadFile, listFiles, shareFile };

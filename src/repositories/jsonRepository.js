const fs = require('fs');
const path = require('path');
const { DATA_DIR } = require('../config/env');

function getFilePath(fileName) {
  return path.join(DATA_DIR, fileName);
}

function readCollection(fileName) {
  const filePath = getFilePath(fileName);
  const raw = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(raw);
}

function writeCollection(fileName, data) {
  const filePath = getFilePath(fileName);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2, ), 'utf-8');
}

module.exports = {
  readCollection,
  writeCollection
};

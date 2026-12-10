const { createHash } = require('node:crypto');

function getContentVersion(siteData) {
  return createHash('sha256')
    .update(JSON.stringify(siteData))
    .digest('hex');
}

module.exports = getContentVersion;
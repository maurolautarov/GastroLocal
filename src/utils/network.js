const os = require('os');

function getLocalNetworkAddresses() {
  const interfaces = os.networkInterfaces();
  const results = [];

  for (const [interfaceName, addresses] of Object.entries(interfaces)) {
    if (!Array.isArray(addresses)) continue;

    for (const addr of addresses) {
      const isIPv4 = addr.family === 'IPv4' || addr.family === 4;
      if (isIPv4 && !addr.internal) {
        results.push({
          interfaceName,
          address: addr.address
        });
      }
    }
  }

  return results;
}

module.exports = {
  getLocalNetworkAddresses
};

const http = require('http');
const { handle } = require('./routes/api');
const server = http.createServer(handle);
module.exports = { server };

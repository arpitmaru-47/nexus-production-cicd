const http = require('http');

const PORT = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
    res.setHeader('Content-Type', 'application/json');

    if (req.url === '/health') {
        res.writeHead(200);
        return res.end(JSON.stringify({
            status: 'healthy',
            application: 'NEXUS Production CI/CD'
        }));
    }

    if (req.url === '/') {
        res.writeHead(200);
        return res.end(JSON.stringify({
            message: 'NEXUS CI/CD deployment successful',
            version: process.env.APP_VERSION || 'local'
        }));
    }

    res.writeHead(404);
    res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(PORT, '0.0.0.0', () => {
    console.log('NEXUS app running on port ${PORT}');
});
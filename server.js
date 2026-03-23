// Simple Node.js static server for Baccha Festival
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const mime = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
};

const serveFile = (filePath, res) => {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': mime[ext] || 'text/plain' });
    res.end(data);
  });
};

const server = http.createServer((req, res) => {
  // Endpoint dynamique pour les tickets
  if (req.url.startsWith('/ticket/')) {
    const ticketId = req.url.split('/ticket/')[1].split('?')[0];
    const ticketsPath = path.join(__dirname, 'tickets.json');
    fs.readFile(ticketsPath, (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end('Ticket non trouvé');
        return;
      }
      let tickets;
      try {
        tickets = JSON.parse(data);
      } catch (e) {
        res.writeHead(500);
        res.end('Erreur serveur');
        return;
      }
      const ticket = tickets.find(t => t.id === ticketId);
      if (!ticket) {
        res.writeHead(404);
        res.end('Ticket non trouvé');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(ticket));
    });
    return;
  }
  // Endpoint pour enregistrer un ticket (POST)
  if (req.url === '/save-ticket' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      let ticket;
      try {
        ticket = JSON.parse(body);
      } catch (e) {
        res.writeHead(400);
        res.end('Format JSON invalide');
        return;
      }
      const ticketsPath = path.join(__dirname, 'tickets.json');
      fs.readFile(ticketsPath, (err, data) => {
        let tickets = [];
        if (!err) {
          try { tickets = JSON.parse(data); } catch {}
        }
        tickets.push(ticket);
        fs.writeFile(ticketsPath, JSON.stringify(tickets, null, 2), err => {
          if (err) {
            res.writeHead(500);
            res.end('Erreur lors de l\'enregistrement');
            return;
          }
          res.writeHead(200);
          res.end('OK');
        });
      });
    });
    return;
  }
  // Static file serving (inchangé)
  let file = req.url === '/' ? '/index.html' : req.url;
  file = file.split('?')[0];
  const filePath = path.join(__dirname, file);
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    serveFile(filePath, res);
  });
});

server.listen(PORT, () => {
  console.log(`Serveur Baccha Festival lancé sur http://localhost:${PORT}`);
});
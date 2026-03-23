// Mock mint SBT pour test local
// Clé secrète pour la signature (à garder côté serveur en prod)
const SECRET_KEY = 'b7f2e9c1-4a2d-4e8b-9f3a-2c1e7d8a9b6f';

// Fonction de hash simple (remplacer par SHA256 côté serveur en prod)
function simpleHash(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash).toString(16);
}

window.mintSBT = async function(wallet, identity, type) {
  const id = Math.random().toString(36).substring(2, 10);
  // Génère la signature du ticket
  const data = `${id}|${wallet}|${identity.email}|${type}|${SECRET_KEY}`;
  const signature = simpleHash(data);
  const ticket = {
    id,
    wallet,
    identity,
    type,
    signature // clé de sécurité à vérifier côté scanner
  };
  // Enregistre le ticket dans tickets.json côté serveur (appel API local)
  try {
    await fetch('/save-ticket', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ticket)
    });
  } catch (e) {
    // ignore erreur locale (dev)
  }
  return ticket;
};

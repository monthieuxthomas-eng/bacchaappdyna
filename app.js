// ...existing code...
// Baccha Festival App Flow
let state = {
  step: 1,
  identity: {},
  wallet: null,
  tickets: [],
  email: '',
  ticketType: 'standard',
};

function render() {
  const app = document.getElementById('app');
  app.innerHTML = '';
  if (state.step === 1) {
    renderIdentityForm(app);
  } else if (state.step === 2) {
    renderPaymentMint(app);
  } else if (state.step === 3) {
    renderTickets(app);
  }
}

function renderIdentityForm(container) {
  const form = document.createElement('form');
  form.innerHTML = `
    <h2>Identité</h2>
    <div class="festival-note">Bienvenue au Baccha Festival !<br>Remplissez vos informations pour accéder à la billetterie.</div>
    <input type="text" name="prenom" placeholder="Prénom" required />
    <input type="text" name="nom" placeholder="Nom" required />
    <input type="email" name="email" placeholder="Email" required />
    <button type="submit">Continuer</button>
  `;
  form.onsubmit = e => {
    e.preventDefault();
    state.identity = {
      prenom: form.prenom.value,
      nom: form.nom.value,
      email: form.email.value,
    };
    state.email = form.email.value;
    renderDynamicConnect(container);
  };
  container.appendChild(form);
}

function renderDynamicConnect(container) {
  container.innerHTML = `
    <h2>Connexion</h2>
    <div class="festival-note">Connexion sécurisée pour vos tickets Baccha Festival.<br>Seul l'Email Magic Link est autorisé.</div>
    <button id="dynamic-connect">Se connecter avec Dynamic</button>
  `;
  document.getElementById('dynamic-connect').onclick = async () => {
    await window.dynamicConnect(state.email);
    state.wallet = window.dynamicGetWallet();
    state.step = 2;
    render();
  };
}

function renderPaymentMint(container) {
  container.innerHTML = `
    <h2>Achat de tickets Baccha Festival</h2>
    <div class="festival-note">Choisissez le type et le nombre de billets pour vivre une expérience unique !</div>
    <label>Type de billet :</label>
    <select id="ticket-type">
      <option value="standard">Standard - 1 €</option>
      <option value="vip">VIP - 100 €</option>
    </select>
    <label>Nombre de billets :</label>
    <input type="number" id="ticket-count" min="1" max="10" value="1" />
    <div id="price-info"></div>
    <div id="paypal-button-container" style="margin-top:10px;"></div>
  `;
  const updatePrice = () => {
    const type = document.getElementById('ticket-type').value;
    const count = parseInt(document.getElementById('ticket-count').value);
    const price = type === 'vip' ? 100 : 0.1;
    document.getElementById('price-info').innerHTML = `Prix total : <b>${price * count} €</b>`;
    return { type, count, price };
  };
  document.getElementById('ticket-type').onchange = () => renderPayPalButton();
  document.getElementById('ticket-count').oninput = () => renderPayPalButton();
  const renderPayPalButton = () => {
    const { type, count, price } = updatePrice();
    // Nettoyer le container avant de réafficher le bouton
    document.getElementById('paypal-button-container').innerHTML = '';
    paypal.Buttons({
      style: { layout: 'vertical', color: 'blue', shape: 'rect', label: 'paypal' },
      createOrder: function(data, actions) {
        return actions.order.create({
          purchase_units: [{
            amount: { value: (price * count).toString(), currency_code: 'EUR' },
            description: `Billets Baccha Festival (${type}, x${count})`
          }]
        });
      },
      onApprove: async function(data, actions) {
        await actions.order.capture();
        // Paiement validé, on mint les tickets automatiquement
        for (let i = 0; i < count; i++) {
          const ticket = await window.mintSBT(state.wallet, state.identity, type);
          state.tickets.push(ticket);
        }
        alert('Paiement validé ! Voici votre billet.');
        state.step = 3;
        render();
      }
    }).render('#paypal-button-container');
  };
  renderPayPalButton();
}

function renderTickets(container) {
  container.innerHTML = `<h2>Vos tickets Baccha Festival</h2><div class="festival-note">Chaque ticket est unique, non transférable (SBT) et contient un QR code pour l'entrée.</div>`;
  state.tickets.forEach((ticket, idx) => {
    const div = document.createElement('div');
    div.className = 'ticket';
    const typeLabel = ticket.type === 'vip' ? '<span style="color:#d32f2f;font-weight:bold">VIP</span>' : 'Standard';
    // Génère une URL unique pour le ticket
    const dynamicUrl = `${window.location.origin}/ticket/${ticket.id}`;
    div.innerHTML = `
      <div>
        <b>Ticket Baccha #${idx+1}</b> (${typeLabel})<br>
        SBT: <span style="color:#ff6f00">${ticket.id}</span><br>
        Adresse: <span style="color:#e65100">${state.wallet}</span><br>
        Clé de sécurité : <span style="color:#388e3c">${ticket.signature}</span><br>
        <span style="font-size:0.9em;color:#888">QR dynamique : <a href="${dynamicUrl}" target="_blank">${dynamicUrl}</a></span>
      </div>
      <div class="qr" id="qr-${idx}"></div>
      <button onclick="window.downloadTicket(${idx})">Télécharger le ticket</button>
    `;
    container.appendChild(div);
    // Le QR code encode maintenant l'URL dynamique
    window.generateQR(dynamicUrl, `qr-${idx}`);
  });
}

window.onload = render;

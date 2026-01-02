// shipSelection.js
// Ship selection screen logic

// Populate ship selection grid
function populateShipSelection() {
    const shipGrid = document.getElementById('shipGrid');
    shipGrid.innerHTML = '';

    Object.values(SHIP_TYPES).forEach(ship => {
        const card = document.createElement('div');
        card.className = 'ship-card' + (ship.available ? '' : ' locked');
        card.setAttribute('data-ship-id', ship.id);

        const statusClass = ship.available ? 'available' : '';
        const statusText = ship.available ? 'AVAILABLE' : 'LOCKED';

        card.innerHTML = `
            <div class="ship-card-header">
                <div class="ship-card-name">${ship.name}</div>
                <div class="ship-card-status ${statusClass}">${statusText}</div>
            </div>
            <div class="ship-card-description">${ship.description}</div>
            <div class="ship-card-stats">
                <div class="stat-item">
                    <div class="stat-label">Cargo Capacity</div>
                    <div class="stat-value">${ship.cargoCapacity}</div>
                    <div class="stat-bar">
                        <div class="stat-bar-fill" style="width: ${ship.cargoCapacity}%"></div>
                    </div>
                </div>
                <div class="stat-item">
                    <div class="stat-label">Fuel Capacity</div>
                    <div class="stat-value">${ship.fuelCapacity}</div>
                    <div class="stat-bar">
                        <div class="stat-bar-fill" style="width: ${ship.fuelCapacity}%"></div>
                    </div>
                </div>
            </div>
        `;

        if (ship.available) {
            card.addEventListener('click', () => selectShip(ship.id));
        }

        shipGrid.appendChild(card);
    });
}

// Handle ship selection
function selectShip(shipId) {
    const ship = SHIP_TYPES[shipId];
    if (!ship || !ship.available) {
        return;
    }

    // Initialize player ship with selected type
    if (initializePlayerShip(shipId)) {
        // Update cockpit overlay
        const cockpit = document.getElementById('cockpit');
        cockpit.style.backgroundImage = `url('${ship.cockpitImage}')`;

        // Hide ship selection screen
        const selectionScreen = document.getElementById('shipSelection');
        selectionScreen.classList.add('hidden');

        // Update HUD with ship stats
        updateHUDStats();

        // Initialize inventory system
        if (typeof initializeInventorySystem === 'function') {
            initializeInventorySystem();
        }

        // Start the game
        if (typeof initGame === 'function') {
            initGame();
        }

        console.log('Ship selected:', ship.name);
    }
}

// Update HUD with current cargo and fuel
function updateHUDStats() {
    document.getElementById('cargo').textContent = Math.floor(playerShip.currentCargo);
    document.getElementById('maxCargo').textContent = playerShip.maxCargo;
    document.getElementById('fuel').textContent = Math.floor(playerShip.currentFuel);
    document.getElementById('maxFuel').textContent = playerShip.maxFuel;
}

// Initialize ship selection on page load
document.addEventListener('DOMContentLoaded', () => {
    populateShipSelection();
});

// utils.js
// Utility functions for the space game

// Generate random resources for planets
function generateResources() {
    const resourceTypes = [
        'Titanium', 'Iron', 'Gold', 'Platinum', 'Uranium',
        'Helium-3', 'Water Ice', 'Rare Earth', 'Diamonds', 'Copper'
    ];
    
    const numResources = Math.floor(Math.random() * 5) + 3;
    const resources = {};
    
    const shuffled = resourceTypes.sort(() => 0.5 - Math.random());
    const selected = shuffled.slice(0, numResources);
    
    selected.forEach(resource => {
        resources[resource] = Math.floor(Math.random() * 9000) + 1000;
    });
    
    return resources;
}

// Generate random ships data
function generateShipsData() {
    const shipTypes = ['Freighter', 'Cargo Hauler', 'Mining Vessel', 'Transport', 'Merchant Ship'];
    const origins = ['Mars', 'Earth', 'Jupiter Station', 'Titan Colony', 'Europa Base', 'Proxima'];
    const cargoTypes = [
        ['Electronics', 'Medicine', 'Food'],
        ['Raw Materials', 'Machinery', 'Tools'],
        ['Luxury Goods', 'Artwork', 'Textiles'],
        ['Fuel Cells', 'Power Units', 'Batteries'],
        ['Construction Materials', 'Steel Beams', 'Ceramics']
    ];

    const numShips = Math.floor(Math.random() * 3) + 1;
    const ships = [];

    for (let i = 0; i < numShips; i++) {
        const shipType = shipTypes[Math.floor(Math.random() * shipTypes.length)];
        const origin = origins[Math.floor(Math.random() * origins.length)];
        const cargo = cargoTypes[Math.floor(Math.random() * cargoTypes.length)];

        // Assign cargo and fuel capacity based on ship type
        let cargoCapacity, fuelCapacity;
        switch(shipType) {
            case 'Freighter':
                cargoCapacity = Math.floor(Math.random() * 30) + 70; // 70-100
                fuelCapacity = Math.floor(Math.random() * 20) + 30; // 30-50
                break;
            case 'Cargo Hauler':
                cargoCapacity = Math.floor(Math.random() * 40) + 60; // 60-100
                fuelCapacity = Math.floor(Math.random() * 20) + 25; // 25-45
                break;
            case 'Mining Vessel':
                cargoCapacity = Math.floor(Math.random() * 30) + 40; // 40-70
                fuelCapacity = Math.floor(Math.random() * 30) + 50; // 50-80
                break;
            case 'Transport':
                cargoCapacity = Math.floor(Math.random() * 25) + 50; // 50-75
                fuelCapacity = Math.floor(Math.random() * 25) + 35; // 35-60
                break;
            case 'Merchant Ship':
                cargoCapacity = Math.floor(Math.random() * 30) + 45; // 45-75
                fuelCapacity = Math.floor(Math.random() * 25) + 40; // 40-65
                break;
            default:
                cargoCapacity = 50;
                fuelCapacity = 50;
        }

        const currentFuel = Math.floor(Math.random() * fuelCapacity * 0.6) + fuelCapacity * 0.4; // 40-100% full

        // Generate real inventory for this ship
        const shipInventory = generateShipInventory(cargoCapacity);

        ships.push({
            name: `${origin} ${shipType} ${Math.floor(Math.random() * 900) + 100}`,
            cargo: cargo.join(', '), // Keep for display purposes
            cargoCapacity: cargoCapacity,
            currentCargo: shipInventory.usedCargoSpace,
            fuelCapacity: fuelCapacity,
            currentFuel: currentFuel,
            inventory: shipInventory // Real inventory with items
        });
    }

    return ships;
}
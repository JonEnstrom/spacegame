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
        
        ships.push({
            name: `${origin} ${shipType} ${Math.floor(Math.random() * 900) + 100}`,
            cargo: cargo.join(', ')
        });
    }
    
    return ships;
}
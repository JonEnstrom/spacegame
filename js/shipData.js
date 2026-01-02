// shipData.js
// Ship definitions with stats and characteristics

const SHIP_TYPES = {
    viper: {
        id: 'viper',
        name: 'Viper Mk. II',
        cockpitImage: 'cockpit.png',
        description: 'Fast and agile fighter with minimal cargo space',
        cargoCapacity: 15,
        fuelCapacity: 40,
        available: true
    },
    hauler: {
        id: 'hauler',
        name: 'Stellar Hauler',
        cockpitImage: 'cockpit2.png',
        description: 'Heavy cargo transport with moderate fuel range',
        cargoCapacity: 60,
        fuelCapacity: 35,
        available: true
    },
    explorer: {
        id: 'explorer',
        name: 'Deep Space Explorer',
        cockpitImage: 'cockpit3.png',
        description: 'Long-range explorer with balanced capacity',
        cargoCapacity: 30,
        fuelCapacity: 80,
        available: false // Will be available in future
    },
    corvette: {
        id: 'corvette',
        name: 'Nebula Corvette',
        cockpitImage: 'cockpit4.png',
        description: 'Military vessel with reinforced cargo holds',
        cargoCapacity: 45,
        fuelCapacity: 55,
        available: false
    },
    titan: {
        id: 'titan',
        name: 'Atlas Titan',
        cockpitImage: 'cockpit5.png',
        description: 'Massive freighter with maximum cargo capacity',
        cargoCapacity: 100,
        fuelCapacity: 50,
        available: false
    }
};

// Player ship state
let playerShip = {
    type: null,
    currentCargo: 0,
    currentFuel: 0,
    maxCargo: 0,
    maxFuel: 0,
    credits: 1000
};

// Initialize player ship with selected type
function initializePlayerShip(shipTypeId) {
    const shipType = SHIP_TYPES[shipTypeId];
    if (!shipType) {
        console.error('Invalid ship type:', shipTypeId);
        return false;
    }

    playerShip.type = shipType;
    playerShip.maxCargo = shipType.cargoCapacity;
    playerShip.maxFuel = shipType.fuelCapacity;
    playerShip.currentCargo = 0;
    playerShip.currentFuel = shipType.fuelCapacity; // Start with full tank

    console.log('Player ship initialized:', shipType.name);
    return true;
}

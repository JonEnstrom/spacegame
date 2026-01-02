// items.js
// Item definitions and inventory system

// Item categories
const ITEM_CATEGORIES = {
    RESOURCE: 'resource',
    FUEL: 'fuel',
    WEAPON: 'weapon',
    COMPONENT: 'component',
    CARGO: 'cargo',
    CONSUMABLE: 'consumable'
};

// Item definitions - all possible items in the game
const ITEM_TYPES = {
    // Resources
    titanium: {
        id: 'titanium',
        name: 'Titanium Ore',
        category: ITEM_CATEGORIES.RESOURCE,
        description: 'High-grade titanium ore, essential for starship construction and repair.',
        size: 2,
        weight: 5.0,
        value: 150,
        icon: 'icons/titanium_ore.png',
        model: 'models/titanium_ore.fbx',
        stackable: true
    },
    iron: {
        id: 'iron',
        name: 'Iron Ingot',
        category: ITEM_CATEGORIES.RESOURCE,
        description: 'Refined iron ingots used in basic manufacturing and construction.',
        size: 2,
        weight: 4.5,
        value: 80,
        icon: 'icons/iron.png',
        model: 'models/iron.fbx',
        stackable: true
    },
    gold: {
        id: 'gold',
        name: 'Gold Bar',
        category: ITEM_CATEGORIES.RESOURCE,
        description: 'Precious metal bar used in advanced electronics and as currency.',
        size: 1,
        weight: 10.0,
        value: 500,
        icon: 'icons/gold.png',
        model: 'models/gold.fbx',
        stackable: true
    },
    platinum: {
        id: 'platinum',
        name: 'Platinum Bar',
        category: ITEM_CATEGORIES.RESOURCE,
        description: 'Rare platinum bar, highly valued for catalytic converters and tech.',
        size: 1,
        weight: 11.0,
        value: 750,
        icon: 'icons/platinum.png',
        model: 'models/platinum.fbx',
        stackable: true
    },
    helium3: {
        id: 'helium3',
        name: 'Helium-3 Canister',
        category: ITEM_CATEGORIES.RESOURCE,
        description: 'Isotope of helium used in fusion reactors. Extremely valuable.',
        size: 3,
        weight: 2.0,
        value: 1200,
        icon: 'icons/helium3.png',
        model: 'models/helium3.fbx',
        stackable: true
    },

    // Fuel
    fuelCell: {
        id: 'fuelCell',
        name: 'Fusion Fuel Cell',
        category: ITEM_CATEGORIES.FUEL,
        description: 'Standard fusion fuel cell. Restores 10 units of ship fuel.',
        size: 2,
        weight: 3.0,
        value: 100,
        fuelRestore: 10,
        icon: 'icons/fuelcell.png',
        model: 'models/fuelcell.fbx',
        stackable: true
    },
    antimatterCell: {
        id: 'antimatterCell',
        name: 'Antimatter Fuel Cell',
        category: ITEM_CATEGORIES.FUEL,
        description: 'Advanced antimatter fuel cell. Restores 50 units of ship fuel.',
        size: 3,
        weight: 5.0,
        value: 800,
        fuelRestore: 50,
        icon: 'icons/antimatter.png',
        model: 'models/antimatter.fbx',
        stackable: true
    },

    // Weapons
    laserCannon: {
        id: 'laserCannon',
        name: 'Pulse Laser Cannon',
        category: ITEM_CATEGORIES.WEAPON,
        description: 'Standard pulse laser weapon system. Low damage, high rate of fire.',
        size: 8,
        weight: 25.0,
        value: 2500,
        damage: 15,
        icon: 'icons/laser.png',
        model: 'models/laser.fbx',
        stackable: false
    },
    plasmaTorpedo: {
        id: 'plasmaTorpedo',
        name: 'Plasma Torpedo Launcher',
        category: ITEM_CATEGORIES.WEAPON,
        description: 'Heavy plasma torpedo system. High damage, slow reload.',
        size: 12,
        weight: 40.0,
        value: 5000,
        damage: 75,
        icon: 'icons/torpedo.png',
        model: 'models/torpedo.fbx',
        stackable: false
    },
    railgun: {
        id: 'railgun',
        name: 'Electromagnetic Railgun',
        category: ITEM_CATEGORIES.WEAPON,
        description: 'Kinetic weapon firing magnetic projectiles at extreme velocity.',
        size: 10,
        weight: 35.0,
        value: 4000,
        damage: 50,
        icon: 'icons/railgun.png',
        model: 'models/railgun.fbx',
        stackable: false
    },

    // Components
    shieldGenerator: {
        id: 'shieldGenerator',
        name: 'Shield Generator Mk II',
        category: ITEM_CATEGORIES.COMPONENT,
        description: 'Advanced shield generator providing enhanced hull protection.',
        size: 6,
        weight: 20.0,
        value: 3000,
        icon: 'icons/shield.png',
        model: 'models/shield.fbx',
        stackable: false
    },
    engineBooster: {
        id: 'engineBooster',
        name: 'Thrust Booster Module',
        category: ITEM_CATEGORIES.COMPONENT,
        description: 'Increases ship acceleration and maximum speed by 25%.',
        size: 8,
        weight: 30.0,
        value: 3500,
        icon: 'icons/booster.png',
        model: 'models/booster.fbx',
        stackable: false
    },
    cargoExpander: {
        id: 'cargoExpander',
        name: 'Cargo Bay Expander',
        category: ITEM_CATEGORIES.COMPONENT,
        description: 'Modular cargo bay expansion. Adds +20 cargo capacity.',
        size: 10,
        weight: 15.0,
        value: 2000,
        cargoBonus: 20,
        icon: 'icons/cargo.png',
        model: 'models/cargo.fbx',
        stackable: false
    },

    // Cargo goods
    electronics: {
        id: 'electronics',
        name: 'Electronics Package',
        category: ITEM_CATEGORIES.CARGO,
        description: 'Crate of advanced electronic components and circuits.',
        size: 3,
        weight: 8.0,
        value: 400,
        icon: 'icons/electronics.png',
        model: 'models/electronics.fbx',
        stackable: true
    },
    medicine: {
        id: 'medicine',
        name: 'Medical Supplies',
        category: ITEM_CATEGORIES.CARGO,
        description: 'Essential medical supplies and pharmaceuticals.',
        size: 2,
        weight: 5.0,
        value: 600,
        icon: 'icons/medicine.png',
        model: 'models/medicine.fbx',
        stackable: true
    },
    luxuryGoods: {
        id: 'luxuryGoods',
        name: 'Luxury Goods Crate',
        category: ITEM_CATEGORIES.CARGO,
        description: 'High-value luxury items: art, textiles, and exotic goods.',
        size: 4,
        weight: 6.0,
        value: 1000,
        icon: 'icons/luxury.png',
        model: 'models/luxury.fbx',
        stackable: true
    },

    // Consumables
    repairKit: {
        id: 'repairKit',
        name: 'Hull Repair Kit',
        category: ITEM_CATEGORIES.CONSUMABLE,
        description: 'Emergency hull repair kit. Restores 25% hull integrity.',
        size: 2,
        weight: 4.0,
        value: 300,
        icon: 'icons/repair.png',
        model: 'models/repair.fbx',
        stackable: true
    }
};

// Player inventory structure
const playerInventory = {
    slots: [], // Array of {itemId, quantity}
    maxSlots: 20, // 4x5 grid
    usedCargoSpace: 0
};

// Initialize player with some starting items
function initializePlayerInventory() {
    playerInventory.slots = [
        { itemId: 'fuelCell', quantity: 5 },
        { itemId: 'repairKit', quantity: 2 },
        { itemId: 'titanium', quantity: 3 }
    ];
    recalculateCargoSpace();
}

// Calculate total cargo space used
function recalculateCargoSpace() {
    let totalSpace = 0;
    playerInventory.slots.forEach(slot => {
        if (slot && slot.itemId) {
            const item = ITEM_TYPES[slot.itemId];
            if (item) {
                totalSpace += item.size * slot.quantity;
            }
        }
    });
    playerInventory.usedCargoSpace = totalSpace;
    playerShip.currentCargo = totalSpace;
    return totalSpace;
}

// Add item to inventory
function addItemToInventory(itemId, quantity = 1) {
    const item = ITEM_TYPES[itemId];
    if (!item) {
        console.error('Unknown item:', itemId);
        return false;
    }

    // Check cargo space
    const spaceNeeded = item.size * quantity;
    if (playerInventory.usedCargoSpace + spaceNeeded > playerShip.maxCargo) {
        console.log('Not enough cargo space!');
        return false;
    }

    // If stackable, try to add to existing stack
    if (item.stackable) {
        const existingSlot = playerInventory.slots.find(slot => slot && slot.itemId === itemId);
        if (existingSlot) {
            existingSlot.quantity += quantity;
            recalculateCargoSpace();
            return true;
        }
    }

    // Add to new slot
    if (playerInventory.slots.length < playerInventory.maxSlots) {
        playerInventory.slots.push({ itemId, quantity });
        recalculateCargoSpace();
        return true;
    }

    console.log('Inventory full!');
    return false;
}

// Remove item from inventory
function removeItemFromInventory(itemId, quantity = 1) {
    const slotIndex = playerInventory.slots.findIndex(slot => slot && slot.itemId === itemId);
    if (slotIndex === -1) {
        return false;
    }

    const slot = playerInventory.slots[slotIndex];
    if (slot.quantity < quantity) {
        return false;
    }

    slot.quantity -= quantity;
    if (slot.quantity <= 0) {
        playerInventory.slots.splice(slotIndex, 1);
    }

    recalculateCargoSpace();
    return true;
}

// Generate random inventory for NPC ships
function generateShipInventory(cargoCapacity) {
    const inventory = [];
    let usedSpace = 0;

    // Random number of different items (3-8)
    const numItemTypes = Math.floor(Math.random() * 6) + 3;
    const availableItems = Object.keys(ITEM_TYPES);

    for (let i = 0; i < numItemTypes && usedSpace < cargoCapacity * 0.7; i++) {
        const itemId = availableItems[Math.floor(Math.random() * availableItems.length)];
        const item = ITEM_TYPES[itemId];

        // Random quantity based on cargo space
        const maxQuantity = Math.floor((cargoCapacity - usedSpace) / item.size);
        if (maxQuantity > 0) {
            const quantity = Math.floor(Math.random() * Math.min(maxQuantity, 10)) + 1;
            inventory.push({ itemId, quantity });
            usedSpace += item.size * quantity;
        }
    }

    return { slots: inventory, usedCargoSpace: usedSpace };
}

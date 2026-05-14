// ============ RTS STRATEGY GAME - SENIOR LEVEL ============

class Vector2 {
    constructor(x = 0, y = 0) {
        this.x = x;
        this.y = y;
    }

    add(v) {
        return new Vector2(this.x + v.x, this.y + v.y);
    }

    subtract(v) {
        return new Vector2(this.x - v.x, this.y - v.y);
    }

    multiply(scalar) {
        return new Vector2(this.x * scalar, this.y * scalar);
    }

    distance(v) {
        const dx = this.x - v.x;
        const dy = this.y - v.y;
        return Math.sqrt(dx * dx + dy * dy);
    }

    normalize() {
        const len = Math.sqrt(this.x * this.x + this.y * this.y);
        if (len === 0) return new Vector2(0, 0);
        return new Vector2(this.x / len, this.y / len);
    }
}

class Building {
    constructor(x, y, type, owner = 'player') {
        this.pos = new Vector2(x, y);
        this.type = type;
        this.owner = owner;
        this.health = 100;
        this.maxHealth = 100;
        this.size = 30;
        this.constructionTime = 3;
        this.constructionProgress = 0;
        this.isConstructing = true;
        this.productionTimer = 0;
        this.goldProduction = 0;
        this.setTypeProperties();
    }

    setTypeProperties() {
        switch (this.type) {
            case 'farm':
                this.emoji = '🌾';
                this.productionRate = 0.8; // seconds per population
                this.goldProduction = 3;
                this.cost = { gold: 100 };
                break;
            case 'mine':
                this.emoji = '⛏️';
                this.productionRate = 1.8;
                this.goldProduction = 4;
                this.cost = { gold: 150 };
                break;
            case 'sawmill':
                this.emoji = '🪚';
                this.productionRate = 1.5;
                this.goldProduction = 3;
                this.cost = { gold: 120 };
                break;
            case 'barracks':
                this.emoji = '🏛️';
                this.productionRate = 0;
                this.goldProduction = 0;
                this.cost = { gold: 200 };
                break;
            case 'tower':
                this.emoji = '🗼';
                this.range = 140;
                this.damage = 20;
                this.fireRate = 1;
                this.lastFireTime = 0;
                this.cost = { gold: 250 };
                break;
        }
    }

    update(deltaTime, game) {
        if (this.isConstructing) {
            this.constructionProgress += deltaTime;
            if (this.constructionProgress >= this.constructionTime) {
                this.isConstructing = false;
            }
            return;
        }

        if (this.type === 'farm') {
            this.productionTimer += deltaTime;
            if (this.productionTimer >= this.productionRate) {
                if (this.owner === 'player') {
                    game.player.population = Math.min(game.player.maxPopulation, game.player.population + 1);
                    game.player.gold += this.goldProduction;
                    game.player.base.health = Math.min(game.player.base.maxHealth, game.player.base.health + 5);
                } else {
                    game.enemy.population = Math.min(game.enemy.maxPopulation, game.enemy.population + 1);
                    game.enemy.gold += this.goldProduction;
                    game.enemy.base.health = Math.min(game.enemy.base.maxHealth, game.enemy.base.health + 4);
                }
                this.productionTimer = 0;
            }
        }

        if (this.type === 'mine') {
            this.productionTimer += deltaTime;
            if (this.productionTimer >= this.productionRate) {
                if (this.owner === 'player') {
                    game.player.stone += 1;
                    game.player.gold += this.goldProduction;
                } else {
                    game.enemy.stone += 1;
                    game.enemy.gold += this.goldProduction;
                }
                this.productionTimer = 0;
            }
        }

        if (this.type === 'sawmill') {
            this.productionTimer += deltaTime;
            if (this.productionTimer >= this.productionRate) {
                if (this.owner === 'player') {
                    game.player.wood += 1;
                    game.player.gold += this.goldProduction;
                } else {
                    game.enemy.wood += 1;
                    game.enemy.gold += this.goldProduction;
                }
                this.productionTimer = 0;
            }
        }

        if (this.type === 'tower') {
            if (game.currentTime - this.lastFireTime >= this.fireRate) {
                const enemies = game.enemyUnits;
                let closestEnemy = null;
                let closestDistance = this.range;
                for (let enemy of enemies) {
                    const dist = this.pos.distance(enemy.pos);
                    if (dist < closestDistance) {
                        closestEnemy = enemy;
                        closestDistance = dist;
                    }
                }
                if (closestEnemy) {
                    this.lastFireTime = game.currentTime;
                    game.projectiles.push(new Projectile(this.pos.x, this.pos.y, closestEnemy, this.damage));
                }
            }
        }
    }

    draw(ctx) {
        ctx.globalAlpha = this.isConstructing ? 0.5 : 1;
        ctx.fillStyle = this.owner === 'player' ? '#7cb342' : '#f44336';
        ctx.fillRect(this.pos.x - this.size / 2, this.pos.y - this.size / 2, this.size, this.size);

        ctx.font = '20px Arial';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff';
        ctx.fillText(this.emoji, this.pos.x, this.pos.y + 6);

        if (this.isConstructing) {
            ctx.strokeStyle = '#00d4ff';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(this.pos.x, this.pos.y, this.size / 2 + 6, -Math.PI / 2, -Math.PI / 2 + (this.constructionProgress / this.constructionTime) * Math.PI * 2);
            ctx.stroke();
        }

        if (this.health < this.maxHealth) {
            ctx.fillStyle = '#000';
            ctx.fillRect(this.pos.x - this.size / 2, this.pos.y - this.size / 2 - 10, this.size, 4);
            ctx.fillStyle = '#0f0';
            ctx.fillRect(this.pos.x - this.size / 2, this.pos.y - this.size / 2 - 10, this.size * (this.health / this.maxHealth), 4);
        }
        ctx.globalAlpha = 1;
    }

    takeDamage(amount) {
        this.health -= amount;
        return this.health <= 0;
    }
}

class Unit {
    constructor(x, y, type, owner = 'player') {
        this.pos = new Vector2(x, y);
        this.type = type;
        this.owner = owner;
        this.health = 100;
        this.maxHealth = 100;
        this.target = null;
        this.attackTimer = 0;
        this.setTypeProperties();
    }

    setTypeProperties() {
        switch (this.type) {
            case 'warrior':
                this.emoji = '⚔️';
                this.damage = 25;
                this.range = 25;
                this.speed = 60;
                this.cost = { gold: 50 };
                this.size = 14;
                this.attackCooldown = 1;
                break;
            case 'archer':
                this.emoji = '🏹';
                this.damage = 15;
                this.range = 80;
                this.speed = 50;
                this.cost = { gold: 75 };
                this.size = 12;
                this.attackCooldown = 1.2;
                break;
            case 'catapult':
                this.emoji = '🏰';
                this.damage = 45;
                this.range = 120;
                this.speed = 35;
                this.cost = { gold: 150 };
                this.size = 18;
                this.attackCooldown = 1.8;
                break;
        }
    }

    update(deltaTime, game) {
        const enemyUnits = this.owner === 'player' ? game.enemyUnits : game.playerUnits;
        const enemyBuildings = this.owner === 'player' ? game.buildings.filter(b => b.owner === 'enemy') : game.buildings.filter(b => b.owner === 'player');
        const enemyBase = this.owner === 'player' ? game.enemy.base : game.player.base;

        if (!(this.target instanceof Vector2)) {
            let nearestEnemy = null;
            let nearestDistance = Infinity;
            for (let enemy of enemyUnits) {
                const dist = this.pos.distance(enemy.pos);
                if (dist < nearestDistance) {
                    nearestEnemy = enemy;
                    nearestDistance = dist;
                }
            }
            if (nearestEnemy) {
                this.target = nearestEnemy;
            } else {
                let nearestBuilding = null;
                nearestDistance = Infinity;
                for (let building of enemyBuildings) {
                    const dist = this.pos.distance(building.pos);
                    if (dist < nearestDistance) {
                        nearestBuilding = building;
                        nearestDistance = dist;
                    }
                }
                this.target = nearestBuilding || enemyBase;
            }
        }

        if (this.target instanceof Vector2) {
            const dist = this.pos.distance(this.target);
            if (dist > 5) {
                const direction = this.target.subtract(this.pos).normalize();
                this.pos = this.pos.add(direction.multiply(this.speed * deltaTime));
            } else {
                if (this.owner === 'enemy') {
                    this.target = game.player.base;
                } else {
                    this.target = null;
                }
            }
            return;
        }

        if (this.target && this.target.takeDamage && this.target.health <= 0) {
            this.target = null;
            return;
        }

        const dist = this.pos.distance(this.target.pos);
        if (dist > this.range) {
            const direction = this.target.pos.subtract(this.pos).normalize();
            this.pos = this.pos.add(direction.multiply(this.speed * deltaTime));
            return;
        }

        this.attackTimer += deltaTime;
        if (this.attackTimer >= this.attackCooldown) {
            this.attackTimer = 0;
            if (this.target.takeDamage(this.damage)) {
                if (this.target === game.enemy.base) {
                    game.gameOver('player');
                }
                this.target = null;
            }
            game.playAttackSound();
        }
    }

    draw(ctx) {
        const bounce = Math.sin(Date.now() * 0.005 + this.pos.x * 0.02) * 2;
        ctx.fillStyle = this.owner === 'player' ? '#2196f3' : '#ff9800';
        ctx.beginPath();
        ctx.arc(this.pos.x, this.pos.y + bounce, this.size, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '16px Arial';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff';
        ctx.fillText(this.emoji, this.pos.x, this.pos.y + bounce + 4);

        if (this.health < this.maxHealth) {
            ctx.fillStyle = '#000';
            ctx.fillRect(this.pos.x - this.size, this.pos.y + bounce - this.size - 10, this.size * 2, 4);
            ctx.fillStyle = '#0f0';
            ctx.fillRect(this.pos.x - this.size, this.pos.y + bounce - this.size - 10, this.size * 2 * (this.health / this.maxHealth), 4);
        }
    }

    takeDamage(amount) {
        this.health -= amount;
        return this.health <= 0;
    }

    setTarget(target) {
        this.target = target;
    }
}

class Projectile {
    constructor(x, y, target, damage) {
        this.pos = new Vector2(x, y);
        this.target = target;
        this.damage = damage;
        this.speed = 220;
        this.alive = true;
        this.size = 4;
    }

    update(deltaTime) {
        if (!this.target) return false;
        const destination = this.target.pos || this.target;
        const direction = destination.subtract(this.pos).normalize();
        this.pos = this.pos.add(direction.multiply(this.speed * deltaTime));
        if (this.pos.distance(destination) < 6) {
            this.alive = false;
            if (this.target.takeDamage) {
                this.target.takeDamage(this.damage);
            }
            return true;
        }
        return false;
    }

    draw(ctx) {
        ctx.fillStyle = '#ffff00';
        ctx.beginPath();
        ctx.arc(this.pos.x, this.pos.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

class Base {
    constructor(x, y, owner) {
        this.pos = new Vector2(x, y);
        this.owner = owner;
        this.health = 250;
        this.maxHealth = 250;
        this.size = 50;
        this.emoji = owner === 'player' ? '🏰' : '👹';
    }

    draw(ctx) {
        ctx.fillStyle = this.owner === 'player' ? '#7cb342' : '#f44336';
        ctx.fillRect(this.pos.x - this.size / 2, this.pos.y - this.size / 2, this.size, this.size);
        ctx.font = '30px Arial';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff';
        ctx.fillText(this.emoji, this.pos.x, this.pos.y + 10);

        ctx.fillStyle = '#000';
        ctx.fillRect(this.pos.x - this.size / 2, this.pos.y - this.size / 2 - 16, this.size, 6);
        ctx.fillStyle = this.health > this.maxHealth * 0.5 ? '#0f0' : '#f00';
        ctx.fillRect(this.pos.x - this.size / 2, this.pos.y - this.size / 2 - 16, this.size * (this.health / this.maxHealth), 6);
    }

    takeDamage(amount) {
        this.health -= amount;
        return this.health <= 0;
    }
}

class RTSGame {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = canvas.width;
        this.height = canvas.height;
        this.player = {
            gold: 750,
            wood: 300,
            stone: 200,
            population: 8,
            maxPopulation: 20,
            base: new Base(120, this.height / 2, 'player')
        };
        this.enemy = {
            gold: 500,
            wood: 250,
            stone: 150,
            population: 8,
            maxPopulation: 20,
            base: new Base(this.width - 120, this.height / 2, 'enemy')
        };
        this.buildings = [];
        this.playerUnits = [];
        this.enemyUnits = [];
        this.projectiles = [];
        this.selectedUnits = [];
        this.selectedBuildingType = 'farm';
        this.selectedUnitType = 'warrior';
        this.currentTime = 0;
        this.lastTime = Date.now();
        this.gameSpeed = 1;
        this.paused = false;
        this.aiTimer = 0;
        this.soundEnabled = true;
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        this.init();
    }

    playSound(frequency, duration, type = 'sine') {
        if (!this.soundEnabled) return;
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();
        osc.connect(gain);
        gain.connect(this.audioContext.destination);
        osc.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
        osc.type = type;
        gain.gain.setValueAtTime(0.08, this.audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + duration);
        osc.start(this.audioContext.currentTime);
        osc.stop(this.audioContext.currentTime + duration);
    }

    playBuildSound() {
        this.playSound(700, 0.15, 'square');
    }

    playAttackSound() {
        this.playSound(200, 0.08, 'sawtooth');
    }

    playSelectSound() {
        this.playSound(500, 0.12, 'sine');
    }

    init() {
        this.setupEventListeners();
        this.updateUI();
        requestAnimationFrame(() => this.render());
    }

    update() {
        if (this.paused) {
            this.lastTime = Date.now();
            return;
        }
        const now = Date.now();
        const deltaTime = ((now - this.lastTime) / 1000) * this.gameSpeed;
        this.lastTime = now;
        this.currentTime += deltaTime;

        for (let building of this.buildings) {
            building.update(deltaTime, this);
        }
        for (let unit of this.playerUnits) {
            unit.update(deltaTime, this);
        }
        for (let unit of this.enemyUnits) {
            unit.update(deltaTime, this);
        }

        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            if (!this.projectiles[i].alive || this.projectiles[i].update(deltaTime)) {
                this.projectiles.splice(i, 1);
            }
        }

        this.playerUnits = this.playerUnits.filter(unit => unit.health > 0);
        this.enemyUnits = this.enemyUnits.filter(unit => unit.health > 0);
        this.buildings = this.buildings.filter(building => building.health > 0);

        this.player.base.maxHealth = 250 + this.player.population * 8;
        this.enemy.base.maxHealth = 250 + this.enemy.population * 8;

        if (this.player.base.health < this.player.base.maxHealth) {
            this.player.base.health = Math.min(this.player.base.maxHealth, this.player.base.health + deltaTime * (0.4 + this.player.population * 0.08));
        }
        if (this.enemy.base.health < this.enemy.base.maxHealth) {
            this.enemy.base.health = Math.min(this.enemy.base.maxHealth, this.enemy.base.health + deltaTime * (0.3 + this.enemy.population * 0.06));
        }

        this.updateAI(deltaTime);
        this.updateUI();
    }

    updateAI(deltaTime) {
        this.aiTimer += deltaTime;
        if (this.aiTimer < 5) return;
        this.aiTimer = 0;

        const enemyBuildings = this.buildings.filter(b => b.owner === 'enemy').length;
        const buildingTypes = enemyBuildings < 3 || this.currentTime < 40 ? ['farm', 'mine', 'sawmill'] : ['farm', 'mine', 'sawmill', 'tower'];
        const unitTypes = ['warrior', 'archer', 'catapult'];
        const shouldBuildEconomy = enemyBuildings < 4 || this.enemy.gold < 220 || this.currentTime < 40;
        const shouldTrainUnits = this.enemyUnits.length < 3 || this.currentTime >= 40;

        if (shouldBuildEconomy && this.enemy.gold >= 120 && Math.random() < 0.75) {
            const type = buildingTypes[Math.floor(Math.random() * buildingTypes.length)];
            const cost = this.getBuildingCost(type);
            if (this.enemy.gold >= cost.gold) {
                this.enemy.gold -= cost.gold;
                const x = this.enemy.base.pos.x + (Math.random() - 0.5) * 200;
                const y = this.enemy.base.pos.y + (Math.random() - 0.5) * 200;
                this.buildings.push(new Building(x, y, type, 'enemy'));
            }
        } else if (this.enemy.gold >= 200 && Math.random() < 0.25) {
            const type = buildingTypes[Math.floor(Math.random() * buildingTypes.length)];
            const cost = this.getBuildingCost(type);
            if (this.enemy.gold >= cost.gold) {
                this.enemy.gold -= cost.gold;
                const x = this.enemy.base.pos.x + (Math.random() - 0.5) * 200;
                const y = this.enemy.base.pos.y + (Math.random() - 0.5) * 200;
                this.buildings.push(new Building(x, y, type, 'enemy'));
            }
        }

        if (shouldTrainUnits && this.enemy.gold >= 60 && Math.random() < 0.6) {
            const type = unitTypes[Math.floor(Math.random() * unitTypes.length)];
            const cost = this.getUnitCost(type);
            if (this.enemy.gold >= cost.gold) {
                this.enemy.gold -= cost.gold;
                const unit = new Unit(this.enemy.base.pos.x - 60, this.enemy.base.pos.y, type, 'enemy');
                unit.setTarget(this.player.base);
                this.enemyUnits.push(unit);
            }
        }
    }

    render() {
        this.update();
        const bgGradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        bgGradient.addColorStop(0, '#4a7b3f');
        bgGradient.addColorStop(0.5, '#2f6a2d');
        bgGradient.addColorStop(1, '#13331e');
        this.ctx.fillStyle = bgGradient;
        this.ctx.fillRect(0, 0, this.width, this.height);

        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        this.ctx.lineWidth = 1;
        for (let i = 0; i < 80; i++) {
            const x = (i * 43) % this.width;
            const y = (i * 27) % this.height;
            this.ctx.beginPath();
            this.ctx.moveTo(x, y);
            this.ctx.lineTo(x + 5, y - 12);
            this.ctx.stroke();
        }

        this.ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
        for (let x = 0; x < this.width; x += 50) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.height);
            this.ctx.stroke();
        }
        for (let y = 0; y < this.height; y += 50) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.width, y);
            this.ctx.stroke();
        }

        for (let building of this.buildings) {
            building.draw(this.ctx);
        }
        this.player.base.draw(this.ctx);
        this.enemy.base.draw(this.ctx);
        for (let unit of this.playerUnits) {
            unit.draw(this.ctx);
        }
        for (let unit of this.enemyUnits) {
            unit.draw(this.ctx);
        }

        for (let unit of this.selectedUnits) {
            this.ctx.strokeStyle = '#00d4ff';
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(unit.pos.x - unit.size - 4, unit.pos.y - unit.size - 4, unit.size * 2 + 8, unit.size * 2 + 8);
        }

        for (let projectile of this.projectiles) {
            projectile.draw(this.ctx);
        }

        requestAnimationFrame(() => this.render());
    }

    placeBuilding(x, y) {
        const cost = this.getBuildingCost(this.selectedBuildingType);
        if (this.player.gold < cost.gold || this.player.wood < cost.wood || this.player.stone < cost.stone) return;
        this.player.gold -= cost.gold;
        this.player.wood -= cost.wood;
        this.player.stone -= cost.stone;
        this.buildings.push(new Building(x, y, this.selectedBuildingType, 'player'));
        this.playBuildSound();
    }

    trainUnit() {
        const cost = this.getUnitCost(this.selectedUnitType);
        if (this.player.gold < cost.gold || this.player.wood < cost.wood || this.player.stone < cost.stone) return;
        if (this.player.population <= this.playerUnits.length) return;
        this.player.gold -= cost.gold;
        this.player.wood -= cost.wood;
        this.player.stone -= cost.stone;
        const spawn = new Vector2(this.player.base.pos.x + 70, this.player.base.pos.y);
        const unit = new Unit(spawn.x, spawn.y, this.selectedUnitType, 'player');
        unit.setTarget(this.enemy.base);
        this.playerUnits.push(unit);
        this.playBuildSound();
    }

    getBuildingCost(type) {
        return {
            farm: { gold: 100, wood: 20, stone: 0 },
            mine: { gold: 150, wood: 10, stone: 0 },
            sawmill: { gold: 120, wood: 0, stone: 10 },
            barracks: { gold: 200, wood: 50, stone: 20 },
            tower: { gold: 250, wood: 30, stone: 50 }
        }[type] || { gold: 0, wood: 0, stone: 0 };
    }

    getUnitCost(type) {
        return {
            warrior: { gold: 50, wood: 10, stone: 0 },
            archer: { gold: 75, wood: 20, stone: 0 },
            catapult: { gold: 150, wood: 30, stone: 20 }
        }[type] || { gold: 0, wood: 0, stone: 0 };
    }

    gameOver(winner) {
        alert(winner === 'player' ? 'Победа! Вы уничтожили врага!' : 'Поражение! Ваша база уничтожена.');
        location.reload();
    }

    updateUI() {
        document.getElementById('gold-count').textContent = this.player.gold;
        document.getElementById('wood-count').textContent = this.player.wood;
        document.getElementById('stone-count').textContent = this.player.stone;
        document.getElementById('population-count').textContent = `${this.player.population} / ${this.player.maxPopulation}`;
        document.getElementById('health-count').textContent = this.player.base.health;
        document.getElementById('buildings-count').textContent = this.buildings.filter(b => b.owner === 'player').length;
        document.getElementById('units-count').textContent = this.playerUnits.length;
        document.getElementById('kills-count').textContent = this.enemyUnits.filter(u => u.health <= 0).length;
        document.getElementById('enemy-gold').textContent = this.enemy.gold;
        document.getElementById('enemy-wood').textContent = this.enemy.wood;
        document.getElementById('enemy-stone').textContent = this.enemy.stone;
        document.getElementById('enemy-population').textContent = `${this.enemy.population} / ${this.enemy.maxPopulation}`;
        document.getElementById('enemy-health').textContent = this.enemy.base.health;
        document.getElementById('enemy-buildings').textContent = this.buildings.filter(b => b.owner === 'enemy').length;
        document.getElementById('enemy-units').textContent = this.enemyUnits.length;

        document.querySelectorAll('.building-btn').forEach(btn => {
            const cost = this.getBuildingCost(btn.dataset.building);
            btn.classList.toggle('disabled', this.player.gold < cost.gold || this.player.wood < cost.wood || this.player.stone < cost.stone);
        });

        document.querySelectorAll('.unit-btn').forEach(btn => {
            const cost = this.getUnitCost(btn.dataset.unit);
            btn.classList.toggle('disabled', this.player.gold < cost.gold || this.player.wood < cost.wood || this.player.stone < cost.stone || this.player.population <= this.playerUnits.length);
        });
    }

    setupEventListeners() {
        this.canvas.addEventListener('click', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            let clickedUnit = null;
            for (let unit of this.playerUnits) {
                if (Math.abs(unit.pos.x - x) < unit.size && Math.abs(unit.pos.y - y) < unit.size) {
                    clickedUnit = unit;
                    break;
                }
            }

            if (clickedUnit) {
                if (e.ctrlKey) {
                    if (!this.selectedUnits.includes(clickedUnit)) this.selectedUnits.push(clickedUnit);
                } else {
                    this.selectedUnits = [clickedUnit];
                }
                this.playSelectSound();
                return;
            }

            this.placeBuilding(x, y);
        });

        this.canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            const rect = this.canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const targetPos = new Vector2(x, y);
            let target = null;

            for (let unit of this.enemyUnits) {
                if (Math.abs(unit.pos.x - x) < unit.size && Math.abs(unit.pos.y - y) < unit.size) {
                    target = unit;
                    break;
                }
            }
            if (!target) {
                for (let building of this.buildings) {
                    if (building.owner === 'enemy' && Math.abs(building.pos.x - x) < building.size / 2 && Math.abs(building.pos.y - y) < building.size / 2) {
                        target = building;
                        break;
                    }
                }
            }
            if (!target) {
                if (Math.abs(this.enemy.base.pos.x - x) < this.enemy.base.size / 2 && Math.abs(this.enemy.base.pos.y - y) < this.enemy.base.size / 2) {
                    target = this.enemy.base;
                }
            }

            for (let unit of this.selectedUnits) {
                unit.setTarget(target || targetPos);
            }
        });

        document.querySelectorAll('.building-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.selectedBuildingType = btn.dataset.building;
                document.querySelectorAll('.building-btn').forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
            });
        });

        document.querySelectorAll('.unit-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.selectedUnitType = btn.dataset.unit;
                this.trainUnit();
            });
        });

        document.getElementById('pause-btn').addEventListener('click', () => {
            this.paused = !this.paused;
            document.getElementById('pause-btn').textContent = this.paused ? '▶️ Продолжить' : '⏸️ Пауза';
        });

        document.getElementById('speed-btn').addEventListener('click', () => {
            this.gameSpeed = this.gameSpeed === 1 ? 2 : 1;
            document.getElementById('speed-btn').textContent = this.gameSpeed === 1 ? '⏩ Скорость' : '⏪ Нормально';
        });

        document.getElementById('sound-toggle').addEventListener('change', (e) => {
            this.soundEnabled = e.target.checked;
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('gameCanvas');
    window.game = new RTSGame(canvas);
});

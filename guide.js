'use strict';
// The same short descriptions are used on the loadout, in the Arsenal and behind the sights.
const fieldGuide = {
  thumper: ['Shell','Blasts a small crater. Unlimited ammo.'],
  trident: ['Cluster','Splits into five shells at the top of its arc.'],
  mole: ['Drill','Burrows into the ground, then blasts a deep pit.'],
  rampart: ['Cover','Raises a hill where the shell lands.'],
  palisade: ['Cover','Builds a long wall across the shot path.'],
  ember: ['Fire','Spreads fire for 3 rounds, or 2 in heavy rain.'],
  pebble: ['Bounce','Explodes on each of three bounces.'],
  caller: ['Lightning','Calls 3 bolts, or 4 during a storm.'],
  drum: ['Knockback','Shoves tanks hard with little damage.'],
  lode: ['Homing','Curves toward a nearby tank as it falls.'],
  umbrella: ['Shield','Absorbs up to '+tune.umbrella_hp+' damage instead of firing.'],
  regret: ['Heavy shell','Huge blast radius. Keep your distance.'],
  pin: ['Roller','Rolls downhill and explodes near a tank.'],
  march: ['Barrage','Six blasts advance in a straight line.'],
  mail: ['Barrage','Drops seven shells around the impact point.'],
  toot: ['Spread','Fires three shells in a wide fan.'],
  piano: ['Air drop','Marks a spot, then drops a piano on it.'],
  plug: ['Vortex','Pulls nearby tanks inward before exploding.'],
  cold: ['Freeze','Stops movement and weakens shots for 2 turns.'],
  hop: ['Teleport','Moves your tank to the landing spot.'],
  tea: ['Repair','Restores up to '+tune.tea_hp+' HP instead of firing.'],
  ruler: ['Direct fire','Flies straight. Ignores wind and gravity.'],
  hive: ['Swarm','Bees sting for '+tune.hive_sting+' damage per turn for 3 turns.'],
  grumble: ['Quake','Shakes and damages tanks over a wide area.'],
  thief: ['Repair','Heals your tank by the damage dealt to foes.'],
  trap: ['Pitfall','Opens a shaft that can break through the island.'],
  popper: ['Cluster','Bursts into eight smaller explosives.'],
  dog: ['Mine','Plants a mine triggered by enemies within '+tune.dog_wake+' m.'],
  jar: ['Wind','Releases a tornado that can toss tanks.']
};
for(const [id,[type,line]] of Object.entries(fieldGuide))Object.assign(WEAPONS[id],{type,line});

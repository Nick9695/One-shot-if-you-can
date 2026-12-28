// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name>; the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // used by checks; a normal match picks a fresh seed (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  // Ballistics (metres, seconds)
  gravity: { value: 12, min: 6, max: 20, step: 0.5 },
  shell_speed: { value: 43, min: 25, max: 60, step: 1 }, // at power 100
  wind_push: { value: 0.13, min: 0, max: 0.3, step: 0.01 }, // m/s2 per wind unit
  preview_time: { value: 14, min: 0.5, max: 20, step: 0.5 }, // seconds of flight the dotted path can show
  turret_rate: { value: 0.75, min: 0.2, max: 2, step: 0.05 },
  barrel_rate: { value: 0.5, min: 0.1, max: 1.5, step: 0.05 },
  power_rate: { value: 28, min: 5, max: 60, step: 1 },
  fuel: { value: 12, min: 0, max: 40, step: 1 }, // metres of driving a turn
  turn_time: { value: 45, min: 15, max: 120, step: 5 },
  fall_safe: { value: 3, min: 0, max: 10, step: 0.5 }, // metres before a fall hurts
  fall_damage: { value: 3, min: 0, max: 10, step: 0.5 }, // per metre past that
  crater_depth: { value: 0.62, min: 0.2, max: 1, step: 0.02 },
  // Weather
  gust_power: { value: 1, min: 0, max: 3, step: 0.1 }, // how hard gusts shove a shell, on top of the wind
  twister_pull: { value: 60, min: 0, max: 150, step: 5 },
  hail_damage: { value: 9, min: 0, max: 40, step: 1 }, // each of three lumps
  rain_crater: { value: 1.2, min: 1, max: 2, step: 0.05 },
  lightning_damage: { value: 22, min: 0, max: 60, step: 1 },
  // Container drop
  drop_height: { value: 95, min: 50, max: 160, step: 5 },
  drop_speed: { value: 14, min: 6, max: 30, step: 1 },
  drop_steer: { value: 9, min: 0, max: 25, step: 1 },
  crate_hp: { value: 45, min: 5, max: 150, step: 5 },
  // Royale
  zone_damage: { value: 14, min: 0, max: 50, step: 1 },
  zone_shrink: { value: 11, min: 0, max: 25, step: 1 }, // metres a round
  // Team battles: a turn is a move or an attack
  team_move: { value: 48, min: 5, max: 120, step: 1 }, // metres
  late_round: { value: 8, min: 2, max: 40, step: 1 }, late_damage: { value: 0.2, min: 0, max: 1, step: 0.05 }, // wreck the team: extra damage per round after this one
  // Flag capture
  flag_wins: { value: 2, min: 1, max: 5, step: 1 }, // captures to win
  flag_gap: { value: 25, min: 15, max: 36, step: 1 }, // metres from the middle to each base
  flag_fuel: { value: 62, min: 5, max: 140, step: 1 }, // metres of driving a turn in this mode
  flag_carry: { value: 0.75, min: 0.3, max: 1, step: 0.05 }, // share of that fuel while carrying
  flag_guard: { value: 0.5, min: 0.1, max: 1, step: 0.05 }, // share of damage a carrier takes
  flag_reach: { value: 4.5, min: 4, max: 10, step: 0.5 }, // metres to grab, return or score
  flag_return: { value: 3, min: 1, max: 8, step: 1 }, // rounds a dropped flag waits
  flag_runners: { value: 3, min: 0, max: 4, step: 1 }, // computer tanks a team sends for the flag
  flag_respawn: { value: 1, min: 1, max: 5, step: 1 }, // rounds before a wrecked tank parachutes back in
  flag_rounds: { value: 8, min: 3, max: 40, step: 1 }, // then most flags wins, damage breaks a tie
  xp_flag: { value: 30, min: 0, max: 200, step: 5 }, // experience per capture
  // Computer players: level 1 and level 10, straight line between
  ai_error_1: { value: 0.17, min: 0, max: 0.4, step: 0.01 },
  ai_error_10: { value: 0.012, min: 0, max: 0.1, step: 0.002 },
  ai_learn_1: { value: 0.92, min: 0.3, max: 1, step: 0.02 },
  ai_learn_10: { value: 0.55, min: 0.3, max: 1, step: 0.02 },
  // Driver experience
  xp_match: { value: 20, min: 0, max: 100, step: 5 },
  xp_win: { value: 40, min: 0, max: 200, step: 5 },
  xp_damage: { value: 0.4, min: 0, max: 2, step: 0.1 }, // per point of damage dealt
  xp_level: { value: 80, min: 20, max: 400, step: 10 }, // level n needs n(n+1)/2 times this
  mastery_damage: { value: 0.02, min: 0, max: 0.1, step: 0.01 }, // per level, five levels
  mastery_hp: { value: 2, min: 0, max: 10, step: 1 },
  mastery_steady: { value: 0.1, min: 0, max: 0.2, step: 0.01 }, // gusts bother a practised driver less
  // Weapons: damage at the centre, blast radius, shots carried
  thumper_dmg: { value: 32, min: 0, max: 100, step: 1 }, thumper_r: { value: 4.8, min: 1, max: 15, step: 0.2 },
  trident_dmg: { value: 13, min: 0, max: 60, step: 1 }, trident_r: { value: 3, min: 1, max: 15, step: 0.2 }, trident_ammo: { value: 2, min: 1, max: 9, step: 1 },
  mole_dmg: { value: 24, min: 0, max: 60, step: 1 }, mole_r: { value: 7.6, min: 1, max: 15, step: 0.2 }, mole_ammo: { value: 3, min: 1, max: 9, step: 1 },
  rampart_h: { value: 7, min: 1, max: 15, step: 0.5 }, rampart_r: { value: 8, min: 2, max: 15, step: 0.5 }, rampart_ammo: { value: 3, min: 1, max: 9, step: 1 },
  palisade_h: { value: 6.5, min: 1, max: 15, step: 0.5 }, palisade_r: { value: 11, min: 2, max: 20, step: 0.5 }, palisade_ammo: { value: 2, min: 1, max: 9, step: 1 },
  ember_dmg: { value: 11, min: 0, max: 60, step: 1 }, ember_r: { value: 3.4, min: 1, max: 15, step: 0.2 }, ember_ammo: { value: 2, min: 1, max: 9, step: 1 },
  pebble_dmg: { value: 17, min: 0, max: 60, step: 1 }, pebble_r: { value: 3.4, min: 1, max: 15, step: 0.2 }, pebble_ammo: { value: 3, min: 1, max: 9, step: 1 },
  caller_dmg: { value: 17, min: 0, max: 60, step: 1 }, caller_r: { value: 3.6, min: 1, max: 15, step: 0.2 }, caller_ammo: { value: 2, min: 1, max: 9, step: 1 },
  drum_dmg: { value: 10, min: 0, max: 60, step: 1 }, drum_r: { value: 10, min: 1, max: 20, step: 0.5 }, drum_ammo: { value: 2, min: 1, max: 9, step: 1 },
  drum_push: { value: 17, min: 0, max: 40, step: 1 },
  lode_dmg: { value: 25, min: 0, max: 60, step: 1 }, lode_r: { value: 3.8, min: 1, max: 15, step: 0.2 }, lode_ammo: { value: 2, min: 1, max: 9, step: 1 },
  umbrella_hp: { value: 38, min: 5, max: 100, step: 1 }, umbrella_ammo: { value: 1, min: 1, max: 9, step: 1 },
  regret_dmg: { value: 48, min: 0, max: 120, step: 1 }, regret_r: { value: 11, min: 1, max: 20, step: 0.5 }, regret_ammo: { value: 1, min: 1, max: 9, step: 1 },
  // The second shelf
  pin_dmg: { value: 30, min: 0, max: 120, step: 1 }, pin_r: { value: 4.6, min: 1, max: 20, step: 0.2 }, pin_ammo: { value: 3, min: 1, max: 9, step: 1 },
  march_dmg: { value: 13, min: 0, max: 120, step: 1 }, march_r: { value: 3.4, min: 1, max: 20, step: 0.2 }, march_ammo: { value: 2, min: 1, max: 9, step: 1 },
  mail_dmg: { value: 13, min: 0, max: 120, step: 1 }, mail_r: { value: 3.4, min: 1, max: 20, step: 0.2 }, mail_ammo: { value: 2, min: 1, max: 9, step: 1 },
  toot_dmg: { value: 17, min: 0, max: 120, step: 1 }, toot_r: { value: 3.6, min: 1, max: 20, step: 0.2 }, toot_ammo: { value: 3, min: 1, max: 9, step: 1 },
  piano_dmg: { value: 38, min: 0, max: 120, step: 1 }, piano_r: { value: 5.4, min: 1, max: 20, step: 0.2 }, piano_ammo: { value: 1, min: 1, max: 9, step: 1 },
  plug_dmg: { value: 18, min: 0, max: 120, step: 1 }, plug_r: { value: 5, min: 1, max: 20, step: 0.2 }, plug_ammo: { value: 2, min: 1, max: 9, step: 1 },
  cold_dmg: { value: 8, min: 0, max: 120, step: 1 }, cold_r: { value: 7, min: 1, max: 20, step: 0.2 }, cold_ammo: { value: 2, min: 1, max: 9, step: 1 },
  ruler_dmg: { value: 24, min: 0, max: 120, step: 1 }, ruler_r: { value: 3.6, min: 1, max: 20, step: 0.2 }, ruler_ammo: { value: 3, min: 1, max: 9, step: 1 },
  hive_dmg: { value: 8, min: 0, max: 120, step: 1 }, hive_r: { value: 4, min: 1, max: 20, step: 0.2 }, hive_ammo: { value: 2, min: 1, max: 9, step: 1 },
  grumble_dmg: { value: 18, min: 0, max: 120, step: 1 }, grumble_r: { value: 24, min: 1, max: 40, step: 0.5 }, grumble_ammo: { value: 2, min: 1, max: 9, step: 1 },
  thief_dmg: { value: 20, min: 0, max: 120, step: 1 }, thief_r: { value: 4.2, min: 1, max: 20, step: 0.2 }, thief_ammo: { value: 2, min: 1, max: 9, step: 1 },
  popper_dmg: { value: 10, min: 0, max: 120, step: 1 }, popper_r: { value: 3, min: 1, max: 20, step: 0.2 }, popper_ammo: { value: 2, min: 1, max: 9, step: 1 },
  dog_dmg: { value: 36, min: 0, max: 120, step: 1 }, dog_r: { value: 6, min: 1, max: 20, step: 0.2 }, dog_ammo: { value: 3, min: 1, max: 9, step: 1 },
  plug_pull: { value: 17, min: 4, max: 40, step: 1 }, hive_sting: { value: 7, min: 0, max: 30, step: 1 }, dog_wake: { value: 5.5, min: 2, max: 15, step: 0.5 },
  trap_r: { value: 3.4, min: 2, max: 8, step: 0.2 }, trap_deep: { value: 11, min: 3, max: 25, step: 1 }, trap_ammo: { value: 1, min: 1, max: 9, step: 1 }, tea_hp: { value: 35, min: 5, max: 100, step: 5 }, tea_ammo: { value: 2, min: 1, max: 9, step: 1 }, hop_ammo: { value: 2, min: 1, max: 9, step: 1 }, jar_ammo: { value: 1, min: 1, max: 9, step: 1 },
};
